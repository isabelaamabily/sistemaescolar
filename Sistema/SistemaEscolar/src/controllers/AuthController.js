const jwt = require('jsonwebtoken');
const UsuarioDAO = require('../dao/UsuarioDAO');
const db = require('../config/database');

async function identificar(req, res) {
    const cpf = String(req.body.cpf || '').replace(/\D/g, '');
    if (cpf.length !== 11) {
        return res.status(400).json({
            erro: 'Informe um CPF com 11 números.'
        });
    }
    const usuario = await UsuarioDAO.buscarPorCpf(cpf);
    if (!usuario) {
        return res.status(404).json({
            erro: 'Cadastro não encontrado. Peça à secretaria para realizar seu cadastro.'
        });
    }
    res.json({
        nome: usuario.nome,
        perfil: usuario.perfil
    });
}
async function login(req, res) {
    const cpf = String(req.body.cpf || '').replace(/\D/g, '');
    const perfil = String(req.body.perfil || '').toUpperCase();
    if (cpf.length !== 11) {
        return res.status(400).json({
            erro: 'Informe um CPF com 11 números.'
        });
    }
    const usuario = await UsuarioDAO.buscarPorCpf(cpf);
    if (!usuario) {
        return res.status(401).json({
            erro: 'CPF não encontrado ou cadastro inativo.'
        });
    }
    if (usuario.perfil !== perfil) {
        return res.status(403).json({
            erro: 'O perfil selecionado não corresponde ao seu cadastro.'
        });
    }
    // O nome de exibição é sempre o nome oficial cadastrado no banco.
    // Não confiamos em apelidos enviados pelo navegador.
    const token = jwt.sign(
        {
            id: usuario.id,
            perfil: usuario.perfil,
            nome: usuario.nome
        },
        process.env.JWT_SECRET,
        { expiresIn: '8h' }
    );
    res.json({
        token,
        usuario: {
            id: usuario.id,
            nome: usuario.nome,
            perfil: usuario.perfil,
            nomeExibicao: usuario.nome
        }
    });
}
async function criarSecretariaInicial(req, res) {
    const [resultado] = await db.execute(
        'SELECT COUNT(*) AS total FROM TB_SGE_USUARIO'
    );
    if (resultado[0].total > 0) {
        return res.status(403).json({
            erro: 'A configuração inicial já foi realizada.'
        });
    }
    const dados = req.body;
    if (!dados.nome || !dados.cpf || !dados.email || !dados.nascimento) {
        return res.status(400).json({
            erro: 'Preencha nome, CPF, e-mail e nascimento.'
        });
    }
    const cpf = String(dados.cpf).replace(/\D/g, '');
    if (cpf.length !== 11) {
        return res.status(400).json({
            erro: 'O CPF deve conter 11 números.'
        });
    }
    const id = await UsuarioDAO.criar({
        ...dados,
        cpf,
        perfil: 'SECRETARIA'
    });
    res.status(201).json({
        mensagem: 'Secretaria inicial criada.',
        id
    });
}
module.exports = {
    identificar,
    login,
    criarSecretariaInicial
};
