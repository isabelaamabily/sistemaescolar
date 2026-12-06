CREATE DATABASE DB_SISTEMA_ESCOLAR;
USE DB_SISTEMA_ESCOLAR;

-- 1. endereço
CREATE TABLE TB_SGE_ENDERECO (
    id_endereco INT AUTO_INCREMENT,
    nr_cep CHAR(8) NOT NULL,
    tp_logradouro CHAR(2) NOT NULL,
    nm_logradouro VARCHAR(100) NOT NULL,
    nm_bairro VARCHAR(80) NOT NULL,
    nr_residencia VARCHAR(6) NOT NULL,
    nm_cidade VARCHAR(100) NOT NULL,
    sg_estado CHAR(2) NOT NULL,
    CONSTRAINT PRIMARY KEY(id_endereco)
);

-- 2. usuário
CREATE TABLE TB_SGE_USUARIO (
    id_usuario INT AUTO_INCREMENT,
    id_endereco INT,
    nm_usuario VARCHAR(100) NOT NULL,
    nr_cpf CHAR(11) NOT NULL,
    ds_email VARCHAR(120),
    tp_perfil CHAR(1) NOT NULL,
    dt_nascimento DATE NOT NULL,
    dt_criacao DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT PRIMARY KEY(id_usuario),
    CONSTRAINT FK_USUARIO_ENDERECO
        FOREIGN KEY(id_endereco)
        REFERENCES TB_SGE_ENDERECO(id_endereco),
    CONSTRAINT UN_USUARIO_CPF UNIQUE(nr_cpf),
    CONSTRAINT CK_USUARIO_PERFIL
        CHECK(tp_perfil IN ('A', 'P', 'S'))
);

-- 3. aluno
CREATE TABLE TB_SGE_ALUNO (
    id_aluno INT NOT NULL,
    nr_matricula VARCHAR(20) NOT NULL,
    st_aluno CHAR(1) NOT NULL DEFAULT 'A',
    CONSTRAINT PRIMARY KEY(id_aluno),
    CONSTRAINT FK_ALUNO_USUARIO
        FOREIGN KEY(id_aluno)
        REFERENCES TB_SGE_USUARIO(id_usuario),
    CONSTRAINT UN_ALUNO_MATRICULA UNIQUE(nr_matricula),
    CONSTRAINT CK_ALUNO_STATUS
        CHECK(st_aluno IN ('A', 'I', 'F'))
);

CREATE TABLE TB_SGE_SECRETARIA (
    id_secretaria INT NOT NULL,
    ds_cargo VARCHAR(50) NOT NULL,
    dt_contratacao DATE NOT NULL,
    vl_salario DECIMAL(7,2) NOT NULL,
    CONSTRAINT PRIMARY KEY(id_secretaria),
    CONSTRAINT FK_SECRETARIA_USUARIO
        FOREIGN KEY(id_secretaria)
        REFERENCES TB_SGE_USUARIO(id_usuario),
    CONSTRAINT CK_SECRETARIA_SALARIO
        CHECK(vl_salario > 0)
);

-- 4. professor
CREATE TABLE TB_SGE_PROFESSOR (
    id_professor INT NOT NULL,
    ds_titulacao VARCHAR(100) NOT NULL,
    CONSTRAINT PRIMARY KEY(id_professor),
    CONSTRAINT FK_PROFESSOR_USUARIO
        FOREIGN KEY(id_professor)
        REFERENCES TB_SGE_USUARIO(id_usuario)
);

-- 5. curso
CREATE TABLE TB_SGE_CURSO (
    id_curso INT AUTO_INCREMENT,
    nm_curso VARCHAR(100) NOT NULL,
    ds_disciplina VARCHAR(200),
    nr_carga_horaria INT NOT NULL,
    dt_inicio DATE NOT NULL,
    st_curso TINYINT(1) DEFAULT 1,
    CONSTRAINT PRIMARY KEY(id_curso),
    CONSTRAINT CK_CURSO_CARGA
        CHECK(nr_carga_horaria > 0)
);

