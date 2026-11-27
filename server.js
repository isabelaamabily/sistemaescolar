const express = require('express');
const path = require('path');
require('dotenv').config();

const app = express();

// Importa as rotas
const alunosRoutes = require('./src/routes/alunos');

// Permite receber dados em JSON
app.use(express.json());

// Disponibiliza os arquivos da interface
app.use(express.static(path.join(__dirname, 'public')));

// Rota inicial
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Rotas da API
app.use('/api/alunos', alunosRoutes);

// Inicia o servidor
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Sistema Escolar rodando em http://localhost:${PORT}`);
});