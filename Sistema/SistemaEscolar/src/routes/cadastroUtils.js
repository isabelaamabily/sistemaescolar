
const crypto = require('crypto');

// Verifica campos obrigatórios
function obrigatorios(dados, campos) {
    return campos.filter(campo =>
        dados[campo] === undefined ||
        dados[campo] === null ||
        String(dados[campo]).trim() === ''
    );
}

// Valida e-mail
function validarEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || ''));
}

// Valida data
function validarData(data) {
    return /^\d{4}-\d{2}-\d{2}$/.test(String(data || '')) &&
        !Number.isNaN(Date.parse(`${data}T00:00:00`));
}

// Valida endereço
function validarEndereco(dados) {
    const cep = String(dados.cep || '').replace(/\D/g, '');
    const estado = String(dados.estado || '').trim();

    return cep.length === 8 &&
        estado.length === 2 &&
        String(dados.tipo_logradouro || '').trim().length > 0 &&
        String(dados.logradouro || '').trim().length > 0 &&
        String(dados.bairro || '').trim().length > 0 &&
        String(dados.numero || '').trim().length > 0 &&
        String(dados.cidade || '').trim().length > 0;
}

// Valida dados pessoais
function validarPessoa(dados) {
    const cpf = String(dados.cpf || '').replace(/\D/g, '');

    return String(dados.nome || '').trim().length > 0 &&
        String(dados.login || '').trim().length > 0 &&
        String(dados.senha || '').length >= 8 &&
        validarEmail(dados.email) &&
        cpf.length === 11 &&
        validarData(dados.nascimento) &&
        validarEndereco(dados);
}

// Gera hash seguro para senha
function hashSenha(senha) {
    const salt = crypto.randomBytes(16).toString('hex');

    const hash = crypto.scryptSync(
        String(senha),
        salt,
        64
    ).toString('hex');

    return `scrypt$${salt}$${hash}`;
}

// Cria endereço e usuário
async function criarEnderecoEUsuario(conexao, dados, perfil) {
    const [endereco] = await conexao.execute(`
        INSERT INTO TB_SGE_ENDERECO
            (nr_cep, tp_logradouro, nm_logradouro, nm_bairro,
             nr_residencia, nm_cidade, sg_estado)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
        String(dados.cep).replace(/\D/g, ''),
        String(dados.tipo_logradouro).trim().toUpperCase().slice(0, 2),
        String(dados.logradouro).trim(),
        String(dados.bairro).trim(),
        String(dados.numero).trim(),
        String(dados.cidade).trim(),
        String(dados.estado).trim().toUpperCase()
    ]);

    const [usuario] = await conexao.execute(`
        INSERT INTO TB_SGE_USUARIO
            (id_endereco, nm_usuario, ds_login, ds_senha, ds_email,
             tp_perfil, dt_nascimento, dt_criacao, nr_cpf)
        VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), ?)
    `, [
        endereco.insertId,
        String(dados.nome).trim(),
        String(dados.login).trim(),
        hashSenha(dados.senha),
        String(dados.email).trim().toLowerCase(),
        perfil,
        dados.nascimento,
        String(dados.cpf).replace(/\D/g, '')
    ]);

    return usuario.insertId;
}

// Exporta as funções utilizadas pelas outras rotas
module.exports = {
    obrigatorios,
    validarEmail,
    validarData,
    validarEndereco,
    validarPessoa,
    hashSenha,
    criarEnderecoEUsuario
};
