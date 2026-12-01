
const conteudo = document.getElementById('conteudo');

function escaparHTML(valor) {
    return String(valor ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

async function buscarDados(url) {
    const resposta = await fetch(url);
    const dados = await resposta.json();

    if (!resposta.ok) {
        throw new Error(dados.erro || 'Erro ao carregar informações.');
    }

    return dados;
}

async function enviarDados(url, dados) {
    const resposta = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(dados)
    });

    const resultado = await resposta.json();

    if (!resposta.ok) {
        throw new Error(resultado.erro || 'Erro ao salvar informações.');
    }

    return resultado;
}

function montarTabela(colunas, dados) {
    if (!dados.length) {
        return '<p>Nenhum registro encontrado.</p>';
    }

    return `
        <table>
            <thead>
                <tr>
                    ${colunas.map(coluna => `
                        <th>${escaparHTML(coluna.titulo)}</th>
                    `).join('')}
                </tr>
            </thead>
            <tbody>
                ${dados.map(item => `
                    <tr>
                        ${colunas.map(coluna => `
                            <td>${escaparHTML(item[coluna.campo])}</td>
                        `).join('')}
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

function mostrarMensagem(mensagem, tipo = 'erro') {
    conteudo.innerHTML = `
        <p class="mensagem-${tipo}">
            ${escaparHTML(mensagem)}
        </p>
    `;
}

// ALUNOS
async function telaAlunos() {
    const alunos = await buscarDados('/api/alunos');

    conteudo.innerHTML = `
        <h2>Alunos</h2>
        ${montarTabela([
            { campo: 'id_aluno', titulo: 'Código' },
            { campo: 'nome', titulo: 'Nome' },
            { campo: 'situacao', titulo: 'Situação' }
        ], alunos)}
    `;
}

// PROFESSORES
async function telaProfessores() {
    const professores = await buscarDados('/api/professores');

    conteudo.innerHTML = `
        <h2>Professores</h2>
        ${montarTabela([
            { campo: 'id_professor', titulo: 'Código' },
            { campo: 'nome', titulo: 'Nome' },
            { campo: 'titulacao', titulo: 'Titulação' },
            { campo: 'carga_horaria', titulo: 'Carga horária' }
        ], professores)}
    `;
}

// DISCIPLINAS
async function telaDisciplinas() {
    const disciplinas = await buscarDados('/api/disciplinas');

    conteudo.innerHTML = `
        <h2>Disciplinas</h2>
        ${montarTabela([
            { campo: 'id_disciplina', titulo: 'Código' },
            { campo: 'nm_disciplina', titulo: 'Nome' },
            { campo: 'ds_disciplina', titulo: 'Descrição' },
            { campo: 'nr_carga_horaria', titulo: 'Carga horária' },
            { campo: 'professor', titulo: 'Professor' }
        ], disciplinas)}
    `;
}

// AVALIAÇÕES
async function telaAvaliacoes() {
    const avaliacoes = await buscarDados('/api/avaliacoes');
    const professores = await buscarDados('/api/professores');

    conteudo.innerHTML = `
        <h2>Avaliações</h2>

        <form id="form-avaliacao">
            <label>Professor</label>
            <select id="id-professor" required>
                <option value="">Selecione</option>
                ${professores.map(p => `
                    <option value="${p.id_professor}">
                        ${escaparHTML(p.nome)}
                    </option>
                `).join('')}
            </select>

            <label>Nome da avaliação</label>
            <input type="text" id="nome-avaliacao" required>

            <label>Descrição</label>
            <textarea id="descricao-avaliacao"></textarea>

            <label>Data</label>
            <input type="date" id="data-avaliacao" required>

            <button type="submit">Cadastrar avaliação</button>
        </form>

        <div id="mensagem-avaliacao"></div>

        <h2>Avaliações cadastradas</h2>

        ${montarTabela([
            { campo: 'id_avaliacao', titulo: 'Código' },
            { campo: 'nm_avaliacao', titulo: 'Avaliação' },
            { campo: 'professor', titulo: 'Professor' },
            { campo: 'dt_avaliacao', titulo: 'Data' }
        ], avaliacoes)}
    `;

    document.getElementById('form-avaliacao')
        .addEventListener('submit', cadastrarAvaliacao);
}

async function cadastrarAvaliacao(evento) {
    evento.preventDefault();

    try {
        await enviarDados('/api/avaliacoes', {
            id_professor: document.getElementById('id-professor').value,
            nome: document.getElementById('nome-avaliacao').value,
            descricao: document.getElementById('descricao-avaliacao').value,
            data: document.getElementById('data-avaliacao').value
        });

        await telaAvaliacoes();

    } catch (erro) {
        document.getElementById('mensagem-avaliacao').innerHTML = `
            <p class="mensagem-erro">${escaparHTML(erro.message)}</p>
        `;
    }
}

// NOTAS
async function telaNotas() {
    const [notas, avaliacoes] = await Promise.all([
        buscarDados('/api/notas'),
        buscarDados('/api/avaliacoes')
    ]);

    conteudo.innerHTML = `
        <h2>Lançamento de notas</h2>

        <form id="form-nota">
            <label>Avaliação</label>
            <select id="id-avaliacao" required>
                <option value="">Selecione uma avaliação</option>
                ${avaliacoes.map(a => `
                    <option value="${a.id_avaliacao}">
                        ${escaparHTML(a.nm_avaliacao)}
                    </option>
                `).join('')}
            </select>

            <label>Nota (0 a 10)</label>
            <input
                type="number"
                id="valor-nota"
                min="0"
                max="10"
                step="0.01"
                required
            >

            <button type="submit">Registrar nota</button>
        </form>

        <div id="mensagem-nota"></div>

        <h2>Notas cadastradas</h2>

        ${montarTabela([
            { campo: 'id_nota', titulo: 'Código' },
            { campo: 'avaliacao', titulo: 'Avaliação' },
            { campo: 'vl_nota', titulo: 'Nota' },
            { campo: 'dt_registro', titulo: 'Data do registro' }
        ], notas)}
    `;

    document.getElementById('form-nota')
        .addEventListener('submit', cadastrarNota);
}

async function cadastrarNota(evento) {
    evento.preventDefault();

    try {
        await enviarDados('/api/notas', {
            id_avaliacao: document.getElementById('id-avaliacao').value,
            nota: document.getElementById('valor-nota').value
        });

        await telaNotas();

    } catch (erro) {
        document.getElementById('mensagem-nota').innerHTML = `
            <p class="mensagem-erro">${escaparHTML(erro.message)}</p>
        `;
    }
}

// BOLETIM
function telaBoletim() {
    conteudo.innerHTML = `
        <h2>Boletim Escolar</h2>
        <p>
            O boletim individual depende do vínculo entre as notas
            e os alunos. A estrutura atual do banco não permite
            identificar a qual aluno pertence cada nota.
        </p>
    `;
}

// NAVEGAÇÃO
async function mostrarTela(tela) {
    conteudo.innerHTML = '<p>Carregando informações...</p>';

    try {
        switch (tela) {
            case 'alunos':
                await telaAlunos();
                break;

            case 'professores':
                await telaProfessores();
                break;

            case 'disciplinas':
                await telaDisciplinas();
                break;

            case 'avaliacoes':
                await telaAvaliacoes();
                break;

            case 'notas':
                await telaNotas();
                break;

            case 'boletim':
                telaBoletim();
                break;

            default:
                conteudo.innerHTML = '<p>Selecione uma opção.</p>';
        }
    } catch (erro) {
        mostrarMensagem(erro.message);
    }
}
