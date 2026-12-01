
const express = require('express');
const router = express.Router();
const conexao = require('../db');

// Listar disciplinas
router.get('/', async (req, res) => {
    try {
        const [disciplinas] = await conexao.query(`
            SELECT
                d.id_disciplina,
                d.nm_disciplina,
                d.ds_disciplina,
                d.nr_carga_horaria,
                GROUP_CONCAT(
                    u.nm_usuario
                    ORDER BY u.nm_usuario
                    SEPARATOR ', '
                ) AS professor
            FROM TB_SGE_DISCIPLINA d
            LEFT JOIN A_PROFESSOR_DISCIPLINA pd
                ON d.id_disciplina = pd.id_disciplina
            LEFT JOIN TB_SGE_PROFESSOR p
                ON pd.id_professor = p.id_professor
            LEFT JOIN TB_SGE_USUARIO u
                ON p.id_professor = u.id_usuario
            GROUP BY
                d.id_disciplina,
                d.nm_disciplina,
                d.ds_disciplina,
                d.nr_carga_horaria
            ORDER BY d.nm_disciplina
        `);

        res.json(disciplinas);

    } catch (erro) {
        console.error('Erro ao listar disciplinas:', erro);

        res.status(500).json({
            erro: 'Não foi possível listar as disciplinas.'
        });
    }
});

// Consultar disciplina pelo código
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const [disciplinas] = await conexao.query(`
            SELECT
                id_disciplina,
                nm_disciplina,
                ds_disciplina,
                nr_carga_horaria
            FROM TB_SGE_DISCIPLINA
            WHERE id_disciplina = ?
        `, [id]);

        if (disciplinas.length === 0) {
            return res.status(404).json({
                erro: 'Disciplina não encontrada.'
            });
        }

        res.json(disciplinas[0]);

    } catch (erro) {
        console.error('Erro ao consultar disciplina:', erro);

        res.status(500).json({
            erro: 'Não foi possível consultar a disciplina.'
        });
    }
});

module.exports = router;
