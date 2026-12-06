const jwt = require('jsonwebtoken');
/** Confere o token JWT enviado no cabeçalho Authorization. */
function autenticar(req, res, next) {
    const cabecalho = req.headers.authorization || '';
    const token = cabecalho.startsWith('Bearer ') ? cabecalho.slice(7) : '';
    if (!token) return res.status(401).json({ erro: 'Faça login para continuar.' });
    try {
        req.usuario = jwt.verify(token, process.env.JWT_SECRET);
        next();
    } catch (erro) {
        return res.status(401).json({ erro: 'Sessão inválida ou expirada. Faça login novamente.' });
    }
}
/** Restringe a rota aos perfis informados. */
function permitir(...perfis) {
    return (req, res, next) => {
        if (!req.usuario || !perfis.includes(req.usuario.perfil)) {
            return res.status(403).json({ erro: 'Você não tem permissão para acessar este recurso.' });
        }
        next();
    };
}
module.exports = { autenticar, permitir };
