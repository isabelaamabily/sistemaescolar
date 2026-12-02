
const express = require('express');
const router = express.Router();
const conexao = require('../db');

const { autenticar, permitir } = require('../middleware/auth');

// Somente usuários autenticados podem acessar as disciplinas
router.use(autenticar, permitir('admin', 'secretaria', 'professor'));

// Listar disciplinas e professores vinculados
router.get('/', async (req, res) => {
    try {
        let sql = `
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
        `;

        const params = [];

        // Professor visualiza somente as próprias disciplinas
        if (req.usuario.perfil === 'professor') {
            sql += ' WHERE pd.id_professor = ?';
            params.push(req.usuario.id_usuario);
        }

        sql += `
            GROUP BY
                d.id_disciplina,
                d.nm_disciplina,
                d.ds_disciplina,
                d.nr_carga_horaria
            ORDER BY d.nm_disciplina
        `;

        const [disciplinas] = await conexao.execute(sql, params);

        res.json(disciplinas);

    } catch (erro) {
        console.error('Erro ao listar disciplinas:', erro);

        res.status(500).json({
            erro: 'Não foi possível listar as disciplinas.'
        });
    }
});

// Cadastrar disciplina e associar professor
router.post('/', permitir('admin', 'secretaria'), async (req, res) => {
    const {
        id_secretaria,
        id_curso,
        nome,
        descricao,
        carga_horaria,
        id_professor
    } = req.body || {};

    const secretariaId = Number(id_secretaria);
    const cursoId = Number(id_curso);
    const professorId = Number(id_professor);
    const carga = Number(carga_horaria);

    if (
        !id_secretaria ||
        !id_curso ||
        !String(nome || '').trim() ||
        !String(descricao || '').trim() ||
        !id_professor ||
        !Number.isInteger(secretariaId) ||
        secretariaId <= 0 ||
        !Number.isInteger(cursoId) ||
        cursoId <= 0 ||
        !Number.isInteger(professorId) ||
        professorId <= 0 ||
        !Number.isInteger(carga) ||
        carga <= 0
    ) {
        return res.status(400).json({
            erro: 'Preencha todos os campos. A carga horária deve ser um número inteiro maior que zero.'
        });
    }

    // A secretaria só pode cadastrar disciplinas vinculadas a ela
    if (
        req.usuario.perfil === 'secretaria' &&
        secretariaId !== Number(req.usuario.id_usuario)
    ) {
        return res.status(403).json({
            erro: 'Você só pode cadastrar disciplinas vinculadas à sua secretaria.'
        });
    }

    const conn = await conexao.getConnection();

    try {
        await conn.beginTransaction();

        const [[secretaria]] = await conn.execute(
            `SELECT id_secretaria
             FROM TB_SGE_SECRETARIA
             WHERE id_secretaria = ?`,
            [secretariaId]
        );

        const [[curso]] = await conn.execute(
            `SELECT id_curso
             FROM TB_SGE_CURSO
             WHERE id_curso = ?`,
            [cursoId]
        );

        const [[professor]] = await conn.execute(
            `SELECT id_professor
             FROM TB_SGE_PROFESSOR
             WHERE id_professor = ?`,
            [professorId]
        );

        if (!secretaria || !curso || !professor) {
            await conn.rollback();

            return res.status(400).json({
                erro: 'Confira se a secretaria, o curso e o professor selecionados estão cadastrados.'
            });
        }

        const [resultado] = await conn.execute(`
            INSERT INTO TB_SGE_DISCIPLINA
                (id_secretaria, id_curso, nm_disciplina,
                 ds_disciplina, nr_carga_horaria)
            VALUES (?, ?, ?, ?, ?)
        `, [
            secretariaId,
            cursoId,
            String(nome).trim(),
            String(descricao).trim(),
            carga
        ]);

        await conn.execute(`
            INSERT INTO A_PROFESSOR_DISCIPLINA
                (id_disciplina, id_professor)
            VALUES (?, ?)
        `, [
            resultado.insertId,
            professorId
        ]);

        await conn.commit();

        res.status(201).json({
            mensagem: 'Disciplina cadastrada e professor vinculado com sucesso!',
            id_disciplina: resultado.insertId
        });

    } catch (erro) {
        await conn.rollback();

        console.error('Erro ao cadastrar disciplina:', erro);

        res.status(400).json({
            erro: erro.code === 'ER_DUP_ENTRY'
                ? 'Esse vínculo entre professor e disciplina já existe.'
                : 'Não foi possível cadastrar a disciplina. Verifique os dados informados.'
        });

    } finally {
        conn.release();
    }
});

// Consultar disciplina pelo código
router.get('/:id', async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            erro: 'Código da disciplina inválido.'
        });
    }

    try {
        let sql = `
            SELECT
                d.id_disciplina,
                d.nm_disciplina,
                d.ds_disciplina,
                d.nr_carga_horaria
            FROM TB_SGE_DISCIPLINA d
            WHERE d.id_disciplina = ?
        `;

        const params = [id];

        // Professor só consulta disciplina vinculada a ele
        if (req.usuario.perfil === 'professor') {
            sql += `
                AND EXISTS (
                    SELECT 1
                    FROM A_PROFESSOR_DISCIPLINA pd
                    WHERE pd.id_disciplina = d.id_disciplina
                    AND pd.id_professor = ?
                )
            `;

            params.push(req.usuario.id_usuario);
        }

        const [disciplinas] = await conexao.execute(sql, params);

        if (!disciplinas.length) {
            return res.status(404).json({
                erro: 'Disciplina não encontrada ou sem permissão.'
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
