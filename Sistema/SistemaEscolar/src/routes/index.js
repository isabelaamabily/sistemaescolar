
const express = require('express');
const router = express.Router();

const alunosRoutes = require('./alunos');
const professoresRoutes = require('./professores');
const disciplinasRoutes = require('./disciplinas');
const avaliacoesRoutes = require('./avaliacoes');

router.use('/alunos', alunosRoutes);
router.use('/professores', professoresRoutes);
router.use('/disciplinas', disciplinasRoutes);
router.use('/avaliacoes', avaliacoesRoutes);

module.exports = router;
