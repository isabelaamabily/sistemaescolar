const AppError = require('../utils/AppError');
const db = require('../config/database');
/** Retorna somente avaliações das disciplinas vinculadas ao professor autenticado. */
async function listar(professorId) {
    const [rows] = await db.execute(`
        SELECT av.id_avaliacao AS id, av.nm_avaliacao AS titulo, av.ds_avaliacao AS descricao,
               av.dt_avaliacao AS data_avaliacao, av.id_disciplina AS disciplina_id,
               d.nm_disciplina AS disciplina, c.nm_curso AS curso,
               COUNT(DISTINCT CASE WHEN m.st_matricula = 'A' THEN ad.id_matricula END) AS total_alunos,
               COUNT(DISTINCT n.id_matricula) AS notas_lancadas,
               CASE
                   WHEN av.dt_avaliacao > CURDATE() THEN 'FUTURA'
                   WHEN COUNT(DISTINCT n.id_matricula) = COUNT(DISTINCT CASE WHEN m.st_matricula = 'A' THEN ad.id_matricula END) THEN 'CONCLUIDA'
                   ELSE 'AGUARDANDO_NOTA'
               END AS situacao
        FROM TB_SGE_AVALIACAO av
        JOIN TB_SGE_DISCIPLINA d ON d.id_disciplina = av.id_disciplina
        JOIN TB_SGE_CURSO c ON c.id_curso = d.id_curso
        JOIN A_PROFESSOR_DISCIPLINA pd ON pd.id_disciplina = d.id_disciplina AND pd.id_professor = av.id_professor
        LEFT JOIN A_ALUNO_DISCIPLINA ad ON ad.id_disciplina = d.id_disciplina
        LEFT JOIN TB_SGE_MATRICULA m ON m.id_matricula = ad.id_matricula AND m.st_matricula = 'A'
        LEFT JOIN TB_SGE_NOTA n ON n.id_avaliacao = av.id_avaliacao AND n.id_matricula = m.id_matricula
        WHERE av.id_professor = ?
        GROUP BY av.id_avaliacao, av.nm_avaliacao, av.ds_avaliacao, av.dt_avaliacao,
                 av.id_disciplina, d.nm_disciplina, c.nm_curso
        ORDER BY av.dt_avaliacao DESC, av.id_avaliacao DESC
    `, [professorId]);
    return rows;
}
/** Cria uma avaliação apenas em disciplina vinculada ao professor. */
async function criar(d) {
    const [vinculo] = await db.execute(
        'SELECT 1 FROM A_PROFESSOR_DISCIPLINA WHERE id_professor = ? AND id_disciplina = ?',
        [d.professor_id, d.disciplina_id]
    );
    if (!vinculo.length) throw new AppError('Você não está vinculado a esta disciplina.');
    const titulo = String(d.titulo || '').trim();
    if (!titulo || titulo.length > 50 || !d.data_avaliacao || String(d.descricao || '').length > 150) throw new AppError('Informe um título de até 50 caracteres, uma data e uma descrição de até 150 caracteres.');
    const [resultado] = await db.execute(`
        INSERT INTO TB_SGE_AVALIACAO (id_professor, id_disciplina, nm_avaliacao, ds_avaliacao, dt_avaliacao)
        VALUES (?, ?, ?, ?, ?)
    `, [d.professor_id, Number(d.disciplina_id), titulo, d.descricao || null, d.data_avaliacao]);
    return resultado.insertId;
}
/** Impede excluir avaliações que já possuam notas lançadas. */
async function excluir(id, professorId) {
    const [notas] = await db.execute(
        'SELECT id_nota FROM TB_SGE_NOTA WHERE id_avaliacao = ? LIMIT 1',
        [id]
    );
    if (notas.length) throw new AppError('Não é possível excluir uma avaliação que já possui notas.');
    const [resultado] = await db.execute(
        'DELETE FROM TB_SGE_AVALIACAO WHERE id_avaliacao = ? AND id_professor = ?',
        [id, professorId]
    );
    if (!resultado.affectedRows) throw new AppError('Avaliação não encontrada ou sem permissão.');
}
/** Lista alunos vinculados à disciplina e as notas já registradas. */
async function listarNotas(avaliacaoId, professorId) {
    const [avaliacoes] = await db.execute(`
        SELECT id_avaliacao, id_disciplina FROM TB_SGE_AVALIACAO
        WHERE id_avaliacao = ? AND id_professor = ?
    `, [avaliacaoId, professorId]);
    if (!avaliacoes.length) throw new AppError('Avaliação não encontrada ou sem permissão.');
    const [rows] = await db.execute(`
        SELECT m.id_matricula AS matricula_id, u.nm_usuario AS nome,
               a.nr_matricula AS matricula, n.vl_nota AS valor
        FROM A_ALUNO_DISCIPLINA ad
        JOIN TB_SGE_MATRICULA m ON m.id_matricula = ad.id_matricula AND m.st_matricula = 'A'
        JOIN TB_SGE_ALUNO a ON a.id_aluno = m.id_aluno
        JOIN TB_SGE_USUARIO u ON u.id_usuario = m.id_aluno
        LEFT JOIN TB_SGE_NOTA n ON n.id_matricula = m.id_matricula AND n.id_avaliacao = ?
        WHERE ad.id_disciplina = ?
        ORDER BY u.nm_usuario
    `, [avaliacaoId, avaliacoes[0].id_disciplina]);
    return rows;
}
/** Salva notas em uma transação, validando valores e matrículas da disciplina. */
async function salvarNotas(avaliacaoId, notas, professorId) {
    if (!Array.isArray(notas)) throw new AppError('A lista de notas é inválida.');
    const [avaliacoes] = await db.execute(
        'SELECT id_disciplina FROM TB_SGE_AVALIACAO WHERE id_avaliacao = ? AND id_professor = ?',
        [avaliacaoId, professorId]
    );
    if (!avaliacoes.length) throw new AppError('Avaliação não encontrada ou sem permissão.');
    const conexao = await db.getConnection();
    try {
        await conexao.beginTransaction();
        for (const item of notas) {
            const matriculaId = Number(item.matricula_id);
            const nota = Number(item.valor ?? item.nota);
            if (!Number.isInteger(matriculaId) || !Number.isFinite(nota) || nota < 0 || nota > 10) {
                throw new AppError('Cada nota deve ser um número entre 0 e 10.');
            }
            const [vinculo] = await conexao.execute(`
                SELECT 1 FROM A_ALUNO_DISCIPLINA ad
                JOIN TB_SGE_MATRICULA m ON m.id_matricula = ad.id_matricula
                WHERE ad.id_matricula = ? AND ad.id_disciplina = ? AND m.st_matricula = 'A'
            `, [matriculaId, avaliacoes[0].id_disciplina]);
            if (!vinculo.length) throw new AppError('Aluno não está ativo ou vinculado à disciplina.');
            await conexao.execute(`
                INSERT INTO TB_SGE_NOTA (id_avaliacao, id_matricula, vl_nota)
                VALUES (?, ?, ?)
                ON DUPLICATE KEY UPDATE vl_nota = VALUES(vl_nota), dt_registro = NOW()
            `, [avaliacaoId, matriculaId, nota]);
        }
        await conexao.commit();
    } catch (erro) {
        await conexao.rollback();
        throw erro;
    } finally {
        conexao.release();
    }
}
module.exports = { listar, criar, excluir, listarNotas, salvarNotas };
