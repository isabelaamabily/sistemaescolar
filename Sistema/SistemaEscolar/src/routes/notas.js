
const express = require('express');
const router = express.Router();
const db = require('../db');
const { autenticar, permitir } = require('../middleware/auth');

router.use(
    autenticar,
    permitir('admin', 'professor', 'aluno')
);

// =====================================================
// CURSOS DISPONÍVEIS
// =====================================================

router.get(
    '/cursos',
    permitir('admin', 'professor'),
    async (req, res) => {
        try {
            let sql = `
                SELECT DISTINCT
                    c.id_curso,
                    c.nm_curso
                FROM TB_SGE_CURSO c
                INNER JOIN TB_SGE_TURMA t
                    ON t.id_curso = c.id_curso
                INNER JOIN A_TURMA_DISCIPLINA td
                    ON td.id_turma = t.id_turma
                WHERE c.st_curso = 'A'
            `;

            const params = [];

            if (req.usuario.perfil === 'professor') {
                sql += ' AND td.id_professor = ?';
                params.push(req.usuario.id_usuario);
            }

            sql += ' ORDER BY c.nm_curso';

            const [rows] = await db.execute(sql, params);

            res.json(rows);

        } catch (e) {
            console.error('Listar cursos para notas:', e);

            res.status(500).json({
                erro: 'Não foi possível listar os cursos.'
            });
        }
    }
);

// =====================================================
// DISCIPLINAS DO CURSO
// =====================================================

router.get(
    '/disciplinas',
    permitir('admin', 'professor'),
    async (req, res) => {
        const cursoId = Number(req.query.id_curso);

        if (!Number.isInteger(cursoId) || cursoId <= 0) {
            return res.status(400).json({
                erro: 'Informe um curso válido.'
            });
        }

        try {
            let sql = `
                SELECT DISTINCT
                    d.id_disciplina,
                    d.nm_disciplina
                FROM TB_SGE_DISCIPLINA d
                INNER JOIN TB_SGE_CURSO c
                    ON c.id_curso = d.id_curso
                INNER JOIN A_TURMA_DISCIPLINA td
                    ON td.id_disciplina = d.id_disciplina
                INNER JOIN TB_SGE_TURMA t
                    ON t.id_turma = td.id_turma
                WHERE c.id_curso = ?
            `;

            const params = [cursoId];

            if (req.usuario.perfil === 'professor') {
                sql += ' AND td.id_professor = ?';
                params.push(req.usuario.id_usuario);
            }

            sql += ' ORDER BY d.nm_disciplina';

            const [rows] = await db.execute(sql, params);

            res.json(rows);

        } catch (e) {
            console.error('Listar disciplinas para notas:', e);

            res.status(500).json({
                erro: 'Não foi possível listar as disciplinas.'
            });
        }
    }
);

// =====================================================
// TURMAS DA DISCIPLINA
// =====================================================

router.get(
    '/turmas',
    permitir('admin', 'professor'),
    async (req, res) => {
        const cursoId = Number(req.query.id_curso);
        const disciplinaId = Number(req.query.id_disciplina);

        if (
            !Number.isInteger(cursoId) || cursoId <= 0 ||
            !Number.isInteger(disciplinaId) || disciplinaId <= 0
        ) {
            return res.status(400).json({
                erro: 'Informe o curso e a disciplina.'
            });
        }

        try {
            let sql = `
                SELECT DISTINCT
                    t.id_turma,
                    t.nm_turma,
                    t.ds_turno
                FROM TB_SGE_TURMA t
                INNER JOIN A_TURMA_DISCIPLINA td
                    ON td.id_turma = t.id_turma
                INNER JOIN TB_SGE_DISCIPLINA d
                    ON d.id_disciplina = td.id_disciplina
                WHERE t.id_curso = ?
                  AND d.id_disciplina = ?
            `;

            const params = [cursoId, disciplinaId];

            if (req.usuario.perfil === 'professor') {
                sql += ' AND td.id_professor = ?';
                params.push(req.usuario.id_usuario);
            }

            sql += ' ORDER BY t.nm_turma';

            const [rows] = await db.execute(sql, params);

            res.json(rows);

        } catch (e) {
            console.error('Listar turmas para notas:', e);

            res.status(500).json({
                erro: 'Não foi possível listar as turmas.'
            });
        }
    }
);

// =====================================================
// AVALIAÇÕES DA TURMA E DISCIPLINA
// =====================================================