-- 6. disciplina
CREATE TABLE TB_SGE_DISCIPLINA (
    id_disciplina INT AUTO_INCREMENT,
    id_curso INT NOT NULL,
    nm_disciplina VARCHAR(100) NOT NULL,
    ds_disciplina VARCHAR(200),
    nr_carga_horaria INT NOT NULL,
    CONSTRAINT PRIMARY KEY(id_disciplina),
    CONSTRAINT FK_DISCIPLINA_CURSO
        FOREIGN KEY(id_curso)
        REFERENCES TB_SGE_CURSO(id_curso),
    CONSTRAINT CK_DISCIPLINA_CARGA
        CHECK(nr_carga_horaria > 0)
);

-- 7. matrícula
CREATE TABLE TB_SGE_MATRICULA (
    id_matricula INT AUTO_INCREMENT,
    id_aluno INT NOT NULL,
    id_curso INT NOT NULL,
    dt_matricula DATE NOT NULL,
    st_matricula CHAR(1) NOT NULL DEFAULT 'A',
    dt_cancelamento DATE,
    CONSTRAINT PRIMARY KEY(id_matricula),
    CONSTRAINT FK_MATRICULA_ALUNO
        FOREIGN KEY(id_aluno)
        REFERENCES TB_SGE_ALUNO(id_aluno),
    CONSTRAINT FK_MATRICULA_CURSO
        FOREIGN KEY(id_curso)
        REFERENCES TB_SGE_CURSO(id_curso),
    CONSTRAINT CK_MATRICULA_STATUS
        CHECK(st_matricula IN ('A', 'I', 'E'))
);

-- 8. aluno e disciplina
CREATE TABLE A_ALUNO_DISCIPLINA (
    id_matricula INT NOT NULL,
    id_disciplina INT NOT NULL,
    CONSTRAINT PRIMARY KEY(id_matricula, id_disciplina),
    CONSTRAINT FK_ALUNO_DISCIPLINA_MATRICULA
        FOREIGN KEY(id_matricula)
        REFERENCES TB_SGE_MATRICULA(id_matricula),
    CONSTRAINT FK_ALUNO_DISCIPLINA_DISCIPLINA
        FOREIGN KEY(id_disciplina)
        REFERENCES TB_SGE_DISCIPLINA(id_disciplina)
);

