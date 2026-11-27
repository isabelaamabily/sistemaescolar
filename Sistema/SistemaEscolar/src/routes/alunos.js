const express = require('express');
const router = express.Router();
const conexao = require('../db');

// Listar alunos
router.get('/', async (req, res) => {
    try {
        const [alunos] = await conexao.query(`
            SELECT 
                u.id_usuario AS id_aluno,
                u.nm_usuario AS nome
            FROM TB_SGE_ALUNO a
            INNER JOIN TB_SGE_USUARIO u
                ON a.id_aluno = u.id_usuario
        `);

        res.json(alunos);
    } catch (erro) {
        res.status(500).json({ erro: erro.message });
    }
});

module.exports = router;