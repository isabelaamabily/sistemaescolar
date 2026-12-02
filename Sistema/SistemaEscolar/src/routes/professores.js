
const express = require('express');
const router = express.Router();
const conexao = require('../db');

const {
    obrigatorios,
    validarPessoa,
    validarData,
    criarEnderecoEUsuario
} = require('./cadastroUtils');

const { autenticar, permitir } = require('../middleware/auth');

// Autenticação e permissões
router.use(autenticar, permitir('admin', 'secretaria', 'professor'));

// Listar professores
router.get('/', async (req, res) => {
    try {
        let sql = `
            SELECT
                p.id_professor,
                u.nm_usuario AS nome,
                p.ds_titulacao AS titulacao,
                p.nr_carga_horaria AS carga_horaria
            FROM TB_SGE_PROFESSOR p
            INNER JOIN TB_SGE_USUARIO u
                ON p.id_professor = u.id_usuario
        `;

        const params = [];

        // Professor visualiza somente o próprio cadastro
        if (req.usuario.perfil === 'professor') {
            sql += ' WHERE p.id_professor = ?';
            params.push(req.usuario.id_usuario);
        }

        sql += ' ORDER BY u.nm_usuario';

        const [professores] = await conexao.execute(sql, params);

        res.json(professores);

    } catch (erro) {
        console.error('Erro ao listar professores:', erro);

        res.status(500).json({
            erro: 'Não foi possível listar os professores.'
        });
    }
});

// Cadastrar professor
router.post('/', permitir('admin', 'secretaria'), async (req, res) => {
    const dados = req.body || {};

    const faltando = obrigatorios(dados, [
        'nome', 'login', 'senha', 'email', 'cpf', 'nascimento',
        'cep', 'tipo_logradouro', 'logradouro', 'bairro', 'numero',
        'cidade', 'estado', 'id_secretaria', 'titulacao',
        'carga_horaria', 'salario', 'data_contratacao'
    ]);

    if (faltando.length) {
        return res.status(400).json({
            erro: 'Preencha todos os campos obrigatórios.'
        });
    }

    if (!validarPessoa(dados)) {
        return res.status(400).json({
            erro: 'Confira os dados pessoais, o e-mail, a senha (mínimo 8 caracteres), o CPF, a data de nascimento e o endereço.'
        });
    }

    const carga = Number(dados.carga_horaria);
    const salario = Number(dados.salario);
    const secretariaId = Number(dados.id_secretaria);

    if (
        !Number.isInteger(carga) ||
        carga <= 0 ||
        !Number.isFinite(salario) ||
        salario < 0 ||
        !validarData(dados.data_contratacao) ||
        !Number.isInteger(secretariaId) ||
        secretariaId <= 0
    ) {
        return res.status(400).json({
            erro: 'Confira a secretaria, a carga horária, o salário e a data de contratação.'
        });
    }

    // A secretaria só pode cadastrar professores vinculados a ela
    if (
        req.usuario.perfil === 'secretaria' &&
        secretariaId !== Number(req.usuario.id_usuario)
    ) {
        return res.status(403).json({
            erro: 'Você só pode cadastrar professores vinculados à sua secretaria.'
        });
    }

    const conn = await conexao.getConnection();

    try {
        await conn.beginTransaction();

        const [secretarias] = await conn.execute(
            `SELECT id_secretaria
             FROM TB_SGE_SECRETARIA
             WHERE id_secretaria = ?`,
            [secretariaId]
        );

        if (!secretarias.length) {
            await conn.rollback();

            return res.status(400).json({
                erro: 'A secretaria selecionada não existe.'
            });
        }

        const idUsuario = await criarEnderecoEUsuario(
            conn,
            dados,
            'P'
        );

        await conn.execute(`
            INSERT INTO TB_SGE_PROFESSOR
                (id_professor, id_secretaria, ds_titulacao,
                 nr_carga_horaria, vl_salario, dt_contratacao)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [
            idUsuario,
            secretariaId,
            String(dados.titulacao).trim(),
            carga,
            salario.toFixed(2),
            dados.data_contratacao
        ]);

        await conn.commit();

        res.status(201).json({
            mensagem: 'Professor cadastrado com sucesso!',
            id_professor: idUsuario
        });

    } catch (erro) {
        await conn.rollback();

        console.error('Erro ao cadastrar professor:', erro);

        res.status(400).json({
            erro: erro.code === 'ER_DUP_ENTRY'
                ? 'Já existe um usuário com esse login, e-mail ou CPF.'
                : 'Não foi possível cadastrar o professor. Verifique os dados e os vínculos.'
        });

    } finally {
        conn.release();
    }
});

// Consultar professor
router.get('/:id', async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            erro: 'Código do professor inválido.'
        });
    }

    try {
        let sql = `
            SELECT
                p.id_professor,
                u.nm_usuario AS nome,
                p.ds_titulacao AS titulacao,
                p.nr_carga_horaria AS carga_horaria
            FROM TB_SGE_PROFESSOR p
            INNER JOIN TB_SGE_USUARIO u
                ON p.id_professor = u.id_usuario
            WHERE p.id_professor = ?
        `;

        const params = [id];

        // Professor só pode consultar os próprios dados
        if (req.usuario.perfil === 'professor') {
            sql += ' AND p.id_professor = ?';
            params.push(req.usuario.id_usuario);
        }

        const [professores] = await conexao.execute(sql, params);

        if (!professores.length) {
            return res.status(404).json({
                erro: 'Professor não encontrado ou sem permissão.'
            });
        }

        res.json(professores[0]);

    } catch (erro) {
        console.error('Erro ao consultar professor:', erro);

        res.status(500).json({
            erro: 'Não foi possível consultar o professor.'
        });
    }
});

module.exports = router;
