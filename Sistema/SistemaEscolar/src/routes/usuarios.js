
const express = require('express');
const db = require('../db');
const { autenticar, permitir } = require('../middleware/auth');
const { hashSenha, validarData, validarEmail } = require('./cadastroUtils');

const router = express.Router();

router.use(autenticar, permitir('admin', 'secretaria'));

const SQL_USUARIOS = `
    SELECT
        u.id_usuario,
        u.nm_usuario,
        u.ds_login,
        u.ds_email,
        u.tp_perfil,
        u.dt_nascimento,
        u.nr_cpf,
        u.id_endereco,
        e.nr_cep,
        e.tp_logradouro,
        e.nm_logradouro,
        e.nm_bairro,
        e.nr_residencia,
        e.nm_cidade,
        e.sg_estado,
        a.st_aluno,
        a.id_secretaria AS secretaria_aluno,
        p.ds_titulacao,
        p.nr_carga_horaria,
        p.vl_salario,
        p.dt_contratacao AS contratacao_professor,
        p.id_secretaria AS secretaria_professor,
        s.ds_cargo,
        s.dt_contratacao AS contratacao_secretaria,
        s.vl_salario AS salario_secretaria
    FROM TB_SGE_USUARIO u
    INNER JOIN TB_SGE_ENDERECO e
        ON e.id_endereco = u.id_endereco
    LEFT JOIN TB_SGE_ALUNO a
        ON a.id_aluno = u.id_usuario
    LEFT JOIN TB_SGE_PROFESSOR p
        ON p.id_professor = u.id_usuario
    LEFT JOIN TB_SGE_SECRETARIA s
        ON s.id_secretaria = u.id_usuario
`;

// Verifica se a secretaria pode acessar determinado usuário
async function podeGerenciar(conn, idUsuario, perfil) {
    if (perfil === 'admin') return true;

    const [rows] = await conn.execute(`
        SELECT id_usuario
        FROM TB_SGE_USUARIO
        WHERE id_usuario = ?
          AND (
              id_usuario IN (
                  SELECT id_aluno
                  FROM TB_SGE_ALUNO
                  WHERE id_secretaria = ?
              )
              OR id_usuario IN (
                  SELECT id_professor
                  FROM TB_SGE_PROFESSOR
                  WHERE id_secretaria = ?
              )
              OR id_usuario = ?
          )
    `, [
        idUsuario,
        perfil === 'secretaria' ? 0 : -1,
        perfil === 'secretaria' ? 0 : -1,
        idUsuario
    ]);

    if (perfil !== 'secretaria') return false;

    const [secretaria] = await conn.execute(`
        SELECT id_secretaria
        FROM TB_SGE_SECRETARIA
        WHERE id_secretaria = ?
    `, [idUsuario]);

    if (!secretaria.length) return false;

    const [vinculos] = await conn.execute(`
        SELECT id_usuario
        FROM TB_SGE_USUARIO
        WHERE id_usuario = ?
          AND (
              EXISTS (
                  SELECT 1 FROM TB_SGE_ALUNO
                  WHERE id_aluno = ?
                    AND id_secretaria = ?
              )
              OR EXISTS (
                  SELECT 1 FROM TB_SGE_PROFESSOR
                  WHERE id_professor = ?
                    AND id_secretaria = ?
              )
              OR id_usuario = ?
          )
    `, [
        idUsuario,
        idUsuario,
        idUsuario,
        idUsuario,
        idUsuario,
        idUsuario
    ]);

    return vinculos.length > 0;
}

// Listar usuários
router.get('/', async (req, res) => {
    try {
        let sql = `
            SELECT
                u.id_usuario,
                u.nm_usuario,
                u.ds_login,
                u.ds_email,
                u.tp_perfil,
                CASE u.tp_perfil
                    WHEN 'A' THEN 'Aluno'
                    WHEN 'P' THEN 'Professor'
                    WHEN 'S' THEN 'Secretaria'
                END AS perfil
            FROM TB_SGE_USUARIO u
        `;

        const params = [];

        if (req.usuario.perfil === 'secretaria') {
            sql += `
                WHERE EXISTS (
                    SELECT 1
                    FROM TB_SGE_ALUNO a
                    WHERE a.id_aluno = u.id_usuario
                      AND a.id_secretaria = ?
                )
                OR EXISTS (
                    SELECT 1
                    FROM TB_SGE_PROFESSOR p
                    WHERE p.id_professor = u.id_usuario
                      AND p.id_secretaria = ?
                )
                OR u.id_usuario = ?
            `;

            params.push(
                req.usuario.id_usuario,
                req.usuario.id_usuario,
                req.usuario.id_usuario
            );
        }

        sql += ' ORDER BY u.nm_usuario';

        const [rows] = await db.execute(sql, params);

        res.json(rows);

    } catch (e) {
        console.error('Listar usuários:', e);
        res.status(500).json({
            erro: 'Não foi possível listar os usuários.'
        });
    }
});

