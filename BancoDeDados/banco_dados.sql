-- CRIAÇÃO BANCO DE DADOS
-- SISTEMA DE GERENCIAMENTO ESCOLAR

SET SQL_SAFE_UPDATES = 0;
SET AUTOCOMMIT = 0;

-- Excluir o banco com o nome "DB_SISTEMA_ESCOLAR" se já estiver criado
DROP DATABASE IF EXISTS DB_SISTEMA_ESCOLAR; 

-- Cria o banco de dados
CREATE DATABASE DB_SISTEMA_ESCOLAR;

-- Selecionar (usar) o banco que foi criado
USE DB_SISTEMA_ESCOLAR;

-- CRIAÇÃO TABELAS
CREATE TABLE TB_SGE_ENDERECO(
    id_endereco     INT             NOT NULL AUTO_INCREMENT,
        CONSTRAINT PRIMARY KEY(id_endereco),
    nr_cep          CHAR(8)         NOT NULL,
    tp_logradouro   CHAR(2)         NOT NULL,
    nm_logradouro   VARCHAR(100)    NOT NULL,
    nm_bairro       VARCHAR(80)     NOT NULL,
    nr_residencia   VARCHAR(6)      NOT NULL,
    nm_cidade       VARCHAR(100)    NOT NULL,
    sg_estado       CHAR(2)         NOT NULL
);

CREATE TABLE TB_SGE_USUARIO(
    id_usuario      INT             NOT NULL AUTO_INCREMENT,
        CONSTRAINT PRIMARY KEY(id_usuario),
    id_endereco     INT             NOT NULL,
        CONSTRAINT FK_ENDERECO_USUARIO FOREIGN KEY(id_endereco)
            REFERENCES TB_SGE_ENDERECO(id_endereco),
    nm_usuario      VARCHAR(100)    NOT NULL,
    ds_login        VARCHAR(100)    NOT NULL,
        CONSTRAINT UN_USUARIO_LOGIN UNIQUE(ds_login),
    ds_senha        VARCHAR(255)    NOT NULL,
    ds_email        VARCHAR(120)    NOT NULL,
        CONSTRAINT UN_USUARIO_EMAIL UNIQUE(ds_email),
    tp_perfil       CHAR(1)         NOT NULL,
    dt_nascimento   DATE            NOT NULL,
    dt_criacao      DATETIME        NOT NULL,
    nr_cpf          CHAR(11)        NOT NULL,
        CONSTRAINT UN_USUARIO_CPF UNIQUE(nr_cpf)
);

CREATE TABLE TB_SGE_SECRETARIA(
    id_secretaria   INT             NOT NULL,
        CONSTRAINT PRIMARY KEY(id_secretaria),
        CONSTRAINT FK_USUARIO_SECRETARIA FOREIGN KEY(id_secretaria)
            REFERENCES TB_SGE_USUARIO(id_usuario),
    ds_cargo        VARCHAR(50)     NOT NULL,
    dt_contratacao  DATE            NOT NULL,
    vl_salario      DECIMAL(7,2)    NOT NULL
);

CREATE TABLE TB_SGE_ALUNO(
    id_aluno        INT             NOT NULL,
        CONSTRAINT PRIMARY KEY(id_aluno),
    id_secretaria   INT             NOT NULL,
        CONSTRAINT FK_SECRETARIA_ALUNO FOREIGN KEY(id_secretaria)
            REFERENCES TB_SGE_SECRETARIA(id_secretaria),
    st_aluno        CHAR(1)         NOT NULL,
        CONSTRAINT CK_ALUNO_STATUS CHECK (st_aluno IN ('A', 'I', 'F'))
);

