
const express = require('express');
const router = express.Router();
const conexao = require('../db');

const {
    obrigatorios,
    validarPessoa,
    validarData,
    criarEnderecoEUsuario
} = require('./cadastroUtils');

// Autenticação e controle de permissões
const { autenticar, permitir } = require('../middleware/auth');

router.use(autenticar, permitir('admin', 'secretaria'));

// Listar secretarias
router.get('/', async (req, res) => {
    try {
        const [lista] = await conexao.query(`
            SELECT
                s.id_secretaria,
                u.nm_usuario AS nome,
                s.ds_cargo AS cargo
            FROM TB_SGE_SECRETARIA s
            INNER JOIN TB_SGE_USUARIO u
                ON s.id_secretaria = u.id_usuario
            ORDER BY u.nm_usuario
        `);

        res.json(lista);
    } catch (erro) {
        console.error('Erro ao listar secretarias:', erro);
        res.status(500).json({
            erro: 'Não foi possível listar as secretarias.'
        });
    }
});

// Cadastrar secretaria
router.post('/', async (req, res) => {
    const dados = req.body;

    const faltando = obrigatorios(dados, [
        'nome', 'login', 'senha', 'email', 'cpf', 'nascimento',
        'cep', 'tipo_logradouro', 'logradouro', 'bairro', 'numero',
        'cidade', 'estado', 'cargo', 'data_contratacao', 'salario'
    ]);

    if (faltando.length || !validarPessoa(dados)) {
        return res.status(400).json({
            erro: 'Preencha os dados pessoais, endereço e os campos da secretaria. Senha com pelo menos 8 caracteres.'
        });
    }

    const salario = Number(dados.salario);

    if (
        !Number.isFinite(salario) ||
        salario < 0 ||
        !validarData(dados.data_contratacao)
    ) {
        return res.status(400).json({
            erro: 'Confira o salário e a data de contratação.'
        });
    }

    const conn = await conexao.getConnection();

    try {
        await conn.beginTransaction();

        const idUsuario = await criarEnderecoEUsuario(
            conn,
            dados,
            'S'
        );

        await conn.execute(`
            INSERT INTO TB_SGE_SECRETARIA
                (id_secretaria, ds_cargo, dt_contratacao, vl_salario)
            VALUES (?, ?, ?, ?)
        `, [
            idUsuario,
            String(dados.cargo).trim(),
            dados.data_contratacao,
            salario.toFixed(2)
        ]);

        await conn.commit();

        res.status(201).json({
            mensagem: 'Secretaria cadastrada com sucesso!',
            id_secretaria: idUsuario
        });

    } catch (erro) {
        await conn.rollback();

        console.error('Erro ao cadastrar secretaria:', erro);

        res.status(400).json({
            erro: erro.code === 'ER_DUP_ENTRY'
                ? 'Já existe um usuário com esse login, e-mail ou CPF.'
                : 'Não foi possível cadastrar a secretaria. Verifique os dados.'
        });

    } finally {
        conn.release();
    }
});

module.exports = router;