// Consultar usuário
router.get('/:id', async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            erro: 'Código inválido.'
        });
    }

    try {
        const permitido = await podeGerenciar(
            db,
            id,
            req.usuario.perfil
        );

        if (!permitido) {
            return res.status(403).json({
                erro: 'Você não tem permissão para consultar este usuário.'
            });
        }

        const [rows] = await db.execute(
            SQL_USUARIOS + ' WHERE u.id_usuario = ?',
            [id]
        );

        if (!rows.length) {
            return res.status(404).json({
                erro: 'Usuário não encontrado.'
            });
        }

        res.json(rows[0]);

    } catch (e) {
        console.error('Consultar usuário:', e);
        res.status(500).json({
            erro: 'Não foi possível consultar o usuário.'
        });
    }
});

// Editar usuário
router.put('/:id', async (req, res) => {
    const id = Number(req.params.id);
    const d = req.body || {};

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            erro: 'Código inválido.'
        });
    }

    const obrigatorios = [
        'nome', 'login', 'email', 'cpf', 'nascimento',
        'cep', 'tipo_logradouro', 'logradouro', 'bairro',
        'numero', 'cidade', 'estado'
    ];

    if (obrigatorios.some(k =>
        d[k] === undefined || String(d[k]).trim() === ''
    )) {
        return res.status(400).json({
            erro: 'Preencha todos os dados pessoais e de endereço.'
        });
    }

    if (
        !validarEmail(d.email) ||
        String(d.cpf).replace(/\D/g, '').length !== 11 ||
        !validarData(d.nascimento) ||
        String(d.cep).replace(/\D/g, '').length !== 8 ||
        String(d.estado).trim().length !== 2
    ) {
        return res.status(400).json({
            erro: 'Confira e-mail, CPF, nascimento, CEP e UF.'
        });
    }

    const conn = await db.getConnection();

    try {
        await conn.beginTransaction();

        const [usuarios] = await conn.execute(`
            SELECT id_usuario, id_endereco, tp_perfil
            FROM TB_SGE_USUARIO
            WHERE id_usuario = ?
        `, [id]);

        if (!usuarios.length) {
            await conn.rollback();
            return res.status(404).json({
                erro: 'Usuário não encontrado.'
            });
        }

        const u = usuarios[0];

        const permitido = await podeGerenciar(
            conn,
            id,
            req.usuario.perfil
        );

        if (!permitido) {
            await conn.rollback();
            return res.status(403).json({
                erro: 'Você não tem permissão para editar este usuário.'
            });
        }

        await conn.execute(`
            UPDATE TB_SGE_USUARIO
            SET nm_usuario = ?,
                ds_login = ?,
                ds_email = ?,
                dt_nascimento = ?,
                nr_cpf = ?
            WHERE id_usuario = ?
        `, [
            String(d.nome).trim(),
            String(d.login).trim(),
            String(d.email).trim().toLowerCase(),
            d.nascimento,
            String(d.cpf).replace(/\D/g, ''),
            id
        ]);

        await conn.execute(`
            UPDATE TB_SGE_ENDERECO
            SET nr_cep = ?,
                tp_logradouro = ?,
                nm_logradouro = ?,
                nm_bairro = ?,
                nr_residencia = ?,
                nm_cidade = ?,
                sg_estado = ?
            WHERE id_endereco = ?
        `, [
            String(d.cep).replace(/\D/g, ''),
            String(d.tipo_logradouro).trim().toUpperCase().slice(0, 2),
            String(d.logradouro).trim(),
            String(d.bairro).trim(),
            String(d.numero).trim(),
            String(d.cidade).trim(),
            String(d.estado).trim().toUpperCase(),
            u.id_endereco
        ]);

        if (u.tp_perfil === 'A') {
            if (!['A', 'I', 'F'].includes(d.situacao)) {
                throw new Error('Informe uma situação válida para o aluno.');
            }

            const secretariaId = Number(d.id_secretaria);

            if (!Number.isInteger(secretariaId) || secretariaId <= 0) {
                throw new Error('Selecione uma secretaria responsável válida.');
            }

            const [secretarias] = await conn.execute(
                'SELECT id_secretaria FROM TB_SGE_SECRETARIA WHERE id_secretaria = ?',
                [secretariaId]
            );

            if (!secretarias.length) {
                throw new Error('A secretaria selecionada não existe.');
            }

            await conn.execute(`
                UPDATE TB_SGE_ALUNO
                SET st_aluno = ?, id_secretaria = ?
                WHERE id_aluno = ?
            `, [d.situacao, secretariaId, id]);

        } else if (u.tp_perfil === 'P') {
            const carga = Number(d.carga_horaria);
            const salario = Number(d.salario);
            const secretariaId = Number(d.id_secretaria);

            if (
                !d.titulacao ||
                !Number.isInteger(carga) ||
                carga <= 0 ||
                !Number.isFinite(salario) ||
                salario < 0 ||
                !validarData(d.data_contratacao) ||
                !Number.isInteger(secretariaId) ||
                secretariaId <= 0
            ) {
                throw new Error('Confira os dados profissionais do professor.');
            }

            const [secretarias] = await conn.execute(
                'SELECT id_secretaria FROM TB_SGE_SECRETARIA WHERE id_secretaria = ?',
                [secretariaId]
            );

            if (!secretarias.length) {
                throw new Error('A secretaria selecionada não existe.');
            }

            if (
                req.usuario.perfil === 'secretaria' &&
                secretariaId !== Number(req.usuario.id_usuario)
            ) {
                throw new Error('Você não pode transferir o professor para outra secretaria.');
            }

            await conn.execute(`
                UPDATE TB_SGE_PROFESSOR
                SET id_secretaria = ?,
                    ds_titulacao = ?,
                    nr_carga_horaria = ?,
                    vl_salario = ?,
                    dt_contratacao = ?
                WHERE id_professor = ?
            `, [
                secretariaId,
                String(d.titulacao).trim(),
                carga,
                salario.toFixed(2),
                d.data_contratacao,
                id
            ]);

        } else if (u.tp_perfil === 'S') {
            if (
                !d.cargo ||
                !validarData(d.data_contratacao) ||
                !Number.isFinite(Number(d.salario)) ||
                Number(d.salario) < 0
            ) {
                throw new Error('Confira os dados profissionais da secretaria.');
            }

            await conn.execute(`
                UPDATE TB_SGE_SECRETARIA
                SET ds_cargo = ?,
                    dt_contratacao = ?,
                    vl_salario = ?
                WHERE id_secretaria = ?
            `, [
                String(d.cargo).trim(),
                d.data_contratacao,
                Number(d.salario).toFixed(2),
                id
            ]);
        }

        await conn.commit();

        res.json({
            mensagem: 'Dados do usuário atualizados com sucesso!'
        });

    } catch (e) {
        await conn.rollback();

        console.error('Atualizar usuário:', e);

        if (e.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                erro: 'Login, e-mail ou CPF já está sendo utilizado.'
            });
        }

        res.status(400).json({
            erro: e.message || 'Não foi possível atualizar o usuário.'
        });

    } finally {
        conn.release();
    }
});

// Redefinir senha
router.put('/:id/senha', async (req, res) => {
    const id = Number(req.params.id);
    const senha = String(req.body?.nova_senha || '');

    if (
        !Number.isInteger(id) ||
        id <= 0 ||
        senha.length < 8
    ) {
        return res.status(400).json({
            erro: 'Informe um usuário válido e uma senha com pelo menos 8 caracteres.'
        });
    }

    try {
        const permitido = await podeGerenciar(
            db,
            id,
            req.usuario.perfil
        );

        if (!permitido) {
            return res.status(403).json({
                erro: 'Você não tem permissão para redefinir a senha deste usuário.'
            });
        }

        const [r] = await db.execute(`
            UPDATE TB_SGE_USUARIO
            SET ds_senha = ?
            WHERE id_usuario = ?
        `, [
            hashSenha(senha),
            id
        ]);

        if (!r.affectedRows) {
            return res.status(404).json({
                erro: 'Usuário não encontrado.'
            });
        }

        res.json({
            mensagem: 'Senha redefinida com sucesso!'
        });

    } catch (e) {
        console.error('Redefinir senha:', e);

        res.status(500).json({
            erro: 'Não foi possível redefinir a senha.'
        });
    }
});

module.exports = router;
