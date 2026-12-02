
const express = require('express');
const router = express.Router();
const conexao = require('../db');

const {
    autenticar,
    permitir
} = require('../middleware/auth');

router.use(autenticar);

// Consultar os dados do próprio usuário
router.get('/', async (req, res) => {
    try {
        const [usuarios] = await conexao.execute(`
            SELECT
                u.id_usuario,
                u.nm_usuario AS nome,
                u.ds_login AS login,
                u.ds_email AS email,
                u.tp_perfil,
                CASE u.tp_perfil
                    WHEN 'A' THEN 'Aluno'
                    WHEN 'P' THEN 'Professor'
                    WHEN 'S' THEN 'Secretaria'
                END AS perfil,
                u.dt_nascimento,
                u.nr_cpf,
                e.nr_cep,
                e.tp_logradouro,
                e.nm_logradouro,
                e.nm_bairro,
                e.nr_residencia,
                e.nm_cidade,
                e.sg_estado,
                a.st_aluno AS situacao_aluno,
                p.ds_titulacao AS titulacao,
                s.ds_cargo AS cargo
            FROM TB_SGE_USUARIO u
            INNER JOIN TB_SGE_ENDERECO e
                ON u.id_endereco = e.id_endereco
            LEFT JOIN TB_SGE_ALUNO a
                ON u.id_usuario = a.id_aluno
            LEFT JOIN TB_SGE_PROFESSOR p
                ON u.id_usuario = p.id_professor
            LEFT JOIN TB_SGE_SECRETARIA s
                ON u.id_usuario = s.id_secretaria
            WHERE u.id_usuario = ?
        `, [req.usuario.id_usuario]);

        if (!usuarios.length) {
            return res.status(404).json({
                erro: 'Usuário não encontrado.'
            });
        }

        res.json(usuarios[0]);

    } catch (erro) {
        console.error('Erro ao consultar perfil:', erro);

        res.status(500).json({
            erro: 'Não foi possível consultar seus dados.'
        });
    }
});

// Consultar o boletim do aluno logado
router.get(
    '/boletim',
    permitir('aluno'),
    async (req, res) => {
        try {
            const idAluno = req.usuario.id_usuario;

            const [notas] = await conexao.execute(`
                SELECT
                    n.id_nota,
                    d.nm_disciplina AS disciplina,
                    a.nm_avaliacao AS avaliacao,
                    a.dt_avaliacao,
                    n.vl_nota AS nota,
                    n.dt_registro,

                    (
                        SELECT ROUND(AVG(n2.vl_nota), 2)
                        FROM TB_SGE_NOTA n2
                        INNER JOIN TB_SGE_AVALIACAO a2
                            ON n2.id_avaliacao = a2.id_avaliacao
                        WHERE n2.id_aluno = n.id_aluno
                          AND a2.id_disciplina = a.id_disciplina
                    ) AS media_disciplina,

                    (
                        SELECT ROUND(AVG(n3.vl_nota), 2)
                        FROM TB_SGE_NOTA n3
                        WHERE n3.id_aluno = n.id_aluno
                    ) AS media_geral

                FROM TB_SGE_NOTA n
                INNER JOIN TB_SGE_AVALIACAO a
                    ON n.id_avaliacao = a.id_avaliacao
                INNER JOIN TB_SGE_DISCIPLINA d
                    ON a.id_disciplina = d.id_disciplina
                WHERE n.id_aluno = ?
                ORDER BY a.dt_avaliacao DESC
            `, [idAluno]);

            res.json(notas);

        } catch (erro) {
            console.error('Erro ao consultar boletim:', erro);

            res.status(500).json({
                erro: 'Não foi possível consultar o boletim.'
            });
        }
    }
);

module.exports = router;
