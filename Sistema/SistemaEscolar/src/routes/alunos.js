
const express = require('express');
const router = express.Router();
const conexao = require('../db');
const { autenticar, permitir } = require('../middleware/auth');

const {
    obrigatorios,
    validarPessoa,
    criarEnderecoEUsuario
} = require('./cadastroUtils');

router.use(autenticar);

// Listar alunos
router.get('/', permitir('admin', 'secretaria'), async (req, res) => {
    try {
        let sql = `
            SELECT
                a.id_aluno,
                u.nm_usuario AS nome,
                u.ds_email AS email,
                a.st_aluno AS situacao
            FROM TB_SGE_ALUNO a
            INNER JOIN TB_SGE_USUARIO u
                ON a.id_aluno = u.id_usuario
        `;

        const params = [];

        if (req.usuario.perfil === 'secretaria') {
            sql += ' WHERE a.id_secretaria = ?';
            params.push(req.usuario.id_usuario);
        }

        sql += ' ORDER BY u.nm_usuario';

        const [alunos] = await conexao.execute(sql, params);

        res.json(alunos);

    } catch (erro) {
        console.error('Erro ao listar alunos:', erro);

        res.status(500).json({
            erro: 'Não foi possível listar os alunos.'
        });
    }
});

// Cadastrar aluno
router.post('/', permitir('admin', 'secretaria'), async (req, res) => {
    const dados = req.body || {};

    const faltando = obrigatorios(dados, [
        'nome', 'login', 'senha', 'email', 'cpf', 'nascimento',
        'cep', 'tipo_logradouro', 'logradouro', 'bairro', 'numero',
        'cidade', 'estado', 'id_secretaria', 'situacao'
    ]);

    if (faltando.length) {
        return res.status(400).json({
            erro: 'Preencha todos os campos obrigatórios.'
        });
    }

    if (!validarPessoa(dados)) {
        return res.status(400).json({
            erro: 'Confira os dados pessoais, o e-mail, a senha, o CPF, a data de nascimento e o endereço.'
        });
    }

    if (!['A', 'I', 'F'].includes(dados.situacao)) {
        return res.status(400).json({
            erro: 'Situação inválida.'
        });
    }

    const secretariaId = Number(dados.id_secretaria);

    if (!Number.isInteger(secretariaId) || secretariaId <= 0) {
        return res.status(400).json({
            erro: 'Selecione uma secretaria válida.'
        });
    }

    // A secretaria só pode cadastrar alunos vinculados a ela
    if (
        req.usuario.perfil === 'secretaria' &&
        secretariaId !== Number(req.usuario.id_usuario)
    ) {
        return res.status(403).json({
            erro: 'Você só pode cadastrar alunos vinculados à sua secretaria.'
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
            'A'
        );

        await conn.execute(`
            INSERT INTO TB_SGE_ALUNO
                (id_aluno, id_secretaria, st_aluno)
            VALUES (?, ?, ?)
        `, [
            idUsuario,
            secretariaId,
            dados.situacao
        ]);

        await conn.commit();

        res.status(201).json({
            mensagem: 'Aluno cadastrado com sucesso!',
            id_aluno: idUsuario
        });

    } catch (erro) {
        await conn.rollback();

        console.error('Erro ao cadastrar aluno:', erro);

        res.status(400).json({
            erro: erro.code === 'ER_DUP_ENTRY'
                ? 'Já existe um usuário com esse login, e-mail ou CPF.'
                : 'Não foi possível cadastrar o aluno. Verifique os dados e os vínculos.'
        });

    } finally {
        conn.release();
    }
});

// Consultar aluno por código
router.get('/:id', async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            erro: 'Código de aluno inválido.'
        });
    }

    const perfil = req.usuario.perfil;
    const idUsuario = Number(req.usuario.id_usuario);

    if (!['admin', 'secretaria', 'aluno'].includes(perfil)) {
        return res.status(403).json({
            erro: 'Você não tem permissão para consultar alunos.'
        });
    }

    // O aluno só pode consultar os próprios dados
    if (perfil === 'aluno' && id !== idUsuario) {
        return res.status(403).json({
            erro: 'Você só pode consultar seus próprios dados.'
        });
    }

    try {
        let sql = `
            SELECT
                a.id_aluno,
                u.nm_usuario AS nome,
                u.ds_email AS email,
                a.st_aluno AS situacao
            FROM TB_SGE_ALUNO a
            INNER JOIN TB_SGE_USUARIO u
                ON a.id_aluno = u.id_usuario
            WHERE a.id_aluno = ?
        `;

        const params = [id];

        if (perfil === 'secretaria') {
            sql += ' AND a.id_secretaria = ?';
            params.push(idUsuario);
        }

        const [alunos] = await conexao.execute(sql, params);

        if (!alunos.length) {
            return res.status(404).json({
                erro: 'Aluno não encontrado ou sem vínculo com sua secretaria.'
            });
        }

        res.json(alunos[0]);

    } catch (erro) {
        console.error('Erro ao consultar aluno:', erro);

        res.status(500).json({
            erro: 'Não foi possível consultar o aluno.'
        });
    }
});

module.exports = router;
