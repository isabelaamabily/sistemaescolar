
const crypto = require('crypto');

const segredo = process.env.AUTH_SECRET;

if (!segredo) {
    throw new Error('Configure AUTH_SECRET no arquivo .env.');
}

// Cria um token de acesso
function gerarToken(usuario) {
    const dados = {
        id_usuario: usuario.id_usuario || null,
        nome: usuario.nome,
        perfil: usuario.perfil,
        admin: usuario.perfil === 'admin',
        exp: Date.now() + (8 * 60 * 60 * 1000)
    };

    const payload = Buffer
        .from(JSON.stringify(dados))
        .toString('base64url');

    const assinatura = crypto
        .createHmac('sha256', segredo)
        .update(payload)
        .digest('base64url');

    return `${payload}.${assinatura}`;
}

// Confere se o token é verdadeiro e ainda está válido
function autenticar(req, res, next) {
    const autorizacao = req.headers.authorization;

    if (!autorizacao || !autorizacao.startsWith('Bearer ')) {
        return res.status(401).json({
            erro: 'Faça login para acessar esta funcionalidade.'
        });
    }

    const token = autorizacao.split(' ')[1];
    const partes = token.split('.');

    if (partes.length !== 2) {
        return res.status(401).json({
            erro: 'Token inválido.'
        });
    }

    const [payload, assinatura] = partes;

    const assinaturaCorreta = crypto
        .createHmac('sha256', segredo)
        .update(payload)
        .digest('base64url');

    const assinaturaBuffer = Buffer.from(assinatura);
    const corretaBuffer = Buffer.from(assinaturaCorreta);

    if (
        assinaturaBuffer.length !== corretaBuffer.length ||
        !crypto.timingSafeEqual(assinaturaBuffer, corretaBuffer)
    ) {
        return res.status(401).json({
            erro: 'Token inválido.'
        });
    }

    try {
        const usuario = JSON.parse(
            Buffer.from(payload, 'base64url').toString('utf8')
        );

        if (!usuario.exp || usuario.exp < Date.now()) {
            return res.status(401).json({
                erro: 'Sua sessão expirou. Faça login novamente.'
            });
        }

        req.usuario = usuario;
        next();

    } catch (erro) {
        return res.status(401).json({
            erro: 'Não foi possível validar sua sessão.'
        });
    }
}

// Confere se o perfil tem permissão
function permitir(...perfis) {
    return (req, res, next) => {
        if (!req.usuario) {
            return res.status(401).json({
                erro: 'Usuário não autenticado.'
            });
        }

        if (!perfis.includes(req.usuario.perfil)) {
            return res.status(403).json({
                erro: 'Você não tem permissão para realizar esta ação.'
            });
        }

        next();
    };
}

// Atalho para verificar o administrador
function somenteAdmin(req, res, next) {
    if (!req.usuario || req.usuario.perfil !== 'admin') {
        return res.status(403).json({
            erro: 'Acesso permitido somente ao administrador.'
        });
    }

    next();
}

module.exports = {
    gerarToken,
    autenticar,
    permitir,
    somenteAdmin
};