-- 9. professor e disciplina
CREATE TABLE A_PROFESSOR_DISCIPLINA (
    id_professor_disciplina INT AUTO_INCREMENT,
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

-- 10. avaliação
CREATE TABLE TB_SGE_AVALIACAO (
    id_avaliacao INT AUTO_INCREMENT,
    id_professor INT NOT NULL,
    id_disciplina INT NOT NULL,
    nm_avaliacao VARCHAR(50) NOT NULL,
    ds_avaliacao VARCHAR(150),
    dt_avaliacao DATE NOT NULL,
    CONSTRAINT PRIMARY KEY(id_avaliacao),
    CONSTRAINT FK_AVALIACAO_PROFESSOR
        FOREIGN KEY(id_professor)
        REFERENCES TB_SGE_PROFESSOR(id_professor),
    CONSTRAINT FK_AVALIACAO_DISCIPLINA
        FOREIGN KEY(id_disciplina)
        REFERENCES TB_SGE_DISCIPLINA(id_disciplina)
);

-- 11. nota
CREATE TABLE TB_SGE_NOTA (
    id_nota INT AUTO_INCREMENT,
    id_avaliacao INT NOT NULL,
    id_matricula INT NOT NULL,
    dt_registro DATETIME DEFAULT CURRENT_TIMESTAMP,
    vl_nota DECIMAL(4,2) NOT NULL,
    CONSTRAINT PRIMARY KEY(id_nota),
    CONSTRAINT FK_NOTA_AVALIACAO
        FOREIGN KEY(id_avaliacao)
        REFERENCES TB_SGE_AVALIACAO(id_avaliacao),
    CONSTRAINT FK_NOTA_MATRICULA
        FOREIGN KEY(id_matricula)
        REFERENCES TB_SGE_MATRICULA(id_matricula),
    CONSTRAINT CK_NOTA_VALOR
        CHECK(vl_nota BETWEEN 0 AND 10),
    CONSTRAINT UN_NOTA_AVALIACAO_MATRICULA
        UNIQUE(id_avaliacao, id_matricula)
);

-- 12. aula
CREATE TABLE TB_SGE_AULA (
    id_aula INT AUTO_INCREMENT,
    id_professor INT NOT NULL,
    id_disciplina INT NOT NULL,
    dt_aula DATE NOT NULL,
    ds_conteudo VARCHAR(200) NOT NULL,
    CONSTRAINT PRIMARY KEY(id_aula),
    CONSTRAINT FK_AULA_PROFESSOR
        FOREIGN KEY(id_professor)
        REFERENCES TB_SGE_PROFESSOR(id_professor),
    CONSTRAINT FK_AULA_DISCIPLINA
        FOREIGN KEY(id_disciplina)
        REFERENCES TB_SGE_DISCIPLINA(id_disciplina)
);

-- 13. frequência
CREATE TABLE TB_SGE_FREQUENCIA (
    id_frequencia INT AUTO_INCREMENT,
    id_aula INT NOT NULL,
    id_matricula INT NOT NULL,
    dt_aula DATE NOT NULL,
    nr_aula INT NOT NULL,
    dt_registro DATETIME DEFAULT CURRENT_TIMESTAMP,
    st_frequencia CHAR(2) NOT NULL,
    CONSTRAINT PRIMARY KEY(id_frequencia),
    CONSTRAINT FK_FREQUENCIA_AULA
        FOREIGN KEY(id_aula)
        REFERENCES TB_SGE_AULA(id_aula),
    CONSTRAINT FK_FREQUENCIA_MATRICULA
        FOREIGN KEY(id_matricula)
        REFERENCES TB_SGE_MATRICULA(id_matricula),
    CONSTRAINT CK_FREQUENCIA_AULA
        CHECK(nr_aula >= 0),
    CONSTRAINT CK_FREQUENCIA_STATUS
        CHECK(st_frequencia IN ('PR', 'AU', 'JU', 'AB'))
);

CREATE TABLE TB_SGE_PLANEJAMENTO (
    id_planejamento INT AUTO_INCREMENT,
    id_professor INT NOT NULL,
    id_disciplina INT NOT NULL,
    nm_planejamento VARCHAR(120) NOT NULL,
    ds_planejamento VARCHAR(500),
    dt_planejamento DATE NOT NULL,

    CONSTRAINT PK_SGE_PLANEJAMENTO
        PRIMARY KEY (id_planejamento),

    CONSTRAINT FK_PLANEJAMENTO_PROFESSOR
        FOREIGN KEY (id_professor)
        REFERENCES TB_SGE_PROFESSOR (id_professor),

    CONSTRAINT FK_PLANEJAMENTO_DISCIPLINA
        FOREIGN KEY (id_disciplina)
        REFERENCES TB_SGE_DISCIPLINA (id_disciplina)
);

INSERT INTO TB_SGE_USUARIO (nm_usuario, nr_cpf, ds_email, tp_perfil, dt_nascimento) 
	VALUES (
    'Mariana Oliveira',
    '11111111111',
    'mariana@gmail.com',
    'S',
    '1990-01-01'
);
SELECT id_usuario, nm_usuario, nr_cpf
FROM TB_SGE_USUARIO
WHERE nr_cpf = '11111111111';

INSERT INTO TB_SGE_SECRETARIA(id_secretaria, ds_cargo, dt_contratacao, vl_salario)
VALUES(
    1,
    'Secretaria',
    '2026-12-05',
    4998.90
);