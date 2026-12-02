
-- =====================================================
-- SISTEMA DE GERENCIAMENTO ESCOLAR
-- BANCO DE DADOS COMPLETO
-- =====================================================

SET SQL_SAFE_UPDATES = 0;
SET FOREIGN_KEY_CHECKS = 0;

DROP DATABASE IF EXISTS DB_SISTEMA_ESCOLAR;

CREATE DATABASE DB_SISTEMA_ESCOLAR
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE DB_SISTEMA_ESCOLAR;

SET FOREIGN_KEY_CHECKS = 1;

-- =====================================================
-- 1. ENDEREÇO
-- =====================================================

CREATE TABLE TB_SGE_ENDERECO (
    id_endereco INT NOT NULL AUTO_INCREMENT,
    nr_cep CHAR(8) NOT NULL,
    tp_logradouro CHAR(2) NOT NULL,
    nm_logradouro VARCHAR(100) NOT NULL,
    nm_bairro VARCHAR(80) NOT NULL,
    nr_residencia VARCHAR(6) NOT NULL,
    nm_cidade VARCHAR(100) NOT NULL,
    sg_estado CHAR(2) NOT NULL,

    CONSTRAINT PRIMARY KEY(id_endereco)
);

-- =====================================================
-- 2. USUÁRIO
-- A = Aluno | P = Professor | S = Secretaria
-- =====================================================

CREATE TABLE TB_SGE_USUARIO (
    id_usuario INT NOT NULL AUTO_INCREMENT,
    id_endereco INT NOT NULL,
    nm_usuario VARCHAR(100) NOT NULL,
    ds_login VARCHAR(100) NOT NULL,
    ds_senha VARCHAR(255) NOT NULL,
    ds_email VARCHAR(120) NOT NULL,
    tp_perfil CHAR(1) NOT NULL,
    dt_nascimento DATE NOT NULL,
    dt_criacao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    nr_cpf CHAR(11) NOT NULL,

    CONSTRAINT PRIMARY KEY(id_usuario),

    CONSTRAINT FK_ENDERECO_USUARIO
        FOREIGN KEY(id_endereco)
        REFERENCES TB_SGE_ENDERECO(id_endereco),

    CONSTRAINT UN_USUARIO_LOGIN UNIQUE(ds_login),
    CONSTRAINT UN_USUARIO_EMAIL UNIQUE(ds_email),
    CONSTRAINT UN_USUARIO_CPF UNIQUE(nr_cpf),

    CONSTRAINT CK_USUARIO_PERFIL
        CHECK(tp_perfil IN ('A', 'P', 'S'))
);

-- =====================================================
-- 3. SECRETARIA
-- =====================================================

CREATE TABLE TB_SGE_SECRETARIA (
    id_secretaria INT NOT NULL,
    ds_cargo VARCHAR(50) NOT NULL,
    dt_contratacao DATE NOT NULL,
    vl_salario DECIMAL(7,2) NOT NULL,

    CONSTRAINT PRIMARY KEY(id_secretaria),

    CONSTRAINT FK_USUARIO_SECRETARIA
        FOREIGN KEY(id_secretaria)
        REFERENCES TB_SGE_USUARIO(id_usuario),

    CONSTRAINT CK_SECRETARIA_SALARIO
        CHECK(vl_salario >= 0)
);

-- =====================================================
-- 4. ALUNO
-- =====================================================

CREATE TABLE TB_SGE_ALUNO (
    id_aluno INT NOT NULL,
    id_secretaria INT NOT NULL,
    st_aluno CHAR(1) NOT NULL,

    CONSTRAINT PRIMARY KEY(id_aluno),

    CONSTRAINT FK_USUARIO_ALUNO
        FOREIGN KEY(id_aluno)
        REFERENCES TB_SGE_USUARIO(id_usuario),

    CONSTRAINT FK_SECRETARIA_ALUNO
        FOREIGN KEY(id_secretaria)
        REFERENCES TB_SGE_SECRETARIA(id_secretaria),

    CONSTRAINT CK_ALUNO_STATUS
        CHECK(st_aluno IN ('A', 'I', 'F'))
);

-- =====================================================
-- 5. PROFESSOR
-- =====================================================