router.get(
    '/avaliacoes-disponiveis',
    permitir('admin', 'professor'),
    async (req, res) => {
        const turmaId = Number(req.query.id_turma);
        const disciplinaId = Number(req.query.id_disciplina);

        if (
            !Number.isInteger(turmaId) || turmaId <= 0 ||
            !Number.isInteger(disciplinaId) || disciplinaId <= 0
        ) {
            return res.status(400).json({
                erro: 'Informe a turma e a disciplina.'
            });
        }

        try {
            let sql = `
                SELECT
                    av.id_avaliacao,
                    av.nm_avaliacao,
                    av.dt_avaliacao
                FROM TB_SGE_AVALIACAO av
                WHERE av.id_turma = ?
                  AND av.id_disciplina = ?
            `;

            const params = [turmaId, disciplinaId];

            if (req.usuario.perfil === 'professor') {
                sql += ' AND av.id_professor = ?';
                params.push(req.usuario.id_usuario);
            }

            sql += ' ORDER BY av.dt_avaliacao DESC';

            const [rows] = await db.execute(sql, params);

            res.json(rows);

        } catch (e) {
            console.error('Listar avaliações para notas:', e);

            res.status(500).json({
                erro: 'Não foi possível listar as avaliações.'
            });
        }
    }
);

// =====================================================
// ALUNOS DA AVALIAÇÃO
// Retorna os alunos e as notas já cadastradas.
// =====================================================

router.get(
    '/alunos-da-avaliacao',
    permitir('admin', 'professor'),
    async (req, res) => {
        const avaliacaoId = Number(req.query.id_avaliacao);

        if (!Number.isInteger(avaliacaoId) || avaliacaoId <= 0) {
            return res.status(400).json({
                erro: 'Informe uma avaliação válida.'
            });
        }

        try {
            let sql = `
                SELECT
                    av.id_avaliacao,
                    av.id_turma,
                    av.id_disciplina,
                    av.id_professor
                FROM TB_SGE_AVALIACAO av
                WHERE av.id_avaliacao = ?
            `;

            const params = [avaliacaoId];

            if (req.usuario.perfil === 'professor') {
                sql += ' AND av.id_professor = ?';
                params.push(req.usuario.id_usuario);
            }

            const [avaliacoes] = await db.execute(sql, params);

            if (!avaliacoes.length) {
                return res.status(404).json({
                    erro: 'Avaliação não encontrada ou sem permissão.'
                });
            }

            const avaliacao = avaliacoes[0];

            const [alunos] = await db.execute(`
                SELECT
                    a.id_aluno,
                    u.nm_usuario AS nome,
                    n.id_nota,
                    n.vl_nota AS nota
                FROM A_TURMA_MATRICULA tm
                INNER JOIN TB_SGE_MATRICULA m
                    ON m.id_matricula = tm.id_matricula
                INNER JOIN TB_SGE_ALUNO a
                    ON a.id_aluno = m.id_aluno
                INNER JOIN TB_SGE_USUARIO u
                    ON u.id_usuario = a.id_aluno
                LEFT JOIN TB_SGE_NOTA n
                    ON n.id_aluno = a.id_aluno
                   AND n.id_avaliacao = ?
                WHERE tm.id_turma = ?
                  AND m.st_matricula = 'A'
                  AND a.st_aluno = 'A'
                ORDER BY u.nm_usuario
            `, [avaliacaoId, avaliacao.id_turma]);

            res.json(alunos);

        } catch (e) {
            console.error('Listar alunos da avaliação:', e);

            res.status(500).json({
                erro: 'Não foi possível listar os alunos da avaliação.'
            });
        }
    }
);

// =====================================================
// LISTAR NOTAS
// =====================================================

router.get('/', async (req, res) => {
    try {
        let sql = `
            SELECT
                n.id_nota,
                n.id_aluno,
                aluno.nm_usuario AS aluno,
                n.id_avaliacao,
                av.nm_avaliacao AS avaliacao,
                d.nm_disciplina AS disciplina,
                t.nm_turma AS turma,
                c.nm_curso AS curso,
                n.vl_nota,
                n.dt_registro
            FROM TB_SGE_NOTA n

            INNER JOIN TB_SGE_USUARIO aluno
                ON aluno.id_usuario = n.id_aluno

            INNER JOIN TB_SGE_AVALIACAO av
                ON av.id_avaliacao = n.id_avaliacao

            INNER JOIN TB_SGE_DISCIPLINA d
                ON d.id_disciplina = av.id_disciplina

            INNER JOIN TB_SGE_TURMA t
                ON t.id_turma = av.id_turma

            INNER JOIN TB_SGE_CURSO c
                ON c.id_curso = t.id_curso

            WHERE EXISTS (
                SELECT 1
                FROM TB_SGE_MATRICULA m
                INNER JOIN A_TURMA_MATRICULA tm
                    ON tm.id_matricula = m.id_matricula
                WHERE m.id_aluno = n.id_aluno
                  AND tm.id_turma = av.id_turma
                  AND m.st_matricula = 'A'
            )
        `;

        const params = [];

        if (req.usuario.perfil === 'aluno') {
            sql += ' AND n.id_aluno = ?';
            params.push(req.usuario.id_usuario);

        } else if (req.usuario.perfil === 'professor') {
            sql += ' AND av.id_professor = ?';
            params.push(req.usuario.id_usuario);
        }

        sql += ' ORDER BY n.dt_registro DESC';

        const [rows] = await db.execute(sql, params);

        res.json(rows);

    } catch (e) {
        console.error('Listar notas:', e);

        res.status(500).json({
            erro: 'Não foi possível listar as notas.'
        });
    }
});

// =====================================================
// CONSULTAR NOTA POR CÓDIGO
// =====================================================

router.get('/:id', async (req, res) => {
    try {
        let sql = `
            SELECT
                n.id_nota,
                n.id_aluno,
                aluno.nm_usuario AS aluno,
                n.id_avaliacao,
                av.nm_avaliacao AS avaliacao,
                d.nm_disciplina AS disciplina,
                t.nm_turma AS turma,
                c.nm_curso AS curso,
                n.vl_nota,
                n.dt_registro
            FROM TB_SGE_NOTA n

            INNER JOIN TB_SGE_USUARIO aluno
                ON aluno.id_usuario = n.id_aluno

            INNER JOIN TB_SGE_AVALIACAO av
                ON av.id_avaliacao = n.id_avaliacao

            INNER JOIN TB_SGE_DISCIPLINA d
                ON d.id_disciplina = av.id_disciplina

            INNER JOIN TB_SGE_TURMA t
                ON t.id_turma = av.id_turma

            INNER JOIN TB_SGE_CURSO c
                ON c.id_curso = t.id_curso

            WHERE n.id_nota = ?
        `;

        const params = [req.params.id];

        if (req.usuario.perfil === 'aluno') {
            sql += ' AND n.id_aluno = ?';
            params.push(req.usuario.id_usuario);

        } else if (req.usuario.perfil === 'professor') {
            sql += ' AND av.id_professor = ?';
            params.push(req.usuario.id_usuario);
        }

        const [rows] = await db.execute(sql, params);

        if (!rows.length) {
            return res.status(404).json({
                erro: 'Nota não encontrada ou sem permissão.'
            });
        }

        res.json(rows[0]);

    } catch (e) {
        console.error('Consultar nota:', e);

        res.status(500).json({
            erro: 'Não foi possível consultar a nota.'
        });
    }
});

// =====================================================
// SALVAR VÁRIAS NOTAS DE UMA VEZ
// =====================================================

router.post(
    '/lote',
    permitir('admin', 'professor'),
    async (req, res) => {
        const avaliacaoId = Number(req.body?.id_avaliacao);
        const notas = req.body?.notas;

        if (
            !Number.isInteger(avaliacaoId) ||
            avaliacaoId <= 0 ||
            !Array.isArray(notas) ||
            notas.length === 0
        ) {
            return res.status(400).json({
                erro: 'Informe a avaliação e pelo menos uma nota.'
            });
        }

        const ids = new Set();

        for (const item of notas) {
            const alunoId = Number(item.id_aluno);
            const valor = Number(item.nota);

            if (
                !Number.isInteger(alunoId) ||
                alunoId <= 0 ||
                item.nota === '' ||
                item.nota === null ||
                item.nota === undefined ||
                !Number.isFinite(valor) ||
                valor < 0 ||
                valor > 10 ||
                ids.has(alunoId)
            ) {
                return res.status(400).json({
                    erro: 'Confira os alunos e as notas. Os valores devem estar entre 0 e 10 e não pode haver alunos repetidos.'
                });
            }

            ids.add(alunoId);
        }

        let conexao;

        try {
            conexao = await db.getConnection();

            await conexao.beginTransaction();

            // Verifica a avaliação e a permissão do professor
            let sqlAvaliacao = `
                SELECT
                    id_avaliacao,
                    id_turma,
                    id_disciplina,
                    id_professor
                FROM TB_SGE_AVALIACAO
                WHERE id_avaliacao = ?
            `;

            const paramsAvaliacao = [avaliacaoId];

            if (req.usuario.perfil === 'professor') {
                sqlAvaliacao += ' AND id_professor = ?';
                paramsAvaliacao.push(req.usuario.id_usuario);
            }

            const [avaliacoes] = await conexao.execute(
                sqlAvaliacao,
                paramsAvaliacao
            );

            if (!avaliacoes.length) {
                await conexao.rollback();

                return res.status(404).json({
                    erro: 'Avaliação não encontrada ou sem permissão.'
                });
            }

            const avaliacao = avaliacoes[0];

            // Busca os alunos ativos e matriculados na turma
            const [alunos] = await conexao.execute(`
                SELECT DISTINCT
                    a.id_aluno
                FROM A_TURMA_MATRICULA tm
                INNER JOIN TB_SGE_MATRICULA m
                    ON m.id_matricula = tm.id_matricula
                INNER JOIN TB_SGE_ALUNO a
                    ON a.id_aluno = m.id_aluno
                WHERE tm.id_turma = ?
                  AND m.st_matricula = 'A'
                  AND a.st_aluno = 'A'
            `, [avaliacao.id_turma]);

            const alunosPermitidos = new Set(
                alunos.map(aluno => Number(aluno.id_aluno))
            );

            // Impede notas de alunos de outras turmas
            for (const item of notas) {
                if (!alunosPermitidos.has(Number(item.id_aluno))) {
                    await conexao.rollback();

                    return res.status(400).json({
                        erro: 'Um ou mais alunos não pertencem à turma desta avaliação.'
                    });
                }
            }

            // Insere ou atualiza as notas existentes
            for (const item of notas) {
                await conexao.execute(`
                    INSERT INTO TB_SGE_NOTA (
                        id_aluno,
                        id_avaliacao,
                        vl_nota
                    )
                    VALUES (?, ?, ?)

                    ON DUPLICATE KEY UPDATE
                        vl_nota = VALUES(vl_nota),
                        dt_registro = CURRENT_TIMESTAMP
                `, [
                    Number(item.id_aluno),
                    avaliacaoId,
                    Number(item.nota).toFixed(2)
                ]);
            }

            await conexao.commit();

            res.json({
                mensagem: 'Notas salvas com sucesso!',
                quantidade: notas.length
            });

        } catch (e) {
            if (conexao) {
                await conexao.rollback();
            }

            console.error('Salvar notas em lote:', e);

            res.status(500).json({
                erro: 'Não foi possível salvar as notas.'
            });

        } finally {
            if (conexao) {
                conexao.release();
            }
        }
    }
);

