
const express = require('express');
const router = express.Router();
const db = require('../db');
const { autenticar, permitir } = require('../middleware/auth');

router.use(
    autenticar,
    permitir('admin', 'professor')
);

// Consulta padrão das avaliações
const consultaAvaliacoes = `
    SELECT
        a.id_avaliacao,
        a.id_turma,
        a.id_professor,
        a.id_disciplina,
        a.nm_avaliacao,
        a.ds_avaliacao,
        a.dt_avaliacao,

        d.nm_disciplina,
        t.nm_turma,
        c.nm_curso,
        u.nm_usuario AS professor,

        (
            SELECT COUNT(DISTINCT m.id_aluno)
            FROM A_TURMA_MATRICULA tm
            INNER JOIN TB_SGE_MATRICULA m
                ON m.id_matricula = tm.id_matricula
            INNER JOIN TB_SGE_ALUNO al
                ON al.id_aluno = m.id_aluno
            WHERE tm.id_turma = a.id_turma
              AND m.st_matricula = 'A'
              AND al.st_aluno = 'A'
        ) AS total_alunos,

        (
            SELECT COUNT(DISTINCT n.id_aluno)
            FROM TB_SGE_NOTA n
            INNER JOIN A_TURMA_MATRICULA tm
                ON tm.id_turma = a.id_turma
            INNER JOIN TB_SGE_MATRICULA m
                ON m.id_matricula = tm.id_matricula
               AND m.id_aluno = n.id_aluno
            INNER JOIN TB_SGE_ALUNO al
                ON al.id_aluno = m.id_aluno
            WHERE n.id_avaliacao = a.id_avaliacao
              AND m.st_matricula = 'A'
              AND al.st_aluno = 'A'
        ) AS alunos_avaliados

    FROM TB_SGE_AVALIACAO a

    INNER JOIN TB_SGE_DISCIPLINA d
        ON d.id_disciplina = a.id_disciplina

    INNER JOIN TB_SGE_TURMA t
        ON t.id_turma = a.id_turma

    INNER JOIN TB_SGE_CURSO c
        ON c.id_curso = t.id_curso

    INNER JOIN TB_SGE_USUARIO u
        ON u.id_usuario = a.id_professor
`;

// Listar avaliações
router.get('/', async (req, res) => {
    try {
        let sql = consultaAvaliacoes;
        const params = [];

        if (req.usuario.perfil === 'professor') {
            sql += ' WHERE a.id_professor = ?';
            params.push(req.usuario.id_usuario);
        }

        sql += ' ORDER BY a.dt_avaliacao DESC';

        const [rows] = await db.execute(sql, params);

        const avaliacoes = rows.map(avaliacao => {
            const total = Number(avaliacao.total_alunos);
            const avaliados = Number(avaliacao.alunos_avaliados);

            return {
                ...avaliacao,
                total_alunos: total,
                alunos_avaliados: avaliados,
                status: total > 0 && avaliados >= total
                    ? 'CONCLUIDA'
                    : 'PENDENTE'
            };
        });

        res.json(avaliacoes);

    } catch (e) {
        console.error('Listar avaliações:', e);

        res.status(500).json({
            erro: 'Não foi possível listar as avaliações.'
        });
    }
});

// Consultar avaliação específica
router.get('/:id', async (req, res) => {
    try {
        let sql = consultaAvaliacoes + `
            WHERE a.id_avaliacao = ?
        `;

        const params = [req.params.id];

        if (req.usuario.perfil === 'professor') {
            sql += ' AND a.id_professor = ?';
            params.push(req.usuario.id_usuario);
        }

        const [rows] = await db.execute(sql, params);

        if (!rows.length) {
            return res.status(404).json({
                erro: 'Avaliação não encontrada ou sem permissão.'
            });
        }

        const avaliacao = rows[0];

        const total = Number(avaliacao.total_alunos);
        const avaliados = Number(avaliacao.alunos_avaliados);

        res.json({
            ...avaliacao,
            total_alunos: total,
            alunos_avaliados: avaliados,
            status: total > 0 && avaliados >= total
                ? 'CONCLUIDA'
                : 'PENDENTE'
        });

    } catch (e) {
        console.error('Consultar avaliação:', e);

        res.status(500).json({
            erro: 'Não foi possível consultar a avaliação.'
        });
    }
});