CREATE TABLE TB_SGE_PROFESSOR(
    id_professor    INT             NOT NULL,
        CONSTRAINT PRIMARY KEY(id_professor),
        CONSTRAINT FK_USUARIO_PROFESSOR FOREIGN KEY(id_professor)
            REFERENCES TB_SGE_USUARIO(id_usuario),
    id_secretaria   INT             NOT NULL,
        CONSTRAINT FK_SECRETARIA_PROFESSOR FOREIGN KEY(id_secretaria)
            REFERENCES TB_SGE_SECRETARIA(id_secretaria),
    ds_titulacao    VARCHAR(100)    NOT NULL,
    nr_carga_horaria INT            NOT NULL,
    vl_salario      DECIMAL(7,2)    NOT NULL,
    dt_contratacao  DATE            NOT NULL
);

CREATE TABLE TB_SGE_CURSO(
    id_curso            INT             NOT NULL AUTO_INCREMENT,
        CONSTRAINT PRIMARY KEY(id_curso),
    nm_curso            VARCHAR(50)     NOT NULL,
    ds_curso            VARCHAR(120)    NOT NULL,
    vl_carga_horaria    INT             NOT NULL,
    dt_inicio           DATE            NOT NULL, 
    st_curso            CHAR(1)         NOT NULL,
        CONSTRAINT CK_CURSO_STATUS CHECK (st_curso IN ('A', 'I'))
);

CREATE TABLE TB_SGE_DISCIPLINA(
    id_disciplina       INT             NOT NULL AUTO_INCREMENT,
        CONSTRAINT PRIMARY KEY(id_disciplina),
    id_secretaria       INT             NOT NULL,
        CONSTRAINT FK_SECRETARIA_DISCIPLINA FOREIGN KEY(id_secretaria)
            REFERENCES TB_SGE_SECRETARIA(id_secretaria),
    id_curso            INT             NOT NULL,
        CONSTRAINT FK_CURSO_DISCIPLINA FOREIGN KEY(id_curso)
            REFERENCES TB_SGE_CURSO(id_curso),
    nm_disciplina       VARCHAR(100)    NOT NULL,
    ds_disciplina       VARCHAR(200)    NOT NULL,
    nr_carga_horaria    INT             NOT NULL
);

CREATE TABLE A_PROFESSOR_DISCIPLINA(
    id_professor_disciplina INT NOT NULL AUTO_INCREMENT,
    id_disciplina INT NOT NULL,
    id_professor INT NOT NULL,

    CONSTRAINT PRIMARY KEY(id_professor_disciplina, id_disciplina, id_professor),
    CONSTRAINT FK_PROFESSOR_DISCIPLINA_DISCIPLINA FOREIGN KEY(id_disciplina)
        REFERENCES TB_SGE_DISCIPLINA(id_disciplina),
    CONSTRAINT FK_PROFESSOR_DISCIPLINA_PROFESSOR FOREIGN KEY(id_professor)
        REFERENCES TB_SGE_PROFESSOR(id_professor)
);

CREATE TABLE TB_SGE_MATRICULA(
    id_matricula INT NOT NULL AUTO_INCREMENT,
    id_aluno INT NOT NULL,
    dt_matricula DATE NOT NULL,
    st_matricula CHAR(1) NOT NULL,
    dt_cancelamento DATE,

    CONSTRAINT PRIMARY KEY(id_matricula),
    CONSTRAINT FK_MATRICULA_ALUNO FOREIGN KEY(id_aluno)
        REFERENCES TB_SGE_ALUNO(id_aluno),
    CONSTRAINT CK_MATRICULA_STATUS CHECK(st_matricula IN ('A', 'I', 'E'))
);

CREATE TABLE TB_SGE_TURMA(
    id_turma INT NOT NULL AUTO_INCREMENT,
    nm_turma VARCHAR(50) NOT NULL,
    ds_turno CHAR(1) NOT NULL,

    CONSTRAINT PRIMARY KEY(id_turma),
    CONSTRAINT CK_TURMA_TURNO CHECK(ds_turno IN ('M', 'V', 'N'))
);

