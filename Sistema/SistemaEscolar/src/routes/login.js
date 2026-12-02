
// =====================================================
// LOGIN E GERENCIAMENTO DE USUÁRIOS
// =====================================================

const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const conexao = require('../db');

const {
    gerarToken,
    autenticar,
    permitir,
    somenteAdmin
} = require('../middleware/auth');

// =====================================================
// FUNÇÕES DE SENHA
// =====================================================

function gerarHash(senha) {
    const salt = crypto.randomBytes(16).toString('hex');

    const hash = crypto.scryptSync(
        String(senha),
        salt,
        64
    ).toString('hex');

    return `scrypt$${salt}$${hash}`;
}

function verificarSenha(senhaDigitada, senhaArmazenada) {
    try {
        const [algoritmo, salt, hashOriginal] =
            String(senhaArmazenada).split('$');

        if (
            algoritmo !== 'scrypt' ||
            !salt ||
            !hashOriginal
        ) {
            return false;
        }

        const hashDigitado = crypto.scryptSync(
            String(senhaDigitada),
            salt,
            64
        );

        const hashBanco = Buffer.from(hashOriginal, 'hex');

        return hashDigitado.length === hashBanco.length &&
            crypto.timingSafeEqual(hashDigitado, hashBanco);

    } catch {
        return false;
    }
}

// =====================================================
// IDENTIFICAR O PERFIL DO USUÁRIO
// =====================================================

async function identificarPerfil(idUsuario) {
    const [usuarios] = await conexao.execute(`
        SELECT
            EXISTS (
                SELECT 1
                FROM TB_SGE_ALUNO
                WHERE id_aluno = ?
            ) AS aluno,

            EXISTS (
                SELECT 1
                FROM TB_SGE_PROFESSOR
                WHERE id_professor = ?
            ) AS professor,

            EXISTS (
                SELECT 1
                FROM TB_SGE_SECRETARIA
                WHERE id_secretaria = ?
            ) AS secretaria
    `, [idUsuario, idUsuario, idUsuario]);

    const resultado = usuarios[0];

    const perfis = [
        resultado.aluno && 'aluno',
        resultado.professor && 'professor',
        resultado.secretaria && 'secretaria'
    ].filter(Boolean);

    return perfis.length === 1 ? perfis[0] : null;
}

// =====================================================
// 1. REALIZAR LOGIN
// POST /api/login
// =====================================================

router.post('/', async (req, res) => {
    const { login, senha } = req.body;

    if (!login || !senha) {
        return res.status(400).json({
            erro: 'Informe o usuário e a senha.'
        });
    }

    try {
        const [admins] = await conexao.execute(`
            SELECT ds_login, ds_senha
            FROM TB_SGE_ADMIN_CREDENCIAL
            WHERE ds_login = ?
        `, [login]);

        let administradorValido = false;

        if (admins.length > 0) {
            administradorValido = verificarSenha(
                senha,
                admins[0].ds_senha
            );
        } else {
            administradorValido =
                login === (process.env.ADMIN_LOGIN || 'admin') &&
                senha === (process.env.ADMIN_PASSWORD || 'Admin@123');
        }

        if (administradorValido) {
            const usuarioAdmin = {
                id_usuario: null,
                nome: 'Administrador',
                perfil: 'admin'
            };

            return res.json({
                mensagem: 'Login realizado com sucesso!',
                nome: usuarioAdmin.nome,
                perfil: usuarioAdmin.perfil,
                token: gerarToken(usuarioAdmin)
            });
        }

        const [usuarios] = await conexao.execute(`
            SELECT
                id_usuario,
                nm_usuario,
                ds_login,
                ds_senha
            FROM TB_SGE_USUARIO
            WHERE ds_login = ?
        `, [login]);

        if (
            !usuarios.length ||
            !verificarSenha(senha, usuarios[0].ds_senha)
        ) {
            return res.status(401).json({
                erro: 'Usuário ou senha incorretos.'
            });
        }

        const usuario = usuarios[0];

        const perfil = await identificarPerfil(usuario.id_usuario);

        if (!perfil) {
            return res.status(403).json({
                erro: 'Não foi possível identificar o perfil deste usuário.'
            });
        }

        const dadosToken = {
            id_usuario: usuario.id_usuario,
            nome: usuario.nm_usuario,
            perfil
        };

        return res.json({
            mensagem: 'Login realizado com sucesso!',
            id_usuario: usuario.id_usuario,
            nome: usuario.nm_usuario,
            perfil,
            token: gerarToken(dadosToken)
        });

    } catch (erro) {
        console.error('Erro no login:', erro);

        return res.status(500).json({
            erro: 'Não foi possível realizar o login.'
        });
    }
});

// =====================================================
// 2. CONSULTAR USUÁRIO LOGADO
// GET /api/login/me
// =====================================================

router.get('/me', autenticar, async (req, res) => {
    res.json({
        id_usuario: req.usuario.id_usuario,
        nome: req.usuario.nome,
        perfil: req.usuario.perfil
    });
});

// =====================================================
// 3. ADMINISTRADOR CONSULTAR TODOS OS USUÁRIOS
// GET /api/login/usuarios
// =====================================================

