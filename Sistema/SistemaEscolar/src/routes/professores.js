const express = require('express');
const router = express.Router();
const conexao = require('../db');

// Listar professores
router.get('/', async (req, res) => {
    try {
        const [professores] = await conexao.query(`
            SELECT 
                u.id_usuario AS id_professor,
                u.nm_usuario AS nome,
                p.ds_titulacao AS titulacao
            FROM TB_SGE_PROFESSOR p
            INNER JOIN TB_SGE_USUARIO u
                ON p.id_professor = u.id_usuario
        `);

        res.json(professores);

    } catch (erro) {
        res.status(500).json({ erro: erro.message });
    }
});

module.exports = router;