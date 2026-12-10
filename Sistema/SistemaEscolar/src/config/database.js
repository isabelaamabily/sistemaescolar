
const mysql = require('mysql2/promise');
const path = require('path');

// Busca o .env na pasta principal do projeto.
require('dotenv').config({
    path: path.resolve(__dirname, '../../../../.env')
});

// Verifica se as configurações obrigatórias existem.
const obrigatorias = ['DB_HOST', 'DB_USER', 'DB_NAME'];
const ausentes = obrigatorias.filter(chave => !process.env[chave]);

if (ausentes.length) {
    throw new Error(`Variáveis de ambiente ausentes: ${ausentes.join(', ')}`);
}

// Conexão com o MySQL
const db = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3000),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    decimalNumbers: true,
    dateStrings: true
});

module.exports = db;    // exporta a conexão com o banco para ser usada em outros arquivos do sistema
