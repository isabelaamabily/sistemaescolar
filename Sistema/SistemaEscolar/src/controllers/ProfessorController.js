const AvaliacaoDAO = require('../dao/AvaliacaoDAO');
const Area = require('../dao/ProfessorAreaDAO');
async function disciplinas(req, res) {
    res.json(await Area.minhasDisciplinas(req.usuario.id));
}
async function alunos(req, res) {
    res.json(await Area.alunosDisciplina(Number(req.params.id), req.usuario.id));
}
async function avaliacoes(req, res) {
    if (req.method === 'GET') return res.json(await AvaliacaoDAO.listar(req.usuario.id));
    if (req.method === 'POST') {
        const id = await AvaliacaoDAO.criar({ ...req.body, professor_id: req.usuario.id });
        return res.status(201).json({ id });
    }
    if (req.method === 'DELETE') {
        await AvaliacaoDAO.excluir(Number(req.params.id), req.usuario.id);
        return res.json({ mensagem: 'Avaliação excluída.' });
    }
}
async function notas(req, res) {
    const avaliacaoId = Number(req.params.id);
    if (req.method === 'GET') return res.json(await AvaliacaoDAO.listarNotas(avaliacaoId, req.usuario.id));
    await AvaliacaoDAO.salvarNotas(avaliacaoId, req.body.notas || [], req.usuario.id);
    res.json({ mensagem: 'Notas salvas com sucesso.' });
}
async function aula(req, res) {
    const id = await Area.registrarAula({ ...req.body, professor_id: req.usuario.id });
    res.status(201).json({ id });
}
async function listarAulas(req, res) {
    res.json(await Area.listarAulas(req.usuario.id));
}
async function consultarFrequencia(req, res) {
    res.json(await Area.listarFrequencia(Number(req.params.id), req.usuario.id));
}
async function frequencia(req, res) {
    await Area.frequencia(Number(req.params.id), req.body.registros || [], req.usuario.id);
    res.json({ mensagem: 'Frequência salva.' });
}
async function planejamento(req, res) {
    if (req.method === 'GET') return res.json(await Area.listarPlanejamentos(req.usuario.id));
    const id = await Area.planejar({ ...req.body, professor_id: req.usuario.id });
    res.status(201).json({ id });
}
async function grafico(req, res) {
    res.json(await Area.grafico(req.usuario.id));
}
async function consultaOpcoes(req, res) {
    res.json(await Area.opcoesConsulta(req.usuario.id));
}
async function consultaAlunos(req, res) {
    const cursoId = Number(req.query.curso_id);
    const disciplinaId = Number(req.query.disciplina_id);
    if (!cursoId || !disciplinaId) return res.status(400).json({ erro: 'Selecione o curso e a disciplina.' });
    res.json(await Area.consultarAlunos(cursoId, disciplinaId, req.usuario.id));
}
async function consultaAluno(req, res) {
    const disciplinaId = Number(req.query.disciplina_id);
    if (!disciplinaId) return res.status(400).json({ erro: 'Informe a disciplina.' });
    res.json(await Area.consultarAluno(Number(req.params.matriculaId), disciplinaId, req.usuario.id));
}
module.exports = { disciplinas, alunos, avaliacoes, notas, aula, listarAulas, consultarFrequencia, frequencia, planejamento, grafico, consultaOpcoes, consultaAlunos, consultaAluno };
