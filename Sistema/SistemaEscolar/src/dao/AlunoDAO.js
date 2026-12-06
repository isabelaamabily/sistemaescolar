const AppError = require('../utils/AppError');
const db = require('../config/database');
function converterStatus(status) {
  const valores = {
    ATIVO: 'A',
    INATIVO: 'I',
    FORMADO: 'F',
    A: 'A',
    I: 'I',
    F: 'F'
  };
  return valores[status] || 'A';
}
async function listar() {
  const [rows] = await db.execute(
    `SELECT u.id_usuario AS id,
            u.nm_usuario AS nome,
            u.nr_cpf AS cpf,
            u.ds_email AS email,
            u.dt_nascimento AS nascimento,
            a.nr_matricula AS matricula,
            CASE a.st_aluno
              WHEN 'A' THEN 'ATIVO'
              WHEN 'I' THEN 'INATIVO'
              WHEN 'F' THEN 'FORMADO'
            END AS status
     FROM TB_SGE_ALUNO a
     JOIN TB_SGE_USUARIO u ON u.id_usuario = a.id_aluno
     ORDER BY u.nm_usuario`
  );
  return rows;
}
async function obter(id) {
  const [rows] = await db.execute(
    `SELECT u.id_usuario AS id,
            u.nm_usuario AS nome,
            u.nr_cpf AS cpf,
            u.ds_email AS email,
            u.dt_nascimento AS nascimento,
            a.nr_matricula AS matricula,
            CASE a.st_aluno
              WHEN 'A' THEN 'ATIVO'
              WHEN 'I' THEN 'INATIVO'
              WHEN 'F' THEN 'FORMADO'
            END AS status
     FROM TB_SGE_ALUNO a
     JOIN TB_SGE_USUARIO u ON u.id_usuario = a.id_aluno
     WHERE u.id_usuario = ?`,
    [id]
  );
  return rows[0];
}
async function criar(d) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    // Cadastra os dados do usuário.
    const [usuario] = await conn.execute(
      `INSERT INTO TB_SGE_USUARIO
       (nm_usuario, nr_cpf, ds_email, tp_perfil, dt_nascimento)
       VALUES (?, ?, ?, 'A', ?)`,
      [d.nome, String(d.cpf).replace(/\D/g, ''), d.email || null, d.nascimento]
    );
    // Recupera o ID gerado pelo banco.
    const id = usuario.insertId;
    // Gera a matrícula do aluno.
    const matricula = `MAT${String(id).padStart(6, '0')}`;
    // Cadastra o aluno.
    await conn.execute(
      `INSERT INTO TB_SGE_ALUNO
       (id_aluno, nr_matricula, st_aluno)
       VALUES (?, ?, 'A')`,
      [id, matricula]
    );
    await conn.commit();
    return { id, matricula };
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}
async function atualizar(id, d) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await conn.execute(
      `UPDATE TB_SGE_USUARIO
       SET nm_usuario = ?, nr_cpf = ?, ds_email = ?, dt_nascimento = ?
       WHERE id_usuario = ? AND tp_perfil = 'A'`,
      [d.nome, String(d.cpf).replace(/\D/g, ''), d.email || null, d.nascimento, id]
    );
    await conn.execute(
      `UPDATE TB_SGE_ALUNO
       SET st_aluno = ?
       WHERE id_aluno = ?`,
      [converterStatus(d.status), id]
    );
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}
async function excluir(id) {
  const conn = await db.getConnection();
  try {
    const [matriculas] = await conn.execute(
      `SELECT id_matricula
       FROM TB_SGE_MATRICULA
       WHERE id_aluno = ?
       LIMIT 1`,
      [id]
    );
    if (matriculas.length > 0) {
      throw new AppError(
        'Aluno possui matrícula ou histórico. Altere o status para INATIVO.'
      );
    }
    await conn.beginTransaction();
    await conn.execute(
      `DELETE FROM TB_SGE_ALUNO
       WHERE id_aluno = ?`,
      [id]
    );
    await conn.execute(
      `DELETE FROM TB_SGE_USUARIO
       WHERE id_usuario = ? AND tp_perfil = 'A'`,
      [id]
    );
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}
module.exports = { listar, obter, criar, atualizar, excluir };
