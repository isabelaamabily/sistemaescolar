// Prepara o ambiente do sistema e importa oque for necessário para o servidor funcionar
require('dotenv').config();         // carrega as informações do env
const express = require('express'); // importa o express
const cors = require('cors');
const path = require('path');
const db = require('./config/database');
const routes = require('./routes');

// ------------
// Configura o servidor e tratamento de erros
const AppError = require('./utils/AppError');
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('Defina JWT_SECRET no .env com pelo menos 32 caracteres.');
}


// Configura como vai receber os dados
const app = express();
app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, '../public')));

app.use('/api', routes);    // conecta o conjunto de rotas da API


// cria uma rota chamada Health Check para verificar se o 
// servidor está funcionando e se ele consegue se comunicar com o MySQL
app.get('/api/health', async (req, res, next) => {
    try {
        await db.query('SELECT 1');     // verifica se o banco ta respondendo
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
    if (res.headersSent) 
        return next(erro);      // verifica se o servidor ja começou a enviar uma resposta
                                // o próximo recebe erro, pra não ter outra resposta para a mesma requisição

    if (erro.code === 'ER_DUP_ENTRY')         // se tentar enviar algo em duplicidade para o banco,
                                              // ele retorna ER_DUP_ENTRY, então o servidor retorna 409 (conflito)
        return res.status(409).json({ 
    erro: 'CPF, e-mail ou matrícula já cadastrado.' });

    if (erro.code === 'ER_barra a exclusão ou alteraão de registros que possuem vínculos no bancNO_REFERENCED_ROW_2' ||   // o
        erro.code === 'ER_ROW_IS_REFERENCED_2') {
        return res.status(409).json({ 
            erro: 'Não é possível excluir ou alterar: existem registros relacionados.' });
    }
    if (erro instanceof AppError) 
        return res.status(erro.status).json({ erro: erro.message });

    // erros inesperados
    res.status(500).json({ 
        erro: 'Ocorreu um erro interno. Tente novamente.' });
});


const porta = Number(process.env.PORT || 3000);     //se não tiver porta no env, usa 3000

// Inicialização do servidor e exibição da porta no console.
const servidor = app.listen(porta, () => 
    console.log(`Escola Saber disponível em http://localhost:${porta}`));


// Encerra o pool de conexões corretamente ao finalizar o processo.
async function encerrar() {
    servidor.close(async () => {    // para de aceitar novas conexões
        await db.end();             // encerra o pool de conexões com o banco
        process.exit(0);
    });
}

process.on('SIGINT', encerrar);     // sinal de interrupção
process.on('SIGTERM', encerrar);    // sinal de solicitação de término
