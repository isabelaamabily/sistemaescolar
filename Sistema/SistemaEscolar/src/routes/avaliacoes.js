
const express = require('express');
const router = express.Router();
const conexao = require('../db');

// Listar avaliações
router.get('/', async (req, res) => {
    try {
        const [avaliacoes] = await conexao.query(`
            SELECT
                a.id_avaliacao,
                a.nm_avaliacao,
                a.ds_avaliacao,
                a.dt_avaliacao,
                a.id_professor,
                u.nm_usuario AS professor
            FROM TB_SGE_AVALIACAO a
            INNER JOIN TB_SGE_PROFESSOR p
                ON a.id_professor = p.id_professor
            INNER JOIN TB_SGE_USUARIO u
                ON p.id_professor = u.id_usuario
            ORDER BY a.dt_avaliacao DESC
        `);

        res.json(avaliacoes);

    } catch (erro) {
        console.error('Erro ao listar avaliações:', erro);

        res.status(500).json({
            erro: 'Não foi possível listar as avaliações.'
        });
    }
});

// Consultar avaliação pelo código
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const [avaliacoes] = await conexao.query(`
            SELECT
                id_avaliacao,
                id_professor,
                nm_avaliacao,
                ds_avaliacao,
                dt_avaliacao
            FROM TB_SGE_AVALIACAO
            WHERE id_avaliacao = ?
        `, [id]);

        if (avaliacoes.length === 0) {
            return res.status(404).json({
                erro: 'Avaliação não encontrada.'
            });
        }

        res.json(avaliacoes[0]);

    } catch (erro) {
        console.error('Erro ao consultar avaliação:', erro);

        res.status(500).json({
            erro: 'Não foi possível consultar a avaliação.'
        });
    }
});

// Cadastrar avaliação
router.post('/', async (req, res) => {
    const {
        id_professor,
        nome,
        descricao,
        data
    } = req.body;

    if (!id_professor || !nome || !data) {
        return res.status(400).json({
            erro: 'Informe o professor, o nome e a data da avaliação.'
        });
    }

    try {
        // Verifica se o professor existe
        const [professores] = await conexao.query(`
            SELECT id_professor
            FROM TB_SGE_PROFESSOR
            WHERE id_professor = ?
        `, [id_professor]);

        if (professores.length === 0) {
            return res.status(400).json({
                erro: 'Professor não encontrado.'
            });
        }

        const [resultado] = await conexao.query(`
            INSERT INTO TB_SGE_AVALIACAO
            (
                id_professor,
                nm_avaliacao,
                ds_avaliacao,
                dt_avaliacao
            )
            VALUES (?, ?, ?, ?)
        `, [
            id_professor,
            nome,
            descricao || null,
            data
        ]);

        res.status(201).json({
            mensagem: 'Avaliação cadastrada com sucesso!',
            id_avaliacao: resultado.insertId
        });

    } catch (erro) {
        console.error('Erro ao cadastrar avaliação:', erro);

        res.status(500).json({
            erro: 'Não foi possível cadastrar a avaliação.'
        });
    }
});

module.exports = router;
