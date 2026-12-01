
const express = require('express');
const router = express.Router();
const conexao = require('../db');

// Listar notas
router.get('/', async (req, res) => {
    try {
        const [notas] = await conexao.query(`
            SELECT
                n.id_nota,
                n.id_avaliacao,
                a.nm_avaliacao AS avaliacao,
                n.vl_nota,
                n.dt_registro
            FROM TB_SGE_NOTA n
            INNER JOIN TB_SGE_AVALIACAO a
                ON n.id_avaliacao = a.id_avaliacao
            ORDER BY n.dt_registro DESC
        `);

        res.json(notas);

    } catch (erro) {
        console.error('Erro ao listar notas:', erro);

        res.status(500).json({
            erro: 'Não foi possível listar as notas.'
        });
    }
});

// Consultar nota pelo código
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const [notas] = await conexao.query(`
            SELECT
                n.id_nota,
                n.id_avaliacao,
                a.nm_avaliacao AS avaliacao,
                n.vl_nota,
                n.dt_registro
            FROM TB_SGE_NOTA n
            INNER JOIN TB_SGE_AVALIACAO a
                ON n.id_avaliacao = a.id_avaliacao
            WHERE n.id_nota = ?
        `, [id]);

        if (notas.length === 0) {
            return res.status(404).json({
                erro: 'Nota não encontrada.'
            });
        }

        res.json(notas[0]);

    } catch (erro) {
        console.error('Erro ao consultar nota:', erro);

        res.status(500).json({
            erro: 'Não foi possível consultar a nota.'
        });
    }
});

// Cadastrar nota
router.post('/', async (req, res) => {
    const { id_avaliacao, nota } = req.body;

    if (!id_avaliacao || nota === undefined || nota === '') {
        return res.status(400).json({
            erro: 'Informe a avaliação e a nota.'
        });
    }

    const valorNota = Number(nota);

    if (!Number.isFinite(valorNota) || valorNota < 0 || valorNota > 10) {
        return res.status(400).json({
            erro: 'A nota deve estar entre 0 e 10.'
        });
    }

    try {
        const [avaliacoes] = await conexao.query(`
            SELECT id_avaliacao
            FROM TB_SGE_AVALIACAO
            WHERE id_avaliacao = ?
        `, [id_avaliacao]);

        if (avaliacoes.length === 0) {
            return res.status(404).json({
                erro: 'Avaliação não encontrada.'
            });
        }

        const [resultado] = await conexao.query(`
            INSERT INTO TB_SGE_NOTA
                (id_avaliacao, vl_nota, dt_registro)
            VALUES (?, ?, CURRENT_DATE())
        `, [id_avaliacao, valorNota.toFixed(2)]);

        res.status(201).json({
            mensagem: 'Nota cadastrada com sucesso!',
            id_nota: resultado.insertId
        });

    } catch (erro) {
        console.error('Erro ao cadastrar nota:', erro);

        res.status(500).json({
            erro: 'Não foi possível cadastrar a nota.'
        });
    }
});

module.exports = router;
