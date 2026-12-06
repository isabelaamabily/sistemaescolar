const AppError = require('../utils/AppError');
const db = require('../config/database');
// Mapeamento fixo: impede que nomes de tabela/coluna venham da requisição.
const entidades = {
    cursos: {
        tabela: 'TB_SGE_CURSO',
        id: 'id_curso',
        campos: { nome: 'nm_curso', descricao: 'ds_disciplina', carga_horaria: 'nr_carga_horaria', inicio: 'dt_inicio' }
    },
    disciplinas: {
        tabela: 'TB_SGE_DISCIPLINA',
        id: 'id_disciplina',
        campos: { curso_id: 'id_curso', nome: 'nm_disciplina', descricao: 'ds_disciplina', carga_horaria: 'nr_carga_horaria' }
    }
};
function entidade(tipo) {
    const item = entidades[tipo];
    if (!item) throw new AppError('Tipo de cadastro inválido.');
    return item;
}
/** Lista cursos ou disciplinas com aliases padronizados para o frontend. */
async function listar(tipo) {
    const item = entidade(tipo);
    const consulta = tipo === 'cursos'
        ? `SELECT id_curso AS id, nm_curso AS nome, ds_disciplina AS descricao, nr_carga_horaria AS carga_horaria, dt_inicio AS inicio, st_curso AS ativo FROM TB_SGE_CURSO ORDER BY id_curso DESC`
        : `SELECT d.id_disciplina AS id, d.id_curso AS curso_id, c.nm_curso AS curso, d.nm_disciplina AS nome, d.ds_disciplina AS descricao, d.nr_carga_horaria AS carga_horaria FROM TB_SGE_DISCIPLINA d JOIN TB_SGE_CURSO c ON c.id_curso = d.id_curso ORDER BY d.id_disciplina DESC`;
    const [rows] = await db.execute(consulta);
    return rows;
}
/** Insere um curso ou disciplina. */
async function criar(tipo, dados) {
    const item = entidade(tipo);
    const chaves = Object.keys(item.campos);
    const colunas = chaves.map(chave => item.campos[chave]);
    const valores = chaves.map(chave => dados[chave] === '' ? null : (dados[chave] ?? null));
    if (chaves.some((chave, indice) => chave !== 'descricao' && valores[indice] === null)) throw new AppError('Preencha todos os campos obrigatórios.');
    const [resultado] = await db.execute(
        `INSERT INTO ${item.tabela} (${colunas.join(', ')}) VALUES (${colunas.map(() => '?').join(', ')})`,
        valores
    );
    return resultado.insertId;
}
/** Atualiza um curso ou disciplina. */
async function atualizar(tipo, id, dados) {
    const item = entidade(tipo);
    const chaves = Object.keys(item.campos);
    const valores = chaves.map(chave => dados[chave] === '' ? null : (dados[chave] ?? null));
    if (chaves.some((chave, indice) => chave !== 'descricao' && valores[indice] === null)) throw new AppError('Preencha todos os campos obrigatórios.');
    const [resultado] = await db.execute(
        `UPDATE ${item.tabela} SET ${chaves.map(chave => `${item.campos[chave]} = ?`).join(', ')} WHERE ${item.id} = ?`,
        [...valores, id]
    );
    if (!resultado.affectedRows) throw new AppError('Registro não encontrado.');
}
/** Exclui um curso ou disciplina; o banco bloqueia exclusões com vínculos. */
async function excluir(tipo, id) {
    const item = entidade(tipo);
    const [resultado] = await db.execute(`DELETE FROM ${item.tabela} WHERE ${item.id} = ?`, [id]);
    if (!resultado.affectedRows) throw new AppError('Registro não encontrado.');
}
/** Lista disciplinas acompanhadas do nome do curso. */
async function cursosDisciplinas() {
    const [rows] = await db.execute(`
        SELECT d.id_disciplina AS id, d.id_curso AS curso_id, d.nm_disciplina AS nome,
               d.ds_disciplina AS descricao, d.nr_carga_horaria AS carga_horaria,
               c.nm_curso AS curso
        FROM TB_SGE_DISCIPLINA d
        JOIN TB_SGE_CURSO c ON c.id_curso = d.id_curso
        ORDER BY c.nm_curso, d.nm_disciplina
    `);
    return rows;
}
/** Cria vínculo entre professor e disciplina. */
async function vincularProfessor(professorId, disciplinaId) {
    const [resultado] = await db.execute(
        'INSERT IGNORE INTO A_PROFESSOR_DISCIPLINA (id_professor, id_disciplina) VALUES (?, ?)',
        [Number(professorId), Number(disciplinaId)]
    );
    return resultado.affectedRows > 0;
}
/** Cria vínculo entre matrícula e disciplina, validando o curso correspondente. */
async function vincularAluno(matriculaId, disciplinaId) {
    const [validacao] = await db.execute(`
        SELECT m.id_matricula FROM TB_SGE_MATRICULA m
        JOIN TB_SGE_DISCIPLINA d ON d.id_curso = m.id_curso
        WHERE m.id_matricula = ? AND d.id_disciplina = ? AND m.st_matricula = 'A'
    `, [Number(matriculaId), Number(disciplinaId)]);
    if (!validacao.length) throw new AppError('A matrícula não está ativa ou a disciplina não pertence ao curso.');
    await db.execute(
        'INSERT IGNORE INTO A_ALUNO_DISCIPLINA (id_matricula, id_disciplina) VALUES (?, ?)',
        [Number(matriculaId), Number(disciplinaId)]
    );
}
/** Matricula um aluno em um curso. */
async function matricular(dados) {
    const [aluno] = await db.execute("SELECT id_aluno FROM TB_SGE_ALUNO WHERE id_aluno = ? AND st_aluno = 'A'", [Number(dados.aluno_id)]);
    if (!aluno.length) throw new AppError('Aluno não encontrado ou inativo.');
    const [curso] = await db.execute('SELECT id_curso FROM TB_SGE_CURSO WHERE id_curso = ? AND st_curso = 1', [Number(dados.curso_id)]);
    if (!curso.length) throw new AppError('Curso não encontrado ou inativo.');
    const [existente] = await db.execute("SELECT id_matricula FROM TB_SGE_MATRICULA WHERE id_aluno = ? AND id_curso = ? AND st_matricula = 'A'", [Number(dados.aluno_id), Number(dados.curso_id)]);
    if (existente.length) throw new AppError('O aluno já possui matrícula ativa neste curso.');
    const [resultado] = await db.execute(
        "INSERT INTO TB_SGE_MATRICULA (id_aluno, id_curso, dt_matricula, st_matricula) VALUES (?, ?, CURDATE(), 'A')",
        [Number(dados.aluno_id), Number(dados.curso_id)]
    );
    return resultado.insertId;
}
/** Lista matrículas ativas de um curso. */
async function alunosDoCurso(cursoId) {
    const [rows] = await db.execute(`
        SELECT m.id_matricula AS matricula_id, u.id_usuario AS aluno_id,
               u.nm_usuario AS nome, a.nr_matricula AS matricula
        FROM TB_SGE_MATRICULA m
        JOIN TB_SGE_ALUNO a ON a.id_aluno = m.id_aluno
        JOIN TB_SGE_USUARIO u ON u.id_usuario = a.id_aluno
        WHERE m.id_curso = ? AND m.st_matricula = 'A'
        ORDER BY u.nm_usuario
    `, [Number(cursoId)]);
    return rows;
}
module.exports = { listar, criar, atualizar, excluir, cursosDisciplinas, vincularProfessor, vincularAluno, matricular, alunosDoCurso };
