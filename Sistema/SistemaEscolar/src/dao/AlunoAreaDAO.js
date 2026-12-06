const AppError = require('../utils/AppError');
const db = require('../config/database');
/** Reúne dados pessoais, boletim, frequência e próximas avaliações do aluno autenticado. */
async function painel(alunoId) {
    const [dados] = await db.execute(`
        SELECT u.id_usuario AS id, u.nm_usuario AS nome, u.nr_cpf AS cpf,
               u.ds_email AS email, a.nr_matricula AS matricula,
               CASE a.st_aluno WHEN 'A' THEN 'ATIVO' WHEN 'I' THEN 'INATIVO' WHEN 'F' THEN 'FORMADO' END AS status
        FROM TB_SGE_USUARIO u
        JOIN TB_SGE_ALUNO a ON a.id_aluno = u.id_usuario
        WHERE u.id_usuario = ? AND a.st_aluno = 'A'
    `, [alunoId]);
    if (!dados.length) throw new AppError('Cadastro de aluno não encontrado ou inativo.');
    const [boletim] = await db.execute(`
        SELECT d.id_disciplina AS id, d.nm_disciplina AS disciplina,
               ROUND(AVG(n.vl_nota), 2) AS media, COUNT(DISTINCT n.id_nota) AS avaliacoes
        FROM TB_SGE_MATRICULA m
        JOIN A_ALUNO_DISCIPLINA ad ON ad.id_matricula = m.id_matricula
        JOIN TB_SGE_DISCIPLINA d ON d.id_disciplina = ad.id_disciplina
        LEFT JOIN TB_SGE_AVALIACAO av ON av.id_disciplina = d.id_disciplina
        LEFT JOIN TB_SGE_NOTA n ON n.id_avaliacao = av.id_avaliacao AND n.id_matricula = m.id_matricula
        WHERE m.id_aluno = ? AND m.st_matricula = 'A'
        GROUP BY d.id_disciplina, d.nm_disciplina
        ORDER BY d.nm_disciplina
    `, [alunoId]);
    const [frequencia] = await db.execute(`
        SELECT COUNT(DISTINCT au.id_aula) AS total,
               COUNT(DISTINCT CASE WHEN fr.st_frequencia = 'PR' THEN au.id_aula END) AS presentes,
               COUNT(DISTINCT CASE WHEN fr.st_frequencia = 'AU' THEN au.id_aula END) AS ausentes,
               COUNT(DISTINCT CASE WHEN fr.st_frequencia = 'JU' THEN au.id_aula END) AS justificadas
        FROM TB_SGE_MATRICULA m
        JOIN A_ALUNO_DISCIPLINA ad ON ad.id_matricula = m.id_matricula
        JOIN TB_SGE_AULA au ON au.id_disciplina = ad.id_disciplina
        LEFT JOIN TB_SGE_FREQUENCIA fr ON fr.id_aula = au.id_aula AND fr.id_matricula = m.id_matricula
        WHERE m.id_aluno = ? AND m.st_matricula = 'A'
    `, [alunoId]);
    const [avaliacoes] = await db.execute(`
        SELECT DISTINCT av.id_avaliacao AS id, av.nm_avaliacao AS titulo,
               DATE_FORMAT(av.dt_avaliacao, '%Y-%m-%d') AS data_avaliacao,
               d.nm_disciplina AS disciplina
        FROM TB_SGE_MATRICULA m
        JOIN A_ALUNO_DISCIPLINA ad ON ad.id_matricula = m.id_matricula
        JOIN TB_SGE_DISCIPLINA d ON d.id_disciplina = ad.id_disciplina
        JOIN TB_SGE_AVALIACAO av ON av.id_disciplina = d.id_disciplina
        WHERE m.id_aluno = ? AND m.st_matricula = 'A' AND av.dt_avaliacao >= CURDATE()
        ORDER BY data_avaliacao ASC, id ASC
    `, [alunoId]);
    return { dados: dados[0], boletim, frequencia: frequencia[0], avaliacoes };
}
module.exports = { painel };
