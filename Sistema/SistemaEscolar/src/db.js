const mysql = require('mysql2/promise');
require('dotenv').config();

const conexao = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'DB_SISTEMA_ESCOLAR',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Testa a conexão com o banco
conexao.getConnection()
    .then(connection => {
        console.log('Conectado ao banco de dados!');
        connection.release();
    })
    .catch(erro => {
        console.error('Erro ao conectar ao banco:', erro.message);
    });

module.exports = conexao;