CREATE TABLE TB_SGE_PROFESSOR (
    id_professor INT NOT NULL,
    id_secretaria INT NOT NULL,
    ds_titulacao VARCHAR(100) NOT NULL,
    nr_carga_horaria INT NOT NULL,
    vl_salario DECIMAL(7,2) NOT NULL,
    dt_contratacao DATE NOT NULL,

    CONSTRAINT PRIMARY KEY(id_professor),

    CONSTRAINT FK_USUARIO_PROFESSOR
        FOREIGN KEY(id_professor)
        REFERENCES TB_SGE_USUARIO(id_usuario),

    CONSTRAINT FK_SECRETARIA_PROFESSOR
        FOREIGN KEY(id_secretaria)
        REFERENCES TB_SGE_SECRETARIA(id_secretaria),

    CONSTRAINT CK_PROFESSOR_CARGA
        CHECK(nr_carga_horaria > 0),

    CONSTRAINT CK_PROFESSOR_SALARIO
        CHECK(vl_salario >= 0)
);

-- =====================================================
-- 6. CURSO
-- =====================================================

CREATE TABLE TB_SGE_CURSO (
    id_curso INT NOT NULL AUTO_INCREMENT,
    nm_curso VARCHAR(50) NOT NULL,
    ds_curso VARCHAR(120) NOT NULL,
    vl_carga_horaria INT NOT NULL,
    dt_inicio DATE NOT NULL,
    st_curso CHAR(1) NOT NULL,

    CONSTRAINT PRIMARY KEY(id_curso),

    CONSTRAINT CK_CURSO_STATUS
        CHECK(st_curso IN ('A', 'I')),

    CONSTRAINT CK_CURSO_CARGA
        CHECK(vl_carga_horaria > 0)
);

-- =====================================================
-- 7. DISCIPLINA
-- Cada disciplina pertence a um curso.
-- =====================================================

CREATE TABLE TB_SGE_DISCIPLINA (
    id_disciplina INT NOT NULL AUTO_INCREMENT,
    id_secretaria INT NOT NULL,
    id_curso INT NOT NULL,
    nm_disciplina VARCHAR(100) NOT NULL,
    ds_disciplina VARCHAR(200) NOT NULL,
    nr_carga_horaria INT NOT NULL,

    CONSTRAINT PRIMARY KEY(id_disciplina),

    CONSTRAINT FK_SECRETARIA_DISCIPLINA
        FOREIGN KEY(id_secretaria)
        REFERENCES TB_SGE_SECRETARIA(id_secretaria),

    CONSTRAINT FK_CURSO_DISCIPLINA
        FOREIGN KEY(id_curso)
        REFERENCES TB_SGE_CURSO(id_curso),

    CONSTRAINT CK_DISCIPLINA_CARGA
        CHECK(nr_carga_horaria > 0)
);

-- =====================================================
-- 8. PROFESSOR E DISCIPLINA
-- Um professor pode ministrar várias disciplinas.
-- Uma disciplina pode ter vários professores.
-- =====================================================

CREATE TABLE A_PROFESSOR_DISCIPLINA (
    id_professor_disciplina INT NOT NULL AUTO_INCREMENT,
    id_disciplina INT NOT NULL,
    id_professor INT NOT NULL,

    CONSTRAINT PRIMARY KEY(id_professor_disciplina),

    CONSTRAINT FK_PROFESSOR_DISCIPLINA_DISCIPLINA
        FOREIGN KEY(id_disciplina)
        REFERENCES TB_SGE_DISCIPLINA(id_disciplina),

    CONSTRAINT FK_PROFESSOR_DISCIPLINA_PROFESSOR
        FOREIGN KEY(id_professor)
        REFERENCES TB_SGE_PROFESSOR(id_professor),

    CONSTRAINT UN_PROFESSOR_DISCIPLINA
        UNIQUE(id_disciplina, id_professor)
);

-- =====================================================
-- 9. TURMA
-- Cada turma pertence a um curso.
-- =====================================================

CREATE TABLE TB_SGE_TURMA (
    id_turma INT NOT NULL AUTO_INCREMENT,
    id_curso INT NOT NULL,
    nm_turma VARCHAR(50) NOT NULL,
    ds_turno CHAR(1) NOT NULL,

    CONSTRAINT PRIMARY KEY(id_turma),

    CONSTRAINT FK_TURMA_CURSO
        FOREIGN KEY(id_curso)
        REFERENCES TB_SGE_CURSO(id_curso),

    CONSTRAINT CK_TURMA_TURNO
        CHECK(ds_turno IN ('M', 'V', 'N'))
);

-- =====================================================
-- 10. MATRÍCULA
-- Código gerado automaticamente.
-- =====================================================