// Cadastrar avaliação
router.post('/', async (req, res) => {
    const {
        id_turma,
        id_disciplina,
        nome,
        descricao,
        data
    } = req.body || {};

    const turmaId = Number(id_turma);
    const disciplinaId = Number(id_disciplina);

    if (
        !Number.isInteger(turmaId) ||
        turmaId <= 0 ||
        !Number.isInteger(disciplinaId) ||
        disciplinaId <= 0 ||
        !nome?.trim() ||
        !descricao?.trim() ||
        !data ||
        !/^\d{4}-\d{2}-\d{2}$/.test(data)
    ) {
        return res.status(400).json({
            erro: 'Informe a turma, disciplina, nome, descrição e data da avaliação.'
        });
    }

    try {
        let sql = `
            SELECT id_professor
            FROM A_TURMA_DISCIPLINA
            WHERE id_turma = ?
              AND id_disciplina = ?
        `;

        const params = [turmaId, disciplinaId];

        if (req.usuario.perfil === 'professor') {
            sql += ' AND id_professor = ?';
            params.push(req.usuario.id_usuario);

        } else if (req.body.id_professor) {
            const professorId = Number(req.body.id_professor);

            if (!Number.isInteger(professorId) || professorId <= 0) {
                return res.status(400).json({
                    erro: 'Professor inválido.'
                });
            }

            sql += ' AND id_professor = ?';
            params.push(professorId);
        }

        const [vinculos] = await db.execute(sql, params);

        if (!vinculos.length) {
            return res.status(400).json({
                erro: 'Essa disciplina não está vinculada à turma e ao professor selecionados.'
            });
        }

        const professorId = req.usuario.perfil === 'professor'
            ? req.usuario.id_usuario
            : Number(req.body.id_professor || vinculos[0].id_professor);

        const [resultado] = await db.execute(`
            INSERT INTO TB_SGE_AVALIACAO (
                id_turma,
                id_professor,
                id_disciplina,
                nm_avaliacao,
                ds_avaliacao,
                dt_avaliacao
            )
            VALUES (?, ?, ?, ?, ?, ?)
        `, [
            turmaId,
            professorId,
            disciplinaId,
            nome.trim(),
            descricao.trim(),
            data
        ]);

        res.status(201).json({
            mensagem: 'Avaliação cadastrada com sucesso!',
            id_avaliacao: resultado.insertId
        });

    } catch (e) {
        console.error('Cadastrar avaliação:', e);

        res.status(500).json({
            erro: 'Não foi possível cadastrar a avaliação.'
        });
    }
});

// Editar avaliação
router.put('/:id', async (req, res) => {
    const {
        id_turma,
        id_disciplina,
        nome,
        descricao,
        data
    } = req.body || {};

    const turmaId = Number(id_turma);
    const disciplinaId = Number(id_disciplina);

    if (
        !Number.isInteger(turmaId) ||
        turmaId <= 0 ||
        !Number.isInteger(disciplinaId) ||
        disciplinaId <= 0 ||
        !nome?.trim() ||
        !descricao?.trim() ||
        !data ||
        !/^\d{4}-\d{2}-\d{2}$/.test(data)
    ) {
        return res.status(400).json({
            erro: 'Informe a turma, disciplina, nome, descrição e data da avaliação.'
        });
    }

    try {
        let sqlBusca = `
            SELECT id_avaliacao, id_professor
            FROM TB_SGE_AVALIACAO
            WHERE id_avaliacao = ?
        `;

        const paramsBusca = [req.params.id];

        if (req.usuario.perfil === 'professor') {
            sqlBusca += ' AND id_professor = ?';
            paramsBusca.push(req.usuario.id_usuario);
        }

        const [avaliacoes] = await db.execute(sqlBusca, paramsBusca);

        if (!avaliacoes.length) {
            return res.status(404).json({
                erro: 'Avaliação não encontrada ou sem permissão.'
            });
        }

        const professorId = avaliacoes[0].id_professor;

        const [vinculos] = await db.execute(`
            SELECT id_professor
            FROM A_TURMA_DISCIPLINA
            WHERE id_turma = ?
              AND id_disciplina = ?
              AND id_professor = ?
        `, [turmaId, disciplinaId, professorId]);

        if (!vinculos.length) {
            return res.status(400).json({
                erro: 'O professor não está vinculado à disciplina e à turma selecionadas.'
            });
        }

        await db.execute(`
            UPDATE TB_SGE_AVALIACAO
            SET
                id_turma = ?,
                id_disciplina = ?,
                nm_avaliacao = ?,
                ds_avaliacao = ?,
                dt_avaliacao = ?
            WHERE id_avaliacao = ?
        `, [
            turmaId,
            disciplinaId,
            nome.trim(),
            descricao.trim(),
            data,
            req.params.id
        ]);

        res.json({
            mensagem: 'Avaliação atualizada com sucesso!'
        });

    } catch (e) {
        console.error('Editar avaliação:', e);

        res.status(500).json({
            erro: 'Não foi possível editar a avaliação.'
        });
    }
});

module.exports = router;
