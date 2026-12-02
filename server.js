
const express = require('express');
const path = require('path');
require('dotenv').config();

const alunosRoutes = require('./Sistema/SistemaEscolar/src/routes/alunos');
const professoresRoutes = require('./Sistema/SistemaEscolar/src/routes/professores');
const disciplinasRoutes = require('./Sistema/SistemaEscolar/src/routes/disciplinas');
const avaliacoesRoutes = require('./Sistema/SistemaEscolar/src/routes/avaliacoes');
const notasRoutes = require('./Sistema/SistemaEscolar/src/routes/notas');
const secretariasRoutes = require('./Sistema/SistemaEscolar/src/routes/secretarias');
const cursosRoutes = require('./Sistema/SistemaEscolar/src/routes/cursos');
const loginRoutes = require('./Sistema/SistemaEscolar/src/routes/login');
const usuariosRoutes = require('./Sistema/SistemaEscolar/src/routes/usuarios');

const perfilRoutes = require('./Sistema/SistemaEscolar/src/routes/perfil');


const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'Sistema', 'SistemaEscolar', 'public')));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'Sistema', 'SistemaEscolar', 'public', 'index.html'));
});

app.use('/api/alunos', alunosRoutes);
app.use('/api/professores', professoresRoutes);
app.use('/api/disciplinas', disciplinasRoutes);
app.use('/api/avaliacoes', avaliacoesRoutes);
app.use('/api/notas', notasRoutes);
app.use('/api/secretarias', secretariasRoutes);
app.use('/api/cursos', cursosRoutes);
app.use('/api/login', loginRoutes);
app.use('/api/usuarios', usuariosRoutes);

app.use('/api/perfil', perfilRoutes);


app.use((req, res) => {
    res.status(404).json({ erro: 'Rota não encontrada.' });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Sistema Escolar rodando em http://localhost:${PORT}`);
});