CREATE TABLE TB_SGE_MATRICULA (
    id_matricula INT NOT NULL AUTO_INCREMENT,
    id_aluno INT NOT NULL,
    dt_matricula DATE NOT NULL,
    st_matricula CHAR(1) NOT NULL,

    cd_matricula VARCHAR(20)
        GENERATED ALWAYS AS (
            CONCAT('MAT-', LPAD(id_matricula, 6, '0'))
        ) STORED,

    dt_cancelamento DATE,

    CONSTRAINT PRIMARY KEY(id_matricula),

    CONSTRAINT FK_MATRICULA_ALUNO
        FOREIGN KEY(id_aluno)
        REFERENCES TB_SGE_ALUNO(id_aluno),

    CONSTRAINT CK_MATRICULA_STATUS
        CHECK(st_matricula IN ('A', 'I', 'E')),

    CONSTRAINT UN_MATRICULA_CODIGO
        UNIQUE(cd_matricula)
);

-- =====================================================
-- 11. TURMA E MATRÍCULA
-- Relaciona os alunos matriculados às turmas.
-- =====================================================

CREATE TABLE A_TURMA_MATRICULA (
    id_turma INT NOT NULL,
    id_matricula INT NOT NULL,
    dt_enturmacao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT PRIMARY KEY(id_turma, id_matricula),

    CONSTRAINT FK_TURMA_MATRICULA_TURMA
        FOREIGN KEY(id_turma)
        REFERENCES TB_SGE_TURMA(id_turma),

    CONSTRAINT FK_TURMA_MATRICULA_MATRICULA
        FOREIGN KEY(id_matricula)
        REFERENCES TB_SGE_MATRICULA(id_matricula)
);

-- =====================================================
-- 12. TURMA, DISCIPLINA E PROFESSOR
-- Define quais disciplinas cada turma possui
-- e qual professor é responsável por elas.
-- =====================================================

CREATE TABLE A_TURMA_DISCIPLINA (
    id_turma INT NOT NULL,
    id_disciplina INT NOT NULL,
    id_professor INT NOT NULL,

    CONSTRAINT PRIMARY KEY(id_turma, id_disciplina),

    CONSTRAINT FK_TURMA_DISCIPLINA_TURMA
        FOREIGN KEY(id_turma)
        REFERENCES TB_SGE_TURMA(id_turma),

    CONSTRAINT FK_TURMA_DISCIPLINA_PROFESSOR
        FOREIGN KEY(id_disciplina, id_professor)
        REFERENCES A_PROFESSOR_DISCIPLINA(
            id_disciplina,
            id_professor
        )
);

-- =====================================================
-- 13. AULA
-- =====================================================

CREATE TABLE TB_SGE_AULA (
    id_aula INT NOT NULL AUTO_INCREMENT,
    id_professor INT NOT NULL,
    dt_aula DATETIME NOT NULL,
    dt_fim DATETIME NOT NULL,
    ds_conteudo VARCHAR(200) NOT NULL,

    CONSTRAINT PRIMARY KEY(id_aula),

    CONSTRAINT FK_AULA_PROFESSOR
        FOREIGN KEY(id_professor)
        REFERENCES TB_SGE_PROFESSOR(id_professor)
);

-- =====================================================
-- 14. FREQUÊNCIA
-- =====================================================

CREATE TABLE TB_SGE_FREQUENCIA (
    id_frequencia INT NOT NULL AUTO_INCREMENT,
    id_matricula INT NOT NULL,
    id_aula INT NOT NULL,
    dt_aula DATE NOT NULL,
    nr_aula INT NOT NULL,
    dt_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    st_frequencia CHAR(2) NOT NULL,

    CONSTRAINT PRIMARY KEY(id_frequencia),

    CONSTRAINT FK_FREQUENCIA_MATRICULA
        FOREIGN KEY(id_matricula)
        REFERENCES TB_SGE_MATRICULA(id_matricula),

    CONSTRAINT FK_FREQUENCIA_AULA
        FOREIGN KEY(id_aula)
        REFERENCES TB_SGE_AULA(id_aula),

    CONSTRAINT CK_FREQUENCIA_STATUS
        CHECK(st_frequencia IN ('PR', 'AU', 'JU', 'AB'))
);

-- =====================================================
-- 15. ATIVIDADE
-- =====================================================

CREATE TABLE TB_SGE_ATIVIDADE (
    id_atividade INT NOT NULL AUTO_INCREMENT,
    id_professor INT NOT NULL,
    nm_atividade VARCHAR(120) NOT NULL,
    ds_atividade VARCHAR(255) NOT NULL,
    dt_atividade DATE NOT NULL,
    st_atividade CHAR(1) NOT NULL,

    CONSTRAINT PRIMARY KEY(id_atividade),

    CONSTRAINT FK_ATIVIDADE_PROFESSOR
        FOREIGN KEY(id_professor)
        REFERENCES TB_SGE_PROFESSOR(id_professor),

    CONSTRAINT CK_ATIVIDADE_STATUS
        CHECK(st_atividade IN ('F', 'P', 'E'))
);

