
const express = require('express');
const router = express.Router();
const conexao = require('../db');

// Listar todos os professores
router.get('/', async (req, res) => {
    try {
        const [professores] = await conexao.query(`
            SELECT
                p.id_professor,
                u.nm_usuario AS nome,
                p.ds_titulacao AS titulacao,
                p.nr_carga_horaria AS carga_horaria
            FROM TB_SGE_PROFESSOR p
            INNER JOIN TB_SGE_USUARIO u
                ON p.id_professor = u.id_usuario
            ORDER BY u.nm_usuario
        `);

        res.json(professores);

    } catch (erro) {
        console.error('Erro ao buscar professores:', erro);

        res.status(500).json({
            erro: 'Não foi possível listar os professores.'
        });
    }
});

// Buscar professor pelo código
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const [professores] = await conexao.query(`
            SELECT
                p.id_professor,
                u.nm_usuario AS nome,
                p.ds_titulacao AS titulacao,
                p.nr_carga_horaria AS carga_horaria
            FROM TB_SGE_PROFESSOR p
            INNER JOIN TB_SGE_USUARIO u
                ON p.id_professor = u.id_usuario
            WHERE p.id_professor = ?
        `, [id]);

        if (professores.length === 0) {
            return res.status(404).json({
                erro: 'Professor não encontrado.'
            });
        }

        res.json(professores[0]);

    } catch (erro) {
        console.error('Erro ao buscar professor:', erro);

        res.status(500).json({
            erro: 'Não foi possível consultar o professor.'
        });
    }
});

module.exports = router;
