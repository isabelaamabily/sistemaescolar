
const express = require('express');
const router = express.Router();
const conexao = require('../db');

// Listar todos os alunos
router.get('/', async (req, res) => {
    try {
        const [alunos] = await conexao.query(`
            SELECT
                a.id_aluno,
                u.nm_usuario AS nome,
                a.st_aluno AS situacao
            FROM TB_SGE_ALUNO a
            INNER JOIN TB_SGE_USUARIO u
                ON a.id_aluno = u.id_usuario
            ORDER BY u.nm_usuario
        `);

        res.json(alunos);

    } catch (erro) {
        console.error('Erro ao buscar alunos:', erro);

        res.status(500).json({
            erro: 'Não foi possível listar os alunos.'
        });
    }
});

// Buscar um aluno pelo código
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const [alunos] = await conexao.query(`
            SELECT
                a.id_aluno,
                u.nm_usuario AS nome,
                a.st_aluno AS situacao
            FROM TB_SGE_ALUNO a
            INNER JOIN TB_SGE_USUARIO u
                ON a.id_aluno = u.id_usuario
            WHERE a.id_aluno = ?
        `, [id]);

        if (alunos.length === 0) {
            return res.status(404).json({
                erro: 'Aluno não encontrado.'
            });
        }

        res.json(alunos[0]);

    } catch (erro) {
        console.error('Erro ao buscar aluno:', erro);

        res.status(500).json({
            erro: 'Não foi possível consultar o aluno.'
        });
    }
});

module.exports = router;
