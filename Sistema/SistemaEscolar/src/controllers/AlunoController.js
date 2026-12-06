const DAO = require('../dao/AlunoAreaDAO');
async function painel(req, res) {
    // o aluno só pode consultar o próprio registro
    // não aceita ID enviado pelo navegador
    const dados = await DAO.painel(req.usuario.id);
    res.json(dados);
}
module.exports = { painel };