-- =====================================================
-- 16. AVALIAÇÃO
-- Cada avaliação pertence a uma turma, disciplina
-- e professor.
-- =====================================================

CREATE TABLE TB_SGE_AVALIACAO (
    id_avaliacao INT NOT NULL AUTO_INCREMENT,
    id_turma INT NOT NULL,
    id_professor INT NOT NULL,
    id_disciplina INT NOT NULL,
    nm_avaliacao VARCHAR(50) NOT NULL,
    ds_avaliacao VARCHAR(150) NOT NULL,
    dt_avaliacao DATE NOT NULL,

    CONSTRAINT PRIMARY KEY(id_avaliacao),

    CONSTRAINT FK_AVALIACAO_TURMA_DISCIPLINA
        FOREIGN KEY(id_turma, id_disciplina)
        REFERENCES A_TURMA_DISCIPLINA(id_turma, id_disciplina),

    CONSTRAINT FK_AVALIACAO_PROFESSOR
        FOREIGN KEY(id_professor)
        REFERENCES TB_SGE_PROFESSOR(id_professor)
);

-- =====================================================
-- 17. NOTA
-- Uma nota pertence a um aluno e uma avaliação.
-- =====================================================

CREATE TABLE TB_SGE_NOTA (
    id_nota INT NOT NULL AUTO_INCREMENT,
    id_aluno INT NOT NULL,
    id_avaliacao INT NOT NULL,
    vl_nota DECIMAL(4,2) NOT NULL,
    dt_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT PRIMARY KEY(id_nota),

    CONSTRAINT FK_NOTA_ALUNO
        FOREIGN KEY(id_aluno)
        REFERENCES TB_SGE_ALUNO(id_aluno),

    CONSTRAINT FK_NOTA_AVALIACAO
        FOREIGN KEY(id_avaliacao)
        REFERENCES TB_SGE_AVALIACAO(id_avaliacao),

    CONSTRAINT CK_NOTA_VALOR
        CHECK(vl_nota BETWEEN 0 AND 10),

    CONSTRAINT UN_NOTA_ALUNO_AVALIACAO
        UNIQUE(id_aluno, id_avaliacao)
);

-- =====================================================
-- 18. CREDENCIAL DO ADMINISTRADOR
-- =====================================================

CREATE TABLE TB_SGE_ADMIN_CREDENCIAL (
    ds_login VARCHAR(100) NOT NULL,
    ds_senha VARCHAR(255) NOT NULL,
    dt_atualizacao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT PRIMARY KEY(ds_login)
);

-- =====================================================
-- 19. ÍNDICES PARA CONSULTAS
-- =====================================================

CREATE INDEX IDX_USUARIO_PERFIL
    ON TB_SGE_USUARIO(tp_perfil);

CREATE INDEX IDX_NOTA_ALUNO
    ON TB_SGE_NOTA(id_aluno);

CREATE INDEX IDX_NOTA_AVALIACAO
    ON TB_SGE_NOTA(id_avaliacao);

CREATE INDEX IDX_AVALIACAO_DISCIPLINA
    ON TB_SGE_AVALIACAO(id_disciplina);

CREATE INDEX IDX_AVALIACAO_TURMA
    ON TB_SGE_AVALIACAO(id_turma);

CREATE INDEX IDX_MATRICULA_ALUNO
    ON TB_SGE_MATRICULA(id_aluno);

CREATE INDEX IDX_TURMA_CURSO
    ON TB_SGE_TURMA(id_curso);

CREATE INDEX IDX_DISCIPLINA_CURSO
    ON TB_SGE_DISCIPLINA(id_curso);

-- =====================================================
-- 20. TRIGGER
-- Impede alteração do identificador da matrícula.
-- =====================================================

DELIMITER //

CREATE TRIGGER TR_IMPEDIR_ALTERACAO_MATRICULA
BEFORE UPDATE ON TB_SGE_MATRICULA
FOR EACH ROW
BEGIN
    IF OLD.id_matricula <> NEW.id_matricula THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'A matrícula não pode ser alterada';
    END IF;
END//

DELIMITER ;

-- =====================================================
-- FIM
-- =====================================================

SELECT 'Banco de dados criado com sucesso!' AS mensagem;
