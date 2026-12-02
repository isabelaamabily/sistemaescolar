
const conteudo = document.getElementById('conteudo');

// ======================================
// FUNÇÕES GERAIS
// ======================================

function escaparHTML(valor) {
    return String(valor ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

async function requisicao(url, opcoes = {}) {
    const token = sessionStorage.getItem('token');

    const resposta = await fetch(url, {
        ...opcoes,
        headers: {
            ...(opcoes.headers || {}),
            ...(opcoes.body ? { 'Content-Type': 'application/json' } : {}),
            ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
    });

    const dados = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
        throw new Error(dados.erro || 'Não foi possível concluir a operação.');
    }

    return dados;
}

async function buscarDados(url) {
    return requisicao(url);
}

async function enviarDados(url, dados) {
    return requisicao(url, {
        method: 'POST',
        body: JSON.stringify(dados)
    });
}

function montarTabela(colunas, dados) {
    if (!Array.isArray(dados) || !dados.length) {
        return '<p>Nenhum registro encontrado.</p>';
    }

    return `
        <div class="tabela-responsiva">
            <table>
                <thead>
                    <tr>
                        ${colunas.map(c => `<th>${escaparHTML(c.titulo)}</th>`).join('')}
                    </tr>
                </thead>
                <tbody>
                    ${dados.map(item => `
                        <tr>
                            ${colunas.map(c => `
                                <td>${escaparHTML(item[c.campo])}</td>
                            `).join('')}
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

function mensagemForm(id, mensagem, tipo = 'erro') {
    const elemento = document.getElementById(id);

    if (elemento) {
        elemento.innerHTML = `
            <p class="mensagem-${tipo}">
                ${escaparHTML(mensagem)}
            </p>
        `;
    }
}

// ======================================
// CAMPOS DE PESSOAS
// ======================================

function camposPessoa() {
    return `
        <div class="grade-form">
            <label>
                Nome completo
                <input name="nome" required maxlength="100">
            </label>

            <label>
                Usuário de acesso
                <input name="login" required maxlength="100">
            </label>

            <label>
                Senha (mínimo 8 caracteres)
                <input name="senha" type="password" minlength="8" required>
            </label>

            <label>
                E-mail
                <input name="email" type="email" required maxlength="120">
            </label>

            <label>
                CPF (somente números)
                <input name="cpf" inputmode="numeric" maxlength="14" required>
            </label>

            <label>
                Data de nascimento
                <input name="nascimento" type="date" required>
            </label>

            <label>
                CEP (8 números)
                <input name="cep" inputmode="numeric" maxlength="9" required>
            </label>

            <label>
                Tipo de logradouro
                <select name="tipo_logradouro" required>
                    <option value="">Selecione</option>
                    <option value="R">Rua</option>
                    <option value="AV">Avenida</option>
                    <option value="AL">Alameda</option>
                    <option value="TR">Travessa</option>
                    <option value="RO">Rodovia</option>
                    <option value="ES">Estrada</option>
                </select>
            </label>

            <label>
                Logradouro
                <input name="logradouro" required maxlength="100">
            </label>

            <label>
                Bairro
                <input name="bairro" required maxlength="80">
            </label>

            <label>
                Número
                <input name="numero" required maxlength="6">
            </label>

            <label>
                Cidade
                <input name="cidade" required maxlength="100">
            </label>

            <label>
                Estado (UF)
                <input name="estado" required minlength="2" maxlength="2" placeholder="SC">
            </label>
        </div>
    `;
}

function formularioPessoa(tipo, camposExtras) {
    return `
        <form id="form-cadastro" class="form-cadastro">
            ${camposPessoa()}
            ${camposExtras}

            <button type="submit">Cadastrar ${tipo}</button>

            <div id="mensagem-cadastro" aria-live="polite"></div>
        </form>
    `;
}

// ======================================
// ALUNOS
// ======================================

async function telaAlunos() {
    const [alunos, secretarias] = await Promise.all([
        buscarDados('/api/alunos'),
        buscarDados('/api/secretarias')
    ]);

    conteudo.innerHTML = `
        <h2>Alunos</h2>

        ${formularioPessoa('aluno', `
            <div class="grade-form">
                <label>
                    Secretaria responsável
                    <select name="id_secretaria" required>
                        <option value="">Selecione</option>
                        ${secretarias.map(s => `
                            <option value="${s.id_secretaria}">
                                ${escaparHTML(s.nome)}
                            </option>
                        `).join('')}
                    </select>
                </label>

                <label>
                    Situação
                    <select name="situacao" required>
                        <option value="A">Ativo</option>
                        <option value="I">Inativo</option>
                        <option value="F">Formado</option>
                    </select>
                </label>
            </div>
        `)}

        <h3>Alunos cadastrados</h3>

        ${montarTabela([
            { campo: 'id_aluno', titulo: 'Código' },
            { campo: 'nome', titulo: 'Nome' },
            { campo: 'situacao', titulo: 'Situação' }
        ], alunos)}
    `;

    document.getElementById('form-cadastro')
        .addEventListener('submit', cadastrarAluno);
}

async function cadastrarAluno(evento) {
    evento.preventDefault();

    const dados = Object.fromEntries(
        new FormData(evento.currentTarget).entries()
    );

    try {
        const resultado = await enviarDados('/api/alunos', dados);
        await telaAlunos();

        mensagemForm(
            'mensagem-cadastro',
            resultado.mensagem || 'Aluno cadastrado com sucesso!',
            'sucesso'
        );
    } catch (erro) {
        mensagemForm('mensagem-cadastro', erro.message);
    }
}

// ======================================
// PROFESSORES
// ======================================

async function telaProfessores() {
    const [professores, secretarias] = await Promise.all([
        buscarDados('/api/professores'),
        buscarDados('/api/secretarias')
    ]);

    conteudo.innerHTML = `
        <h2>Professores</h2>

        ${formularioPessoa('professor', `
            <div class="grade-form">
                <label>
                    Secretaria responsável
                    <select name="id_secretaria" required>
                        <option value="">Selecione</option>
                        ${secretarias.map(s => `
                            <option value="${s.id_secretaria}">
                                ${escaparHTML(s.nome)}
                            </option>
                        `).join('')}
                    </select>
                </label>

                <label>
                    Titulação
                    <input name="titulacao" required maxlength="100">
                </label>

                <label>
                    Carga horária semanal
                    <input name="carga_horaria" type="number" min="1" step="1" required>
                </label>

                <label>
                    Salário
                    <input name="salario" type="number" min="0" step="0.01" required>
                </label>

                <label>
                    Data de contratação
                    <input name="data_contratacao" type="date" required>
                </label>
            </div>
        `)}

        <h3>Professores cadastrados</h3>

        ${montarTabela([
            { campo: 'id_professor', titulo: 'Código' },
            { campo: 'nome', titulo: 'Nome' },
            { campo: 'titulacao', titulo: 'Titulação' },
            { campo: 'carga_horaria', titulo: 'Carga horária' }
        ], professores)}
    `;

    document.getElementById('form-cadastro')
        .addEventListener('submit', cadastrarProfessor);
}

async function cadastrarProfessor(evento) {
    evento.preventDefault();

    const dados = Object.fromEntries(
        new FormData(evento.currentTarget).entries()
    );

    try {
        const resultado = await enviarDados('/api/professores', dados);
        await telaProfessores();

        mensagemForm(
            'mensagem-cadastro',
            resultado.mensagem || 'Professor cadastrado com sucesso!',
            'sucesso'
        );
    } catch (erro) {
        mensagemForm('mensagem-cadastro', erro.message);
    }
}

// ======================================
// SECRETARIAS
// ======================================

async function telaSecretarias() {
    const secretarias = await buscarDados('/api/secretarias');

    conteudo.innerHTML = `
        <h2>Secretarias</h2>

        ${formularioPessoa('secretaria', `
            <div class="grade-form">
                <label>
                    Cargo
                    <input name="cargo" required maxlength="50">
                </label>

                <label>
                    Data de contratação
                    <input name="data_contratacao" type="date" required>
                </label>

                <label>
                    Salário
                    <input name="salario" type="number" min="0" step="0.01" required>
                </label>
            </div>
        `)}

        <h3>Secretarias cadastradas</h3>

        ${montarTabela([
            { campo: 'id_secretaria', titulo: 'Código' },
            { campo: 'nome', titulo: 'Nome' },
            { campo: 'cargo', titulo: 'Cargo' }
        ], secretarias)}
    `;

    document.getElementById('form-cadastro')
        .addEventListener('submit', cadastrarSecretaria);
}

async function cadastrarSecretaria(evento) {
    evento.preventDefault();

    const dados = Object.fromEntries(
        new FormData(evento.currentTarget).entries()
    );

    try {
        const resultado = await enviarDados('/api/secretarias', dados);
        await telaSecretarias();

        mensagemForm(
            'mensagem-cadastro',
            resultado.mensagem || 'Secretaria cadastrada com sucesso!',
            'sucesso'
        );
    } catch (erro) {
        mensagemForm('mensagem-cadastro', erro.message);
    }
}

// ======================================
// DISCIPLINAS
// ======================================

async function telaDisciplinas() {
    const perfil = sessionStorage.getItem('perfil');
    const disciplinas = await buscarDados('/api/disciplinas');

    if (perfil === 'professor') {
        conteudo.innerHTML = `
            <h2>Minhas disciplinas</h2>

            ${montarTabela([
                { campo: 'id_disciplina', titulo: 'Código' },
                { campo: 'nm_disciplina', titulo: 'Disciplina' },
                { campo: 'ds_disciplina', titulo: 'Descrição' },
                { campo: 'nr_carga_horaria', titulo: 'Carga horária' }
            ], disciplinas)}
        `;
        return;
    }

    const [secretarias, cursos, professores] = await Promise.all([
        buscarDados('/api/secretarias'),
        buscarDados('/api/cursos'),
        buscarDados('/api/professores')
    ]);

    conteudo.innerHTML = `
        <h2>Disciplinas</h2>

        <form id="form-disciplina" class="form-cadastro">
            <div class="grade-form">
                <label>
                    Nome da disciplina
                    <input name="nome" required maxlength="100">
                </label>

                <label>
                    Descrição
                    <input name="descricao" required maxlength="200">
                </label>

                <label>
                    Carga horária
                    <input name="carga_horaria" type="number" min="1" required>
                </label>

                <label>
                    Secretaria responsável
                    <select name="id_secretaria" required>
                        <option value="">Selecione</option>
                        ${secretarias.map(s => `
                            <option value="${s.id_secretaria}">
                                ${escaparHTML(s.nome)}
                            </option>
                        `).join('')}
                    </select>
                </label>

                <label>
                    Curso
                    <select name="id_curso" required>
                        <option value="">Selecione</option>
                        ${cursos.map(c => `
                            <option value="${c.id_curso}">
                                ${escaparHTML(c.nm_curso)}
                            </option>
                        `).join('')}
                    </select>
                </label>

                <label>
                    Professor
                    <select name="id_professor" required>
                        <option value="">Selecione</option>
                        ${professores.map(p => `
                            <option value="${p.id_professor}">
                                ${escaparHTML(p.nome)}
                            </option>
                        `).join('')}
                    </select>
                </label>
            </div>

            <button type="submit">Cadastrar disciplina</button>
            <div id="mensagem-disciplina"></div>
        </form>

        <h3>Disciplinas cadastradas</h3>

        ${montarTabela([
            { campo: 'id_disciplina', titulo: 'Código' },
            { campo: 'nm_disciplina', titulo: 'Nome' },
            { campo: 'ds_disciplina', titulo: 'Descrição' },
            { campo: 'nr_carga_horaria', titulo: 'Carga horária' },
            { campo: 'professor', titulo: 'Professor' }
        ], disciplinas)}
    `;

    document.getElementById('form-disciplina')
        .addEventListener('submit', cadastrarDisciplina);
}

async function cadastrarDisciplina(evento) {
    evento.preventDefault();

    const dados = Object.fromEntries(
        new FormData(evento.currentTarget).entries()
    );

    try {
        const resultado = await enviarDados('/api/disciplinas', dados);
        await telaDisciplinas();

        mensagemForm(
            'mensagem-disciplina',
            resultado.mensagem || 'Disciplina cadastrada com sucesso!',
            'sucesso'
        );
    } catch (erro) {
        mensagemForm('mensagem-disciplina', erro.message);
    }
}

// ======================================
// CURSOS
// ======================================

async function telaCursos() {
    const cursos = await buscarDados('/api/cursos');
    const perfil = sessionStorage.getItem('perfil');

    conteudo.innerHTML = `
        <h2>Cursos</h2>

        ${perfil !== 'professor' ? `
            <form id="form-curso" class="form-cadastro">
                <div class="grade-form">
                    <label>
                        Nome
                        <input name="nome" required maxlength="50">
                    </label>

                    <label>
                        Descrição
                        <input name="descricao" required maxlength="120">
                    </label>

                    <label>
                        Carga horária
                        <input name="carga_horaria" type="number" min="1" step="1" required>
                    </label>

                    <label>
                        Data de início
                        <input name="data_inicio" type="date" required>
                    </label>

                    <label>
                        Situação
                        <select name="situacao">
                            <option value="A">Ativo</option>
                            <option value="I">Inativo</option>
                        </select>
                    </label>
                </div>

                <button type="submit">Cadastrar curso</button>
                <div id="mensagem-curso"></div>
            </form>
        ` : ''}

        <h3>Cursos cadastrados</h3>

        ${montarTabela([
            { campo: 'id_curso', titulo: 'Código' },
            { campo: 'nm_curso', titulo: 'Nome' },
            { campo: 'ds_curso', titulo: 'Descrição' },
            { campo: 'vl_carga_horaria', titulo: 'Carga horária' },
            { campo: 'dt_inicio', titulo: 'Data de início' },
            { campo: 'st_curso', titulo: 'Situação' }
        ], cursos)}
    `;

    const form = document.getElementById('form-curso');

    if (form) {
        form.addEventListener('submit', async evento => {
            evento.preventDefault();

            const dados = Object.fromEntries(
                new FormData(evento.currentTarget).entries()
            );

            try {
                const resultado = await enviarDados('/api/cursos', dados);
                await telaCursos();

                mensagemForm(
                    'mensagem-curso',
                    resultado.mensagem || 'Curso cadastrado com sucesso!',
                    'sucesso'
                );
            } catch (erro) {
                mensagemForm('mensagem-curso', erro.message);
            }
        });
    }
}

// ======================================
// AVALIAÇÕES
// ======================================

async function telaAvaliacoes() {
    const perfil = sessionStorage.getItem('perfil');

    const [disciplinas, avaliacoes] = await Promise.all([
        buscarDados('/api/disciplinas'),
        buscarDados('/api/avaliacoes')
    ]);

    const professores = perfil === 'admin'
        ? await buscarDados('/api/professores')
        : [];

    conteudo.innerHTML = `
        <h2>${perfil === 'professor' ? 'Minhas avaliações' : 'Avaliações'}</h2>

        <form id="form-avaliacao" class="form-cadastro">
            ${perfil === 'admin' ? `
                <label>
                    Professor
                    <select id="id-professor" required>
                        <option value="">Selecione</option>
                        ${professores.map(p => `
                            <option value="${p.id_professor}">
                                ${escaparHTML(p.nome)}
                            </option>
                        `).join('')}
                    </select>
                </label>
            ` : ''}

            <label>
                Disciplina
                <select id="id-disciplina" required>
                    <option value="">Selecione</option>
                    ${disciplinas.map(d => `
                        <option value="${d.id_disciplina}">
                            ${escaparHTML(d.nm_disciplina)}
                        </option>
                    `).join('')}
                </select>
            </label>

            <label>
                Nome
                <input id="nome-avaliacao" maxlength="50" required>
            </label>

            <label>
                Descrição
                <textarea id="descricao-avaliacao" maxlength="150" required></textarea>
            </label>

            <label>
                Data
                <input id="data-avaliacao" type="date" required>
            </label>

            <button type="submit">Cadastrar avaliação</button>
            <div id="mensagem-avaliacao"></div>
        </form>

        <h3>Avaliações cadastradas</h3>

        ${montarTabela([
            { campo: 'id_avaliacao', titulo: 'Código' },
            { campo: 'nm_avaliacao', titulo: 'Avaliação' },
            { campo: 'nm_disciplina', titulo: 'Disciplina' },
            { campo: 'professor', titulo: 'Professor' },
            { campo: 'dt_avaliacao', titulo: 'Data' }
        ], avaliacoes)}
    `;

    document.getElementById('form-avaliacao')
        .addEventListener('submit', async evento => {
            evento.preventDefault();

            const dados = {
                id_disciplina: document.getElementById('id-disciplina').value,
                nome: document.getElementById('nome-avaliacao').value.trim(),
                descricao: document.getElementById('descricao-avaliacao').value.trim(),
                data: document.getElementById('data-avaliacao').value
            };

            if (perfil === 'admin') {
                dados.id_professor = document.getElementById('id-professor').value;
            }

            try {
                const resultado = await requisicao('/api/avaliacoes', {
                    method: 'POST',
                    body: JSON.stringify(dados)
                });

                await telaAvaliacoes();

                mensagemForm(
                    'mensagem-avaliacao',
                    resultado.mensagem || 'Avaliação cadastrada com sucesso!',
                    'sucesso'
                );
            } catch (erro) {
                mensagemForm('mensagem-avaliacao', erro.message);
            }
        });
}

// ======================================
// NOTAS
// ======================================

async function telaNotas() {
    const perfil = sessionStorage.getItem('perfil');
    const notas = await buscarDados('/api/notas');

    let alunos = [];
    let avaliacoes = [];

    if (perfil === 'admin' || perfil === 'professor') {
        [alunos, avaliacoes] = await Promise.all([
            buscarDados('/api/notas/alunos-disponiveis'),
            buscarDados('/api/avaliacoes')
        ]);
    }

    conteudo.innerHTML = `
        <h2>${perfil === 'aluno' ? 'Minhas notas' : 'Lançamento e consulta de notas'}</h2>

        ${perfil === 'admin' || perfil === 'professor' ? `
            <p class="aviso">
                A lista apresenta alunos ativos com matrícula ativa em uma turma.
                A associação específica entre turma e disciplina ainda precisa ser validada no banco.
            </p>

            <form id="form-nota" class="form-cadastro">
                <div class="grade-form">
                    <label>
                        Aluno
                        <select id="id-aluno" required>
                            <option value="">Selecione</option>
                            ${alunos.map(a => `
                                <option value="${a.id_aluno}">
                                    ${escaparHTML(a.nome)}
                                </option>
                            `).join('')}
                        </select>
                    </label>

                    <label>
                        Avaliação
                        <select id="id-avaliacao" required>
                            <option value="">Selecione</option>
                            ${avaliacoes.map(a => `
                                <option value="${a.id_avaliacao}">
                                    ${escaparHTML(a.nm_avaliacao)} - ${escaparHTML(a.nm_disciplina)}
                                </option>
                            `).join('')}
                        </select>
                    </label>

                    <label>
                        Nota (0 a 10)
                        <input
                            type="number"
                            id="valor-nota"
                            min="0"
                            max="10"
                            step="0.01"
                            required
                        >
                    </label>
                </div>

                <button type="submit">Registrar nota</button>
                <div id="mensagem-nota"></div>
            </form>
        ` : ''}

        <h3>Notas registradas</h3>

        ${montarTabela([
            { campo: 'aluno', titulo: 'Aluno' },
            { campo: 'disciplina', titulo: 'Disciplina' },
            { campo: 'avaliacao', titulo: 'Avaliação' },
            { campo: 'vl_nota', titulo: 'Nota' },
            { campo: 'dt_registro', titulo: 'Data' }
        ], notas)}
    `;

    const form = document.getElementById('form-nota');

    if (form) {
        form.addEventListener('submit', async evento => {
            evento.preventDefault();

            const dados = {
                id_aluno: document.getElementById('id-aluno').value,
                id_avaliacao: document.getElementById('id-avaliacao').value,
                nota: document.getElementById('valor-nota').value
            };

            try {
                const resultado = await requisicao('/api/notas', {
                    method: 'POST',
                    body: JSON.stringify(dados)
                });

                await telaNotas();

                mensagemForm(
                    'mensagem-nota',
                    resultado.mensagem || 'Nota registrada com sucesso!',
                    'sucesso'
                );
            } catch (erro) {
                mensagemForm('mensagem-nota', erro.message);
            }
        });
    }
}

// ======================================
// BOLETIM
// ======================================

async function telaBoletim() {
    const notas = await buscarDados('/api/perfil/boletim');

    conteudo.innerHTML = `
        <h2>Meu boletim</h2>

        ${montarTabela([
            { campo: 'disciplina', titulo: 'Disciplina' },
            { campo: 'avaliacao', titulo: 'Avaliação' },
            { campo: 'nota', titulo: 'Nota' },
            { campo: 'dt_avaliacao', titulo: 'Data' }
        ], notas)}
    `;
}

// ======================================
// PERFIL
// ======================================

async function telaPerfil() {
    const usuario = await buscarDados('/api/perfil');

    conteudo.innerHTML = `
        <h2>Meus dados</h2>

        ${montarTabela([
            { campo: 'nome', titulo: 'Nome' },
            { campo: 'email', titulo: 'E-mail' },
            { campo: 'dt_nascimento', titulo: 'Nascimento' },
            { campo: 'nr_cpf', titulo: 'CPF' },
            { campo: 'nm_logradouro', titulo: 'Logradouro' },
            { campo: 'nr_residencia', titulo: 'Número' },
            { campo: 'nm_bairro', titulo: 'Bairro' },
            { campo: 'nm_cidade', titulo: 'Cidade' },
            { campo: 'sg_estado', titulo: 'UF' }
        ], [usuario])}
    `;
}

// ======================================
// ALTERAR SENHA
// ======================================

function telaSenha() {
    conteudo.innerHTML = `
        <h2>Alterar minha senha</h2>

        <form id="form-senha" class="form-cadastro">
            <label>
                Senha atual
                <input type="password" name="senha_atual" required>
            </label>

            <label>
                Nova senha
                <input type="password" name="nova_senha" minlength="8" required>
            </label>

            <button type="submit">Alterar senha</button>
            <div id="mensagem-senha"></div>
        </form>
    `;

    document.getElementById('form-senha')
        .addEventListener('submit', async evento => {
            evento.preventDefault();

            try {
                const resultado = await requisicao('/api/login/senha', {
                    method: 'PUT',
                    body: JSON.stringify(
                        Object.fromEntries(new FormData(evento.currentTarget).entries())
                    )
                });

                evento.currentTarget.reset();

                mensagemForm(
                    'mensagem-senha',
                    resultado.mensagem || 'Senha alterada com sucesso!',
                    'sucesso'
                );
            } catch (erro) {
                mensagemForm('mensagem-senha', erro.message);
            }
        });
}

// ======================================
// USUÁRIOS
// ======================================

async function telaUsuarios() {
    const usuarios = await buscarDados('/api/usuarios');

    conteudo.innerHTML = `
        <h2>Gerenciamento de usuários</h2>

        <p>
            Edite os dados pessoais, endereço e informações específicas de cada perfil.
        </p>

        <div class="tabela-responsiva">
            <table>
                <thead>
                    <tr>
                        <th>Nome</th>
                        <th>Login</th>
                        <th>E-mail</th>
                        <th>Perfil</th>
                        <th>Ações</th>
                    </tr>
                </thead>

                <tbody>
                    ${usuarios.map(u => `
                        <tr>
                            <td>${escaparHTML(u.nm_usuario)}</td>
                            <td>${escaparHTML(u.ds_login)}</td>
                            <td>${escaparHTML(u.ds_email)}</td>
                            <td>${escaparHTML(u.perfil)}</td>
                            <td>
                                <button onclick="editarUsuario(${Number(u.id_usuario)})">
                                    Editar
                                </button>

                                <button
                                    class="botao-secundario"
                                    onclick="redefinirSenhaUsuario(${Number(u.id_usuario)})"
                                >
                                    Redefinir senha
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>

        <div id="edicao-usuario"></div>
    `;
}

async function editarUsuario(id) {
    try {
        const [usuario, secretarias] = await Promise.all([
            buscarDados(`/api/usuarios/${id}`),
            buscarDados('/api/secretarias')
        ]);

        const opcoesSecretaria = selecionada => secretarias.map(s => `
            <option
                value="${s.id_secretaria}"
                ${Number(s.id_secretaria) === Number(selecionada) ? 'selected' : ''}
            >
                ${escaparHTML(s.nome)}
            </option>
        `).join('');

        let extras = '';

        if (usuario.tp_perfil === 'A') {
            extras = `
                <label>
                    Secretaria
                    <select name="id_secretaria" required>
                        ${opcoesSecretaria(usuario.secretaria_aluno)}
                    </select>
                </label>

                <label>
                    Situação
                    <select name="situacao">
                        <option value="A" ${usuario.st_aluno === 'A' ? 'selected' : ''}>Ativo</option>
                        <option value="I" ${usuario.st_aluno === 'I' ? 'selected' : ''}>Inativo</option>
                        <option value="F" ${usuario.st_aluno === 'F' ? 'selected' : ''}>Formado</option>
                    </select>
                </label>
            `;
        }

        if (usuario.tp_perfil === 'P') {
            extras = `
                <label>
                    Secretaria
                    <select name="id_secretaria" required>
                        ${opcoesSecretaria(usuario.secretaria_professor)}
                    </select>
                </label>

                <label>
                    Titulação
                    <input name="titulacao" required value="${escaparHTML(usuario.ds_titulacao)}">
                </label>

                <label>
                    Carga horária
                    <input
                        name="carga_horaria"
                        type="number"
                        min="1"
                        required
                        value="${usuario.nr_carga_horaria}"
                    >
                </label>

                <label>
                    Salário
                    <input
                        name="salario"
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        value="${usuario.vl_salario}"
                    >
                </label>

                <label>
                    Contratação
                    <input
                        name="data_contratacao"
                        type="date"
                        required
                        value="${String(usuario.contratacao_professor).slice(0, 10)}"
                    >
                </label>
            `;
        }

        if (usuario.tp_perfil === 'S') {
            extras = `
                <label>
                    Cargo
                    <input name="cargo" required value="${escaparHTML(usuario.ds_cargo)}">
                </label>

                <label>
                    Contratação
                    <input
                        name="data_contratacao"
                        type="date"
                        required
                        value="${String(usuario.contratacao_secretaria).slice(0, 10)}"
                    >
                </label>

                <label>
                    Salário
                    <input
                        name="salario"
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        value="${usuario.salario_secretaria}"
                    >
                </label>
            `;
        }

        document.getElementById('edicao-usuario').innerHTML = `
            <h3>Editar ${escaparHTML(usuario.nm_usuario)}</h3>

            <form id="form-editar-usuario" class="form-cadastro">
                <div class="grade-form">
                    <label>
                        Nome
                        <input name="nome" required value="${escaparHTML(usuario.nm_usuario)}">
                    </label>

                    <label>
                        Login
                        <input name="login" required value="${escaparHTML(usuario.ds_login)}">
                    </label>

                    <label>
                        E-mail
                        <input name="email" type="email" required value="${escaparHTML(usuario.ds_email)}">
                    </label>

                    <label>
                        CPF
                        <input name="cpf" required value="${escaparHTML(usuario.nr_cpf)}">
                    </label>

                    <label>
                        Nascimento
                        <input
                            name="nascimento"
                            type="date"
                            required
                            value="${String(usuario.dt_nascimento).slice(0, 10)}"
                        >
                    </label>

                    <label>
                        CEP
                        <input name="cep" required value="${escaparHTML(usuario.nr_cep)}">
                    </label>

                    <label>
                        Tipo de logradouro
                        <input name="tipo_logradouro" required value="${escaparHTML(usuario.tp_logradouro)}">
                    </label>

                    <label>
                        Logradouro
                        <input name="logradouro" required value="${escaparHTML(usuario.nm_logradouro)}">
                    </label>

                    <label>
                        Bairro
                        <input name="bairro" required value="${escaparHTML(usuario.nm_bairro)}">
                    </label>

                    <label>
                        Número
                        <input name="numero" required value="${escaparHTML(usuario.nr_residencia)}">
                    </label>

                    <label>
                        Cidade
                        <input name="cidade" required value="${escaparHTML(usuario.nm_cidade)}">
                    </label>

                    <label>
                        UF
                        <input
                            name="estado"
                            maxlength="2"
                            required
                            value="${escaparHTML(usuario.sg_estado)}"
                        >
                    </label>

                    ${extras}
                </div>

                <button type="submit">Salvar alterações</button>
                <div id="mensagem-edicao"></div>
            </form>
        `;

        document.getElementById('form-editar-usuario')
            .addEventListener('submit', async evento => {
                evento.preventDefault();

                try {
                    const resultado = await requisicao(`/api/usuarios/${id}`, {
                        method: 'PUT',
                        body: JSON.stringify(
                            Object.fromEntries(new FormData(evento.currentTarget).entries())
                        )
                    });

                    await telaUsuarios();

                    alert(resultado.mensagem || 'Usuário atualizado com sucesso!');
                } catch (erro) {
                    mensagemForm('mensagem-edicao', erro.message);
                }
            });

    } catch (erro) {
        alert(erro.message);
    }
}

async function redefinirSenhaUsuario(id) {
    const nova_senha = prompt('Nova senha (mínimo 8 caracteres):');

    if (nova_senha === null) return;

    if (nova_senha.length < 8) {
        alert('A senha precisa ter pelo menos 8 caracteres.');
        return;
    }

    try {
        const resultado = await requisicao(`/api/usuarios/${id}/senha`, {
            method: 'PUT',
            body: JSON.stringify({ nova_senha })
        });

        alert(resultado.mensagem || 'Senha redefinida com sucesso!');

    } catch (erro) {
        alert(erro.message);
    }
}

// ======================================
// NAVEGAÇÃO
// ======================================

async function mostrarTela(tela) {
    conteudo.innerHTML = '<p>Carregando informações...</p>';

    try {
        const telas = {
            alunos: telaAlunos,
            professores: telaProfessores,
            disciplinas: telaDisciplinas,
            avaliacoes: telaAvaliacoes,
            notas: telaNotas,
            boletim: telaBoletim,
            secretarias: telaSecretarias,
            cursos: telaCursos,
            usuarios: telaUsuarios,
            perfil: telaPerfil,
            senha: telaSenha
        };

        if (telas[tela]) {
            await telas[tela]();
        } else {
            conteudo.innerHTML = '<p>Selecione uma opção.</p>';
        }

    } catch (erro) {
        conteudo.innerHTML = `
            <p class="mensagem-erro">${escaparHTML(erro.message)}</p>
        `;
    }
}

// ======================================
// MENUS
// ======================================

function mostrarMenus(perfil) {
    ['administrador', 'secretaria', 'professor', 'aluno'].forEach(nome => {
        const elemento = document.getElementById(`menu-${nome}`);

        if (elemento) {
            elemento.style.display =
                (nome === 'administrador' ? perfil === 'admin' : perfil === nome)
                    ? 'flex'
                    : 'none';
        }
    });
}

// ======================================
// LOGIN
// ======================================

const formularioLogin = document.getElementById('form-login');

if (formularioLogin) {
    formularioLogin.addEventListener('submit', async evento => {
        evento.preventDefault();

        const login = document.getElementById('login').value.trim();
        const senha = document.getElementById('senha').value;

        const mensagem = document.getElementById('mensagem-login');
        const botao = document.getElementById('botao-login');

        mensagem.textContent = '';
        botao.disabled = true;
        botao.textContent = 'Verificando...';

        try {
            const dados = await requisicao('/api/login', {
                method: 'POST',
                body: JSON.stringify({ login, senha })
            });

            sessionStorage.setItem('token', dados.token);
            sessionStorage.setItem('perfil', dados.perfil);
            sessionStorage.setItem('id_usuario', dados.id_usuario || '');

            document.getElementById('tela-login').style.display = 'none';
            document.getElementById('area-sistema').style.display = 'block';

            document.getElementById('usuario-logado').textContent =
                `Usuário: ${dados.nome} | Perfil: ${dados.perfil}`;

            mostrarMenus(dados.perfil);

            conteudo.innerHTML = `
                <div class="mensagem-inicial">
                    <h2>Bem-vindo(a), ${escaparHTML(dados.nome)}!</h2>
                    <p>Selecione uma opção no menu para começar.</p>
                </div>
            `;

        } catch (erro) {
            mensagem.textContent = erro.message;

        } finally {
            botao.disabled = false;
            botao.textContent = 'Entrar';
        }
    });
}

// ======================================
// SAIR DO SISTEMA
// ======================================

function sairSistema() {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('perfil');
    sessionStorage.removeItem('id_usuario');

    document.getElementById('area-sistema').style.display = 'none';
    document.getElementById('tela-login').style.display = 'flex';

    document.getElementById('form-login').reset();
    document.getElementById('mensagem-login').textContent = '';
}

// ======================================
// RESTAURAR SESSÃO
// ======================================

async function restaurarSessao() {
    const token = sessionStorage.getItem('token');

    if (!token) return;

    try {
        const dados = await buscarDados('/api/login/me');

        document.getElementById('tela-login').style.display = 'none';
        document.getElementById('area-sistema').style.display = 'block';

        document.getElementById('usuario-logado').textContent =
            `Usuário: ${dados.nome} | Perfil: ${dados.perfil}`;

        sessionStorage.setItem('perfil', dados.perfil);
        sessionStorage.setItem('id_usuario', dados.id_usuario || '');

        mostrarMenus(dados.perfil);

        conteudo.innerHTML = `
            <div class="mensagem-inicial">
                <h2>Bem-vindo(a), ${escaparHTML(dados.nome)}!</h2>
                <p>Selecione uma opção no menu para começar.</p>
            </div>
        `;

    } catch (erro) {
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('perfil');
        sessionStorage.removeItem('id_usuario');

        document.getElementById('area-sistema').style.display = 'none';
        document.getElementById('tela-login').style.display = 'flex';
    }
}

restaurarSessao();
