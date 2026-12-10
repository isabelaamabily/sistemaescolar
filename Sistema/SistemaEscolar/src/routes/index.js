const express = require('express');
const router = express.Router();
const Auth = require('../controllers/AuthController');
const Cadastro = require('../controllers/CadastroController');
const Professor = require('../controllers/ProfessorController');
const Aluno = require('../controllers/AlunoController');
const { autenticar, permitir } = require('../middleware/auth');

// Express 4 não encaminha automaticamente rejeições de funções async.
const asyncHandler = funcao => (req, res, next) => Promise.resolve(funcao(req, res, next)).catch(next);

// Autenticação e configuração inicial.
router.post('/auth/identificar', asyncHandler(Auth.identificar));
router.post('/auth/login', asyncHandler(Auth.login));
router.post('/setup/secretaria', asyncHandler(Auth.criarSecretariaInicial));

// Cadastro de alunos.
router.get('/alunos', autenticar, permitir('SECRETARIA'), asyncHandler(Cadastro.alunos));

router.post('/alunos', 
    autenticar, 
    permitir('SECRETARIA'), 
    asyncHandler(Cadastro.alunos));

router.put('/alunos/:id', 
    autenticar, 
    permitir('SECRETARIA'), 
    asyncHandler(Cadastro.alunos));

router.delete('/alunos/:id', autenticar, permitir('SECRETARIA'), asyncHandler(Cadastro.alunos));
// Cadastro de professores.
router.get('/professores', autenticar, permitir('SECRETARIA'), asyncHandler(Cadastro.professores));
router.post('/professores', autenticar, permitir('SECRETARIA'), asyncHandler(Cadastro.professores));
router.put('/professores/:id', autenticar, permitir('SECRETARIA'), asyncHandler(Cadastro.professores));
router.delete('/professores/:id', autenticar, permitir('SECRETARIA'), asyncHandler(Cadastro.professores));
// CRUD de cursos e disciplinas.
for (const tipo of ['cursos', 'disciplinas']) {
    const executar = asyncHandler((req, res) => Cadastro.academico({
        method: req.method,
        body: req.body,
        params: { ...req.params, tipo }
    }, res));
    router.get(`/${tipo}`, autenticar, permitir('SECRETARIA'), executar);
    router.post(`/${tipo}`, autenticar, permitir('SECRETARIA'), executar);
    router.put(`/${tipo}/:id`, autenticar, permitir('SECRETARIA'), executar);
    router.delete(`/${tipo}/:id`, autenticar, permitir('SECRETARIA'), executar);
}
// Matrículas e vínculos acadêmicos.
router.post('/matriculas', autenticar, permitir('SECRETARIA'), asyncHandler(Cadastro.matricular));
router.post('/vincular-aluno-disciplina', autenticar, permitir('SECRETARIA'), asyncHandler(Cadastro.vincular));
router.post('/vincular-professor-disciplina', autenticar, permitir('SECRETARIA'), asyncHandler(Cadastro.vincularProfessor));
router.get('/cursos/:id/alunos', autenticar, permitir('SECRETARIA'), asyncHandler(Cadastro.alunosCurso));
router.get('/disciplinas-lista', autenticar, permitir('SECRETARIA'), asyncHandler(Cadastro.listaDisciplinas));
// Área do professor: disciplinas e alunos.
router.get('/professor/disciplinas', autenticar, permitir('PROFESSOR'), asyncHandler(Professor.disciplinas));
router.get('/professor/disciplinas/:id/alunos', autenticar, permitir('PROFESSOR'), asyncHandler(Professor.alunos));
// Avaliações e notas.
router.get('/professor/avaliacoes', autenticar, permitir('PROFESSOR'), asyncHandler(Professor.avaliacoes));
router.post('/professor/avaliacoes', autenticar, permitir('PROFESSOR'), asyncHandler(Professor.avaliacoes));
router.delete('/professor/avaliacoes/:id', autenticar, permitir('PROFESSOR'), asyncHandler(Professor.avaliacoes));
router.get('/professor/avaliacoes/:id/notas', autenticar, permitir('PROFESSOR'), asyncHandler(Professor.notas));
router.post('/professor/avaliacoes/:id/notas', autenticar, permitir('PROFESSOR'), asyncHandler(Professor.notas));
// Aulas e frequência.
router.post('/professor/aulas', autenticar, permitir('PROFESSOR'), asyncHandler(Professor.aula));
router.get('/professor/aulas', autenticar, permitir('PROFESSOR'), asyncHandler(Professor.listarAulas));
router.get('/professor/aulas/:id/frequencia', autenticar, permitir('PROFESSOR'), asyncHandler(Professor.consultarFrequencia));
router.post('/professor/aulas/:id/frequencia', autenticar, permitir('PROFESSOR'), asyncHandler(Professor.frequencia));
// Planejamento, consultas e desempenho.
router.get('/professor/planejamentos', autenticar, permitir('PROFESSOR'), asyncHandler(Professor.planejamento));
router.post('/professor/planejamentos', autenticar, permitir('PROFESSOR'), asyncHandler(Professor.planejamento));
router.get('/professor/grafico', autenticar, permitir('PROFESSOR'), asyncHandler(Professor.grafico));
router.get('/professor/consulta/opcoes', autenticar, permitir('PROFESSOR'), asyncHandler(Professor.consultaOpcoes));
router.get('/professor/consulta/alunos', autenticar, permitir('PROFESSOR'), asyncHandler(Professor.consultaAlunos));
router.get('/professor/consulta/alunos/:matriculaId', autenticar, permitir('PROFESSOR'), asyncHandler(Professor.consultaAluno));
// Área do aluno: o identificador vem exclusivamente do token autenticado.
router.get('/aluno/painel', autenticar, permitir('ALUNO'), asyncHandler(Aluno.painel));
module.exports = router;