router.get('/usuarios', autenticar, somenteAdmin, async (req, res) => {
    try {
        const [usuarios] = await conexao.query(`
            SELECT
                u.id_usuario,
                u.nm_usuario AS nome,
                u.ds_login AS login,
                u.ds_email AS email,
                u.tp_perfil,
                CASE
                    WHEN a.id_aluno IS NOT NULL THEN 'Aluno'
                    WHEN p.id_professor IS NOT NULL THEN 'Professor'
                    WHEN s.id_secretaria IS NOT NULL THEN 'Secretaria'
                    ELSE 'Não identificado'
                END AS perfil
            FROM TB_SGE_USUARIO u
            LEFT JOIN TB_SGE_ALUNO a
                ON a.id_aluno = u.id_usuario
            LEFT JOIN TB_SGE_PROFESSOR p
                ON p.id_professor = u.id_usuario
            LEFT JOIN TB_SGE_SECRETARIA s
                ON s.id_secretaria = u.id_usuario
            ORDER BY u.nm_usuario
        `);

        res.json(usuarios);

    } catch (erro) {
        console.error('Erro ao consultar usuários:', erro);

        res.status(500).json({
            erro: 'Não foi possível consultar os usuários.'
        });
    }
});

// =====================================================
// 4. USUÁRIO ALTERAR A PRÓPRIA SENHA
// PUT /api/login/senha
// =====================================================

router.put('/senha', autenticar, async (req, res) => {
    const { senha_atual, nova_senha } = req.body;

    if (!senha_atual || !nova_senha) {
        return res.status(400).json({
            erro: 'Informe a senha atual e a nova senha.'
        });
    }

    if (String(nova_senha).length < 8) {
        return res.status(400).json({
            erro: 'A nova senha deve ter pelo menos 8 caracteres.'
        });
    }

    try {
        // Senha do administrador
        if (req.usuario.perfil === 'admin') {
            const [admins] = await conexao.execute(`
                SELECT ds_login, ds_senha
                FROM TB_SGE_ADMIN_CREDENCIAL
                WHERE ds_login = ?
            `, [process.env.ADMIN_LOGIN || 'admin']);

            if (admins.length > 0) {
                if (!verificarSenha(senha_atual, admins[0].ds_senha)) {
                    return res.status(401).json({
                        erro: 'A senha atual está incorreta.'
                    });
                }
            } else if (
                senha_atual !== (process.env.ADMIN_PASSWORD || 'Admin@123')
            ) {
                return res.status(401).json({
                    erro: 'A senha atual está incorreta.'
                });
            }

            await conexao.execute(`
                INSERT INTO TB_SGE_ADMIN_CREDENCIAL
                    (ds_login, ds_senha, dt_atualizacao)
                VALUES (?, ?, NOW())
                ON DUPLICATE KEY UPDATE
                    ds_senha = VALUES(ds_senha),
                    dt_atualizacao = NOW()
            `, [
                process.env.ADMIN_LOGIN || 'admin',
                gerarHash(nova_senha)
            ]);

            return res.json({
                mensagem: 'Senha do administrador alterada com sucesso!'
            });
        }

        // Senha dos demais usuários
        const [usuarios] = await conexao.execute(`
            SELECT ds_senha
            FROM TB_SGE_USUARIO
            WHERE id_usuario = ?
        `, [req.usuario.id_usuario]);

        if (
            !usuarios.length ||
            !verificarSenha(senha_atual, usuarios[0].ds_senha)
        ) {
            return res.status(401).json({
                erro: 'A senha atual está incorreta.'
            });
        }

        await conexao.execute(`
            UPDATE TB_SGE_USUARIO
            SET ds_senha = ?
            WHERE id_usuario = ?
        `, [
            gerarHash(nova_senha),
            req.usuario.id_usuario
        ]);

        res.json({
            mensagem: 'Senha alterada com sucesso!'
        });

    } catch (erro) {
        console.error('Erro ao alterar senha:', erro);

        res.status(500).json({
            erro: 'Não foi possível alterar a senha.'
        });
    }
});

// =====================================================
// 5. ADMINISTRADOR REDEFINIR SENHA DE OUTRO USUÁRIO
// PUT /api/login/usuarios/:id/senha
// =====================================================

router.put(
    '/usuarios/:id/senha',
    autenticar,
    somenteAdmin,
    async (req, res) => {
        const { nova_senha } = req.body;
        const idUsuario = Number(req.params.id);

        if (
            !Number.isInteger(idUsuario) ||
            idUsuario <= 0 ||
            !nova_senha ||
            String(nova_senha).length < 8
        ) {
            return res.status(400).json({
                erro: 'Informe um usuário válido e uma senha com pelo menos 8 caracteres.'
            });
        }

        try {
            const [usuarios] = await conexao.execute(`
                SELECT id_usuario
                FROM TB_SGE_USUARIO
                WHERE id_usuario = ?
            `, [idUsuario]);

            if (!usuarios.length) {
                return res.status(404).json({
                    erro: 'Usuário não encontrado.'
                });
            }

            await conexao.execute(`
                UPDATE TB_SGE_USUARIO
                SET ds_senha = ?
                WHERE id_usuario = ?
            `, [
                gerarHash(nova_senha),
                idUsuario
            ]);

            res.json({
                mensagem: 'Senha redefinida com sucesso!'
            });

        } catch (erro) {
            console.error('Erro ao redefinir senha:', erro);

            res.status(500).json({
                erro: 'Não foi possível redefinir a senha.'
            });
        }
    }
);

module.exports = router;