CREATE TABLE A_TURMA_MATRICULA(
    id_turma INT NOT NULL,
    id_matricula INT NOT NULL,
    dt_enturmacao DATETIME NOT NULL,

    CONSTRAINT PRIMARY KEY(id_turma, id_matricula),
    CONSTRAINT FK_TURMA_MATRICULA_TURMA FOREIGN KEY(id_turma)
        REFERENCES TB_SGE_TURMA(id_turma),
    CONSTRAINT FK_TURMA_MATRICULA_MATRICULA FOREIGN KEY(id_matricula)
        REFERENCES TB_SGE_MATRICULA(id_matricula)
);

CREATE TABLE TB_SGE_AULA(
    id_aula INT NOT NULL AUTO_INCREMENT,
    id_professor INT NOT NULL,
    dt_aula DATETIME NOT NULL,
    dt_fim DATETIME NOT NULL,
    ds_conteudo VARCHAR(200) NOT NULL,

    CONSTRAINT PRIMARY KEY(id_aula),
    CONSTRAINT FK_AULA_PROFESSOR FOREIGN KEY(id_professor)
        REFERENCES TB_SGE_PROFESSOR(id_professor)
);

CREATE TABLE TB_SGE_FREQUENCIA(
    id_frequencia INT NOT NULL AUTO_INCREMENT,
    id_matricula INT NOT NULL,
    id_aula INT NOT NULL,
    dt_aula DATE NOT NULL,
    nr_aula INT NOT NULL,
    dt_registro DATETIME NOT NULL,
    st_frequencia CHAR(2) NOT NULL,

    CONSTRAINT PRIMARY KEY(id_frequencia),
    CONSTRAINT FK_FREQUENCIA_MATRICULA FOREIGN KEY(id_matricula)
        REFERENCES TB_SGE_MATRICULA(id_matricula),
    CONSTRAINT FK_FREQUENCIA_AULA FOREIGN KEY(id_aula)
        REFERENCES TB_SGE_AULA(id_aula),
    CONSTRAINT CK_FREQUENCIA_STATUS CHECK(st_frequencia IN ('PR', 'AU', 'JU', 'AB'))
);


CREATE TABLE TB_SGE_ATIVIDADE(
    id_atividade INT NOT NULL AUTO_INCREMENT,
    id_professor INT NOT NULL,
    nm_atividade VARCHAR(120) NOT NULL,
    ds_atividade VARCHAR(255) NOT NULL,
    dt_atividade DATE NOT NULL,
    st_atividade CHAR(1) NOT NULL,

    CONSTRAINT PRIMARY KEY(id_atividade),
    CONSTRAINT FK_ATIVIDADE_PROFESSOR FOREIGN KEY(id_professor)
        REFERENCES TB_SGE_PROFESSOR(id_professor),
    CONSTRAINT CK_ATIVIDADE_STATUS CHECK(st_atividade IN ('F', 'P', 'E'))
);

CREATE TABLE TB_SGE_AVALIACAO(
    id_avaliacao INT NOT NULL AUTO_INCREMENT,
    id_professor INT NOT NULL,
    nm_avaliacao VARCHAR(50) NOT NULL,
    ds_avaliacao VARCHAR(150) NOT NULL,
    dt_avaliacao DATE NOT NULL,

    CONSTRAINT PRIMARY KEY(id_avaliacao),
    CONSTRAINT FK_AVALIACAO_PROFESSOR FOREIGN KEY(id_professor)
        REFERENCES TB_SGE_PROFESSOR(id_professor)
);

CREATE TABLE TB_SGE_NOTA(
    id_nota INT NOT NULL AUTO_INCREMENT,
    id_avaliacao INT NOT NULL,
    vl_nota DECIMAL(4,2) NOT NULL,
    dt_registro DATETIME NOT NULL,

    CONSTRAINT PRIMARY KEY(id_nota),
    CONSTRAINT FK_NOTA_AVALIACAO FOREIGN KEY(id_avaliacao)
        REFERENCES TB_SGE_AVALIACAO(id_avaliacao)
);