
const express = require('express');
const path = require('path');
require('dotenv').config();

// Conexão com o banco de dados
require('./Sistema/SistemaEscolar/src/db');

// Importação das rotas
const alunosRoutes = require('./Sistema/SistemaEscolar/src/routes/alunos');
const professoresRoutes = require('./Sistema/SistemaEscolar/src/routes/professores');
const disciplinasRoutes = require('./Sistema/SistemaEscolar/src/routes/disciplinas');
const avaliacoesRoutes = require('./Sistema/SistemaEscolar/src/routes/avaliacoes');
const notasRoutes = require('./Sistema/SistemaEscolar/src/routes/notas');

// Criação do servidor
const app = express();

// Configurações
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Arquivos públicos
app.use(express.static(path.join(__dirname, 'public')));

// Página inicial
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Rotas da API
app.use('/api/alunos', alunosRoutes);
app.use('/api/professores', professoresRoutes);
app.use('/api/disciplinas', disciplinasRoutes);
app.use('/api/avaliacoes', avaliacoesRoutes);
app.use('/api/notas', notasRoutes);

// Tratamento de rotas não encontradas
app.use((req, res) => {
    res.status(404).json({
        erro: 'Rota não encontrada.'
    });
});

// Inicialização do servidor
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Sistema Escolar rodando na porta ${PORT}`);
});
