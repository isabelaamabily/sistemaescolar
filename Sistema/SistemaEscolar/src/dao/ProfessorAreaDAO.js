const AppError = require('../utils/AppError');
const db = require('../config/database');
/** Lista disciplinas associadas ao professor. */
async function minhasDisciplinas(professorId) {
    const [rows] = await db.execute(`
        SELECT d.id_disciplina AS id, d.nm_disciplina AS nome, c.nm_curso AS curso
        FROM A_PROFESSOR_DISCIPLINA pd
        JOIN TB_SGE_DISCIPLINA d ON d.id_disciplina = pd.id_disciplina
        JOIN TB_SGE_CURSO c ON c.id_curso = d.id_curso
        WHERE pd.id_professor = ?
        ORDER BY c.nm_curso, d.nm_disciplina
    `, [professorId]);
    return rows;
}
/** Lista alunos ativos de uma disciplina que pertence ao professor. */
async function alunosDisciplina(disciplinaId, professorId) {
    const [vinculo] = await db.execute(
        'SELECT 1 FROM A_PROFESSOR_DISCIPLINA WHERE id_professor = ? AND id_disciplina = ?',
        [professorId, disciplinaId]
    );
    if (!vinculo.length) throw new AppError('Você não possui acesso a esta disciplina.');
    const [rows] = await db.execute(`
        SELECT m.id_matricula AS matricula_id, u.nm_usuario AS nome, a.nr_matricula AS matricula
        FROM A_ALUNO_DISCIPLINA ad
        JOIN TB_SGE_MATRICULA m ON m.id_matricula = ad.id_matricula
        JOIN TB_SGE_ALUNO a ON a.id_aluno = m.id_aluno
        JOIN TB_SGE_USUARIO u ON u.id_usuario = m.id_aluno
        WHERE ad.id_disciplina = ? AND m.st_matricula = 'A'
        ORDER BY u.nm_usuario
    `, [disciplinaId]);
    return rows;
}
/** Opções de consulta limitadas às disciplinas do professor. */
async function opcoesConsulta(professorId) {
    const [cursos] = await db.execute(`
        SELECT DISTINCT c.id_curso AS id, c.nm_curso AS nome
        FROM A_PROFESSOR_DISCIPLINA pd
        JOIN TB_SGE_DISCIPLINA d ON d.id_disciplina = pd.id_disciplina
        JOIN TB_SGE_CURSO c ON c.id_curso = d.id_curso
        WHERE pd.id_professor = ? ORDER BY c.nm_curso
    `, [professorId]);
    const [disciplinas] = await db.execute(`
        SELECT d.id_disciplina AS id, d.nm_disciplina AS nome,
               d.id_curso AS curso_id, c.nm_curso AS curso
        FROM A_PROFESSOR_DISCIPLINA pd
        JOIN TB_SGE_DISCIPLINA d ON d.id_disciplina = pd.id_disciplina
        JOIN TB_SGE_CURSO c ON c.id_curso = d.id_curso
        WHERE pd.id_professor = ? ORDER BY c.nm_curso, d.nm_disciplina
    `, [professorId]);
    return { cursos, disciplinas };
}
/** Consulta notas e frequência por curso e disciplina. */
async function consultarAlunos(cursoId, disciplinaId, professorId) {
    const [vinculo] = await db.execute(`
        SELECT 1 FROM A_PROFESSOR_DISCIPLINA pd
        JOIN TB_SGE_DISCIPLINA d ON d.id_disciplina = pd.id_disciplina
        WHERE pd.id_professor = ? AND pd.id_disciplina = ? AND d.id_curso = ?
    `, [professorId, disciplinaId, cursoId]);
    if (!vinculo.length) throw new AppError('Disciplina não encontrada ou sem permissão.');
    const [rows] = await db.execute(`
        SELECT m.id_matricula AS matricula_id, u.id_usuario AS aluno_id,
               u.nm_usuario AS nome, a.nr_matricula AS matricula,
               ROUND(AVG(CASE WHEN av.id_avaliacao IS NOT NULL THEN n.vl_nota END), 2) AS media_notas,
               COUNT(DISTINCT CASE WHEN av.id_avaliacao IS NOT NULL THEN n.id_nota END) AS quantidade_notas,
               COUNT(DISTINCT au.id_aula) AS total_aulas,
               COUNT(DISTINCT CASE WHEN fr.st_frequencia = 'PR' THEN au.id_aula END) AS presentes,
               COUNT(DISTINCT CASE WHEN fr.st_frequencia = 'AU' THEN au.id_aula END) AS ausentes,
               COUNT(DISTINCT CASE WHEN fr.st_frequencia = 'JU' THEN au.id_aula END) AS justificadas
        FROM A_ALUNO_DISCIPLINA ad
        JOIN TB_SGE_MATRICULA m ON m.id_matricula = ad.id_matricula AND m.st_matricula = 'A'
        JOIN TB_SGE_ALUNO a ON a.id_aluno = m.id_aluno
        JOIN TB_SGE_USUARIO u ON u.id_usuario = m.id_aluno
        LEFT JOIN TB_SGE_NOTA n ON n.id_matricula = m.id_matricula
        LEFT JOIN TB_SGE_AVALIACAO av ON av.id_avaliacao = n.id_avaliacao AND av.id_disciplina = ?
        LEFT JOIN TB_SGE_AULA au ON au.id_disciplina = ? AND au.id_professor = ?
        LEFT JOIN TB_SGE_FREQUENCIA fr ON fr.id_aula = au.id_aula AND fr.id_matricula = m.id_matricula
        WHERE ad.id_disciplina = ? AND m.id_curso = ?
        GROUP BY m.id_matricula, u.id_usuario, u.nm_usuario, a.nr_matricula
        ORDER BY u.nm_usuario
    `, [disciplinaId, disciplinaId, professorId, disciplinaId, cursoId]);
    return rows;
}
/** Consulta dados individuais, notas e frequência do aluno na disciplina. */
async function consultarAluno(matriculaId, disciplinaId, professorId) {
    const [alunos] = await db.execute(`
        SELECT m.id_matricula AS matricula_id, u.nm_usuario AS nome,
               a.nr_matricula AS matricula, c.nm_curso AS curso,
               d.nm_disciplina AS disciplina
        FROM TB_SGE_MATRICULA m
        JOIN TB_SGE_ALUNO a ON a.id_aluno = m.id_aluno
        JOIN TB_SGE_USUARIO u ON u.id_usuario = m.id_aluno
        JOIN TB_SGE_CURSO c ON c.id_curso = m.id_curso
        JOIN A_ALUNO_DISCIPLINA ad ON ad.id_matricula = m.id_matricula
        JOIN TB_SGE_DISCIPLINA d ON d.id_disciplina = ad.id_disciplina
        JOIN A_PROFESSOR_DISCIPLINA pd ON pd.id_disciplina = d.id_disciplina
        WHERE m.id_matricula = ? AND d.id_disciplina = ?
          AND m.st_matricula = 'A' AND pd.id_professor = ?
    `, [matriculaId, disciplinaId, professorId]);
    if (!alunos.length) throw new AppError('Aluno não encontrado nesta disciplina ou sem permissão.');
    const [notas] = await db.execute(`
        SELECT av.id_avaliacao AS id, av.nm_avaliacao AS titulo,
               DATE_FORMAT(av.dt_avaliacao, '%Y-%m-%d') AS data_avaliacao,
               n.vl_nota AS valor
        FROM TB_SGE_AVALIACAO av
        LEFT JOIN TB_SGE_NOTA n ON n.id_avaliacao = av.id_avaliacao AND n.id_matricula = ?
        WHERE av.id_disciplina = ? AND av.id_professor = ?
        ORDER BY av.dt_avaliacao DESC, av.id_avaliacao DESC
    `, [matriculaId, disciplinaId, professorId]);
    const [frequencias] = await db.execute(`
        SELECT au.id_aula AS id, DATE_FORMAT(au.dt_aula, '%Y-%m-%d') AS data_aula,
               au.ds_conteudo AS conteudo, fr.st_frequencia AS situacao
        FROM TB_SGE_AULA au
        LEFT JOIN TB_SGE_FREQUENCIA fr ON fr.id_aula = au.id_aula AND fr.id_matricula = ?
        WHERE au.id_disciplina = ? AND au.id_professor = ?
        ORDER BY au.dt_aula DESC, au.id_aula DESC
    `, [matriculaId, disciplinaId, professorId]);
    return { aluno: alunos[0], notas, frequencias };
}
/** Cria um planejamento para uma disciplina vinculada ao professor. */
async function planejar(dados) {
    const [vinculo] = await db.execute(
        'SELECT 1 FROM A_PROFESSOR_DISCIPLINA WHERE id_professor = ? AND id_disciplina = ?',
        [dados.professor_id, Number(dados.disciplina_id)]
    );
    if (!vinculo.length) throw new AppError('Você não está vinculado a esta disciplina.');
    if (!dados.titulo || dados.titulo.trim().length > 120 || !dados.data_planejamento || String(dados.descricao || '').length > 500) throw new AppError('Informe um título de até 120 caracteres, uma data e uma descrição de até 500 caracteres.');
    const [resultado] = await db.execute(`
        INSERT INTO TB_SGE_PLANEJAMENTO (id_professor, id_disciplina, nm_planejamento, ds_planejamento, dt_planejamento)
        VALUES (?, ?, ?, ?, ?)
    `, [dados.professor_id, Number(dados.disciplina_id), dados.titulo.trim(), dados.descricao || null, dados.data_planejamento]);
    return resultado.insertId;
}
/** Lista planejamentos do professor. */
async function listarPlanejamentos(professorId) {
    const [rows] = await db.execute(`
        SELECT p.id_planejamento AS id, p.nm_planejamento AS titulo,
               p.ds_planejamento AS descricao, p.dt_planejamento AS data_planejamento,
               d.nm_disciplina AS disciplina, c.nm_curso AS curso
        FROM TB_SGE_PLANEJAMENTO p
        JOIN TB_SGE_DISCIPLINA d ON d.id_disciplina = p.id_disciplina
        JOIN TB_SGE_CURSO c ON c.id_curso = d.id_curso
        WHERE p.id_professor = ? ORDER BY p.dt_planejamento DESC, p.id_planejamento DESC
    `, [professorId]);
    return rows;
}
/** Gera médias das disciplinas vinculadas ao professor. */
async function grafico(professorId) {
    const [rows] = await db.execute(`
        SELECT d.nm_disciplina AS disciplina, ROUND(AVG(n.vl_nota), 2) AS media
        FROM A_PROFESSOR_DISCIPLINA pd
        JOIN TB_SGE_DISCIPLINA d ON d.id_disciplina = pd.id_disciplina
        LEFT JOIN TB_SGE_AVALIACAO av ON av.id_disciplina = d.id_disciplina AND av.id_professor = pd.id_professor
        LEFT JOIN TB_SGE_NOTA n ON n.id_avaliacao = av.id_avaliacao
        WHERE pd.id_professor = ?
        GROUP BY d.id_disciplina, d.nm_disciplina ORDER BY d.nm_disciplina
    `, [professorId]);
    return rows;
}
/** Registra uma aula associada a uma disciplina do professor. */
async function registrarAula(dados) {
    const [vinculo] = await db.execute(
        'SELECT 1 FROM A_PROFESSOR_DISCIPLINA WHERE id_professor = ? AND id_disciplina = ?',
        [dados.professor_id, Number(dados.disciplina_id)]
    );
    if (!vinculo.length) throw new AppError('Você não está vinculado a esta disciplina.');
    if (!dados.data_aula || !dados.conteudo || dados.conteudo.trim().length > 200) throw new AppError('Informe a data e um conteúdo de até 200 caracteres.');
    const [resultado] = await db.execute(`
        INSERT INTO TB_SGE_AULA (id_professor, id_disciplina, dt_aula, ds_conteudo)
        VALUES (?, ?, ?, ?)
    `, [dados.professor_id, Number(dados.disciplina_id), dados.data_aula, dados.conteudo.trim()]);
    return resultado.insertId;
}
/** Lista aulas do professor com disciplina e quantidade de frequências. */
async function listarAulas(professorId) {
    const [rows] = await db.execute(`
        SELECT au.id_aula AS id, DATE_FORMAT(au.dt_aula, '%Y-%m-%d') AS data_aula,
               au.ds_conteudo AS conteudo, d.nm_disciplina AS disciplina,
               c.nm_curso AS curso, COUNT(fr.id_frequencia) AS registros
        FROM TB_SGE_AULA au
        JOIN TB_SGE_DISCIPLINA d ON d.id_disciplina = au.id_disciplina
        JOIN TB_SGE_CURSO c ON c.id_curso = d.id_curso
        LEFT JOIN TB_SGE_FREQUENCIA fr ON fr.id_aula = au.id_aula
        WHERE au.id_professor = ?
        GROUP BY au.id_aula, au.dt_aula, au.ds_conteudo, d.nm_disciplina, c.nm_curso
        ORDER BY au.dt_aula DESC, au.id_aula DESC
    `, [professorId]);
    return rows;
}
/** Carrega a aula e os alunos vinculados à disciplina para lançar frequência. */
async function listarFrequencia(aulaId, professorId) {
    const [aulas] = await db.execute(`
        SELECT au.id_aula AS id, au.id_disciplina AS disciplina_id,
               DATE_FORMAT(au.dt_aula, '%Y-%m-%d') AS data_aula,
               au.ds_conteudo AS conteudo, d.nm_disciplina AS disciplina
        FROM TB_SGE_AULA au JOIN TB_SGE_DISCIPLINA d ON d.id_disciplina = au.id_disciplina
        WHERE au.id_aula = ? AND au.id_professor = ?
    `, [aulaId, professorId]);
    if (!aulas.length) throw new AppError('Aula não encontrada.');
    const [alunos] = await db.execute(`
        SELECT m.id_matricula AS matricula_id, u.nm_usuario AS nome,
               fr.st_frequencia AS situacao
        FROM A_ALUNO_DISCIPLINA ad
        JOIN TB_SGE_MATRICULA m ON m.id_matricula = ad.id_matricula
        JOIN TB_SGE_USUARIO u ON u.id_usuario = m.id_aluno
        LEFT JOIN TB_SGE_FREQUENCIA fr ON fr.id_aula = ? AND fr.id_matricula = m.id_matricula
        WHERE ad.id_disciplina = ? AND m.st_matricula = 'A'
        ORDER BY u.nm_usuario
    `, [aulaId, aulas[0].disciplina_id]);
    return { aula: aulas[0], alunos };
}
/** Salva presença, ausência ou justificativa para os alunos da disciplina da aula. */
async function frequencia(aulaId, registros, professorId) {
    if (!Array.isArray(registros)) throw new AppError('A lista de frequência é inválida.');
    const [aulas] = await db.execute(
        'SELECT id_disciplina, dt_aula FROM TB_SGE_AULA WHERE id_aula = ? AND id_professor = ?',
        [aulaId, professorId]
    );
    if (!aulas.length) throw new AppError('Aula não encontrada.');
    const situacoes = { PRESENTE: 'PR', AUSENTE: 'AU', JUSTIFICADO: 'JU', PR: 'PR', AU: 'AU', JU: 'JU' };
    const conexao = await db.getConnection();
    try {
        await conexao.beginTransaction();
        for (const registro of registros) {
            const matriculaId = Number(registro.matricula_id);
            const situacao = situacoes[registro.situacao];
            if (!Number.isInteger(matriculaId) || !situacao) throw new AppError('Registro de frequência inválido.');
            const [vinculo] = await conexao.execute(`
                SELECT 1 FROM A_ALUNO_DISCIPLINA ad
                JOIN TB_SGE_MATRICULA m ON m.id_matricula = ad.id_matricula
                WHERE ad.id_matricula = ? AND ad.id_disciplina = ? AND m.st_matricula = 'A'
            `, [matriculaId, aulas[0].id_disciplina]);
            if (!vinculo.length) throw new AppError('Aluno não está ativo ou vinculado à disciplina desta aula.');
            await conexao.execute(`
                INSERT INTO TB_SGE_FREQUENCIA (id_aula, id_matricula, dt_aula, nr_aula, st_frequencia)
                VALUES (?, ?, ?, 1, ?)
                ON DUPLICATE KEY UPDATE st_frequencia = VALUES(st_frequencia), dt_registro = NOW()
            `, [aulaId, matriculaId, aulas[0].dt_aula, situacao]);
        }
        await conexao.commit();
    } catch (erro) {
        await conexao.rollback();
        throw erro;
    } finally {
        conexao.release();
    }
}
module.exports = { minhasDisciplinas, alunosDisciplina, opcoesConsulta, consultarAlunos, consultarAluno, planejar, listarPlanejamentos, grafico, registrarAula, listarAulas, listarFrequencia, frequencia };
