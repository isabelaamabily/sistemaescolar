require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./config/database');
const routes = require('./routes');
const AppError = require('./utils/AppError');
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('Defina JWT_SECRET no .env com pelo menos 32 caracteres.');
}
const app = express();
app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, '../public')));
app.use('/api', routes);
// Endpoint simples para verificar a disponibilidade do servidor e do banco.
app.get('/api/health', async (req, res, next) => {
    try {
        await db.query('SELECT 1');
        res.json({ status: 'ok', banco: 'conectado' });
    } catch (erro) {
        next(erro);
    }
});
// Rota inexistente da API retorna JSON, em vez de uma página HTML.
app.use('/api', (req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }));
// Tratamento centralizado de erros, sem expor mensagens internas do banco.
app.use((erro, req, res, next) => {
    console.error(erro);
    if (res.headersSent) return next(erro);
    if (erro.code === 'ER_DUP_ENTRY') return res.status(409).json({ erro: 'CPF, e-mail ou matrícula já cadastrado.' });
    if (erro.code === 'ER_NO_REFERENCED_ROW_2' || erro.code === 'ER_ROW_IS_REFERENCED_2') {
        return res.status(409).json({ erro: 'Não é possível excluir ou alterar: existem registros relacionados.' });
    }
    if (erro instanceof AppError) return res.status(erro.status).json({ erro: erro.message });
    res.status(500).json({ erro: 'Ocorreu um erro interno. Tente novamente.' });
});
const porta = Number(process.env.PORT || 3000);
const servidor = app.listen(porta, () => console.log(`Escola Saber disponível em http://localhost:${porta}`));
// Encerra o pool de conexões corretamente ao finalizar o processo.
async function encerrar() {
    servidor.close(async () => {
        await db.end();
        process.exit(0);
    });
}
process.on('SIGINT', encerrar);
process.on('SIGTERM', encerrar);