// =====================================================
// REGISTRAR OU ATUALIZAR UMA NOTA INDIVIDUAL
// =====================================================

router.post(
    '/',
    permitir('admin', 'professor'),
    async (req, res) => {
        const alunoId = Number(req.body?.id_aluno);
        const avaliacaoId = Number(req.body?.id_avaliacao);
        const valor = Number(req.body?.nota);

        if (
            !Number.isInteger(alunoId) || alunoId <= 0 ||
            !Number.isInteger(avaliacaoId) || avaliacaoId <= 0 ||
            req.body.nota === '' ||
            req.body.nota === undefined ||
            !Number.isFinite(valor) ||
            valor < 0 ||
            valor > 10
        ) {
            return res.status(400).json({
                erro: 'Informe aluno, avaliação e uma nota entre 0 e 10.'
            });
        }

        try {
            let sql = `
                SELECT av.id_turma
                FROM TB_SGE_AVALIACAO av
                WHERE av.id_avaliacao = ?
            `;

            const params = [avaliacaoId];

            if (req.usuario.perfil === 'professor') {
                sql += ' AND av.id_professor = ?';
                params.push(req.usuario.id_usuario);
            }

            const [avaliacoes] = await db.execute(sql, params);

            if (!avaliacoes.length) {
                return res.status(404).json({
                    erro: 'Avaliação não encontrada ou sem permissão.'
                });
            }

            const [alunos] = await db.execute(`
                SELECT a.id_aluno
                FROM A_TURMA_MATRICULA tm
                INNER JOIN TB_SGE_MATRICULA m
                    ON m.id_matricula = tm.id_matricula
                INNER JOIN TB_SGE_ALUNO a
                    ON a.id_aluno = m.id_aluno
                WHERE tm.id_turma = ?
                  AND a.id_aluno = ?
                  AND a.st_aluno = 'A'
                  AND m.st_matricula = 'A'
                LIMIT 1
            `, [avaliacoes[0].id_turma, alunoId]);

            if (!alunos.length) {
                return res.status(400).json({
                    erro: 'O aluno não possui matrícula ativa nesta turma.'
                });
            }

            const [resultado] = await db.execute(`
                INSERT INTO TB_SGE_NOTA (
                    id_aluno,
                    id_avaliacao,
                    vl_nota
                )
                VALUES (?, ?, ?)

                ON DUPLICATE KEY UPDATE
                    vl_nota = VALUES(vl_nota),
                    dt_registro = CURRENT_TIMESTAMP
            `, [
                alunoId,
                avaliacaoId,
                valor.toFixed(2)
            ]);

            res.status(201).json({
                mensagem: 'Nota salva com sucesso!',
                id_nota: resultado.insertId
            });

        } catch (e) {
            console.error('Registrar nota:', e);

            res.status(500).json({
                erro: 'Não foi possível registrar a nota.'
            });
        }
    }
);

module.exports = router;
