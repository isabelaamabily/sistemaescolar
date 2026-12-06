const AppError = require('../utils/AppError');
const db = require('../config/database');
/** Lista os professores cadastrados. */
async function listar() {
    const [rows] = await db.execute(`
        SELECT u.id_usuario AS id, u.nm_usuario AS nome, u.nr_cpf AS cpf,
               u.ds_email AS email, u.dt_nascimento AS nascimento,
               p.ds_titulacao AS titulacao
        FROM TB_SGE_PROFESSOR p
        JOIN TB_SGE_USUARIO u ON u.id_usuario = p.id_professor
        ORDER BY u.nm_usuario
    `);
    return rows;
}
/** Cria usuário e professor na mesma transação. */
async function criar(dados) {
    const conexao = await db.getConnection();
    try {
        await conexao.beginTransaction();
        const [usuario] = await conexao.execute(`
            INSERT INTO TB_SGE_USUARIO (id_endereco, nm_usuario, nr_cpf, ds_email, tp_perfil, dt_nascimento)
            VALUES (?, ?, ?, ?, 'P', ?)
        `, [dados.id_endereco || null, dados.nome, String(dados.cpf).replace(/\D/g, ''), dados.email || null, dados.nascimento]);
        await conexao.execute(
            'INSERT INTO TB_SGE_PROFESSOR (id_professor, ds_titulacao) VALUES (?, ?)',
            [usuario.insertId, dados.titulacao]
        );
        await conexao.commit();
        return usuario.insertId;
    } catch (erro) {
        await conexao.rollback();
        throw erro;
    } finally {
        conexao.release();
    }
}
/** Atualiza dados pessoais e titulação do professor. */
async function atualizar(id, dados) {
    const conexao = await db.getConnection();
    try {
        await conexao.beginTransaction();
        const [usuario] = await conexao.execute(`
            UPDATE TB_SGE_USUARIO SET nm_usuario = ?, nr_cpf = ?, ds_email = ?, dt_nascimento = ?
            WHERE id_usuario = ? AND tp_perfil = 'P'
        `, [dados.nome, String(dados.cpf).replace(/\D/g, ''), dados.email || null, dados.nascimento, id]);
        if (!usuario.affectedRows) throw new AppError('Professor não encontrado.');
        await conexao.execute('UPDATE TB_SGE_PROFESSOR SET ds_titulacao = ? WHERE id_professor = ?', [dados.titulacao, id]);
        await conexao.commit();
    } catch (erro) {
        await conexao.rollback();
        throw erro;
    } finally {
        conexao.release();
    }
}
/** Exclui somente professores sem registros acadêmicos relacionados. */
async function excluir(id) {
    const conexao = await db.getConnection();
    try {
        await conexao.beginTransaction();
        const [aulas] = await conexao.execute('SELECT id_aula FROM TB_SGE_AULA WHERE id_professor = ? LIMIT 1', [id]);
        const [avaliacoes] = await conexao.execute('SELECT id_avaliacao FROM TB_SGE_AVALIACAO WHERE id_professor = ? LIMIT 1', [id]);
        const [planejamentos] = await conexao.execute('SELECT id_planejamento FROM TB_SGE_PLANEJAMENTO WHERE id_professor = ? LIMIT 1', [id]);
        if (aulas.length || avaliacoes.length || planejamentos.length) throw new AppError('Professor possui aulas, avaliações ou planejamentos registrados e não pode ser excluído.');
        await conexao.execute('DELETE FROM A_PROFESSOR_DISCIPLINA WHERE id_professor = ?', [id]);
        await conexao.execute('DELETE FROM TB_SGE_PROFESSOR WHERE id_professor = ?', [id]);
        await conexao.execute("DELETE FROM TB_SGE_USUARIO WHERE id_usuario = ? AND tp_perfil = 'P'", [id]);
        await conexao.commit();
    } catch (erro) {
        await conexao.rollback();
        throw erro;
    } finally {
        conexao.release();
    }
}
module.exports = { listar, criar, atualizar, excluir };
