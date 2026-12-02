
const express = require('express');
const router = express.Router();

const alunosRoutes = require('./alunos');
const professoresRoutes = require('./professores');
const disciplinasRoutes = require('./disciplinas');
const avaliacoesRoutes = require('./avaliacoes');
const cursosRoutes = require('./cursos');
const notasRoutes = require('./notas');
const secretariasRoutes = require('./secretarias');
const usuariosRoutes = require('./usuarios');
const loginRoutes = require('./login');

router.use('/login', loginRoutes);
router.use('/alunos', alunosRoutes);
router.use('/professores', professoresRoutes);
router.use('/disciplinas', disciplinasRoutes);
router.use('/avaliacoes', avaliacoesRoutes);
router.use('/cursos', cursosRoutes);
router.use('/notas', notasRoutes);
router.use('/secretarias', secretariasRoutes);
router.use('/usuarios', usuariosRoutes);

module.exports = router;
