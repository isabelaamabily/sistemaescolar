const AlunoDAO = require('../dao/AlunoDAO');
const ProfessorDAO = require('../dao/ProfessorDAO');
const AcademicoDAO = require('../dao/AcademicoDAO');
const cpfOk = cpf => String(cpf || '').replace(/\D/g, '').length === 11;
async function alunos(req, res) {
    if (req.method === 'GET') {
        return res.json(await AlunoDAO.listar());
    }
    if (req.method === 'POST') {
        const d = req.body;
        if (!d.nome || !cpfOk(d.cpf) || !d.email || !d.nascimento) {
            return res.status(400).json({
                erro: 'Confira nome, CPF (11 dígitos), e-mail e nascimento.'
            });
        }
        const resultado = await AlunoDAO.criar(d);
        return res.status(201).json(resultado);
    }
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ erro: 'Identificador de aluno inválido.' });
    if (req.method === 'PUT') {
        const d = req.body;
        if (!d.nome || !cpfOk(d.cpf) || !d.email || !d.nascimento || !['ATIVO', 'INATIVO', 'FORMADO'].includes(d.status)) {
            return res.status(400).json({ erro: 'Confira os dados do aluno e a situação selecionada.' });
        }
        await AlunoDAO.atualizar(id, d);
        return res.json({ mensagem: 'Aluno atualizado.' });
    }
    if (req.method === 'DELETE') {
        await AlunoDAO.excluir(id);
        return res.json({ mensagem: 'Aluno excluído.' });
    }
}
async function professores(req, res) {
    if (req.method === 'GET') {
        return res.json(await ProfessorDAO.listar());
    }
    if (req.method === 'POST') {
        const d = req.body;
        if (!d.nome || !cpfOk(d.cpf) || !d.email || !d.nascimento || !d.titulacao) {
            return res.status(400).json({
                erro: 'Preencha todos os campos corretamente.'
            });
        }
        const id = await ProfessorDAO.criar(d);
        return res.status(201).json({ id });
    }
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ erro: 'Identificador de professor inválido.' });
    if (req.method === 'PUT') {
        const d = req.body;
        if (!d.nome || !cpfOk(d.cpf) || !d.email || !d.nascimento || !d.titulacao) {
            return res.status(400).json({ erro: 'Confira todos os dados do professor.' });
        }
        await ProfessorDAO.atualizar(id, d);
        return res.json({ mensagem: 'Professor atualizado.' });
    }
    if (req.method === 'DELETE') {
        await ProfessorDAO.excluir(id);
        return res.json({ mensagem: 'Professor excluído.' });
    }
}
async function academico(req, res) {
    const tipo = req.params.tipo;
    if (req.method === 'GET') {
        return res.json(await AcademicoDAO.listar(tipo));
    }
    if (req.method === 'POST') {
        const id = await AcademicoDAO.criar(tipo, req.body);
        return res.status(201).json({ id });
    }
    if (req.method === 'PUT') {
        await AcademicoDAO.atualizar(tipo, Number(req.params.id), req.body);
        return res.json({ mensagem: 'Registro atualizado.' });
    }
    if (req.method === 'DELETE') {
        await AcademicoDAO.excluir(tipo, Number(req.params.id));
        return res.json({ mensagem: 'Registro excluído.' });
    }
}
async function matricular(req, res) {
    const id = await AcademicoDAO.matricular(req.body);
    res.status(201).json({
        id,
        mensagem: 'Matrícula criada.'
    });
}
async function vincular(req, res) {
    await AcademicoDAO.vincularAluno(
        req.body.matricula_id,
        req.body.disciplina_id
    );
    res.json({
        mensagem: 'Aluno vinculado à disciplina.'
    });
}
async function vincularProfessor(req, res) {
    await AcademicoDAO.vincularProfessor(
        req.body.professor_id,
        req.body.disciplina_id
    );
    res.json({
        mensagem: 'Professor vinculado à disciplina.'
    });
}
async function alunosCurso(req, res) {
    res.json(
        await AcademicoDAO.alunosDoCurso(Number(req.params.id))
    );
}
async function listaDisciplinas(req, res) {
    res.json(await AcademicoDAO.cursosDisciplinas());
}
module.exports = {
    alunos,
    professores,
    academico,
    matricular,
    vincular,
    vincularProfessor,
    alunosCurso,
    listaDisciplinas
};
