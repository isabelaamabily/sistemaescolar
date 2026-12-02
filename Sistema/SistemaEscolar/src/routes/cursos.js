
const express = require('express');
const router = express.Router();
const db = require('../db');
const { autenticar, permitir } = require('../middleware/auth');
const { validarData } = require('./cadastroUtils');

router.use(autenticar, permitir('admin', 'secretaria', 'professor'));

// Listar cursos
router.get('/', async (req, res) => {
    try {
        const [cursos] = await db.query(`
            SELECT
                id_curso,
                nm_curso,
                ds_curso,
                vl_carga_horaria,
                dt_inicio,
                st_curso
            FROM TB_SGE_CURSO
            ORDER BY nm_curso
        `);

        res.json(cursos);

    } catch (erro) {
        console.error('Erro ao listar cursos:', erro);

        res.status(500).json({
            erro: 'Não foi possível listar os cursos.'
        });
    }
});

// Cadastrar curso
router.post('/', permitir('admin', 'secretaria'), async (req, res) => {
    const {
        nome,
        descricao,
        carga_horaria,
        data_inicio,
        situacao
    } = req.body || {};

    const carga = Number(carga_horaria);

    if (
        !nome ||
        !String(nome).trim() ||
        !descricao ||
        !String(descricao).trim() ||
        !validarData(data_inicio) ||
        !Number.isInteger(carga) ||
        carga <= 0 ||
        !['A', 'I'].includes(situacao)
    ) {
        return res.status(400).json({
            erro: 'Informe nome, descrição, data válida, situação e carga horária inteira maior que zero.'
        });
    }

    try {
        const [resultado] = await db.execute(`
            INSERT INTO TB_SGE_CURSO (
                nm_curso,
                ds_curso,
                vl_carga_horaria,
                dt_inicio,
                st_curso
            )
            VALUES (?, ?, ?, ?, ?)
        `, [
            String(nome).trim(),
            String(descricao).trim(),
            carga,
            data_inicio,
            situacao
        ]);

        res.status(201).json({
            mensagem: 'Curso cadastrado com sucesso!',
            id_curso: resultado.insertId
        });

    } catch (erro) {
        console.error('Erro ao cadastrar curso:', erro);

        res.status(400).json({
            erro: 'Não foi possível cadastrar o curso.'
        });
    }
});

module.exports = router;
