const AppError = require('../utils/AppError');
const db = require('../config/database');

// Busca um usuário pelo CPF.
async function buscarPorCpf(cpf) {
  const cpfLimpo = String(cpf).replace(/\D/g, '');
  const [rows] = await db.execute(`
    SELECT
      id_usuario AS id,
      nm_usuario AS nome,
      nr_cpf AS cpf,
      ds_email AS email,
      dt_nascimento AS nascimento,
      CASE tp_perfil
        WHEN 'A' THEN 'ALUNO'
        WHEN 'P' THEN 'PROFESSOR'
        WHEN 'S' THEN 'SECRETARIA'
      END AS perfil
    FROM TB_SGE_USUARIO
    WHERE nr_cpf = ?
      AND (tp_perfil <> 'A' OR EXISTS (
        SELECT 1 FROM TB_SGE_ALUNO a
        WHERE a.id_aluno = TB_SGE_USUARIO.id_usuario AND a.st_aluno = 'A'
      ))
  `, [cpfLimpo]);
  return rows[0];
}
// Cria um novo usuário.
async function criar(dados, conexao = db) {
  const cpfLimpo = String(dados.cpf).replace(/\D/g, '');
  const perfis = {
    ALUNO: 'A',
    PROFESSOR: 'P',
    SECRETARIA: 'S'
  };
  const perfilBanco = perfis[dados.perfil];
  if (!perfilBanco) {
    throw new AppError('Perfil de usuário inválido.');
  }
  const [resultado] = await conexao.execute(`
    INSERT INTO TB_SGE_USUARIO
    (id_endereco, nm_usuario, nr_cpf, ds_email, tp_perfil, dt_nascimento, dt_criacao)
    VALUES (?, ?, ?, ?, ?, ?, NOW())
  `, [
    dados.id_endereco || null,
    dados.nome,
    cpfLimpo,
    dados.email,
    perfilBanco,
    dados.nascimento
  ]);
  return resultado.insertId;
}
module.exports = { buscarPorCpf, criar };
