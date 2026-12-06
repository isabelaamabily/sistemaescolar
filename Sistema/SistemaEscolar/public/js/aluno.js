// Protege os textos recebidos da API antes de inseri-los no HTML.
function esc(valor) {
    return String(valor ?? '').replace(/[&<>"']/g, caractere => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[caractere]));
}
// Recupera a sessão e impede o acesso de usuários que não sejam alunos.
let usuario = JSON.parse(sessionStorage.getItem('usuario') || 'null');
if (!token() || !usuario || usuario.perfil !== 'ALUNO') {
    sair();
    throw new Error('Acesso restrito à área do aluno.');
}
// O nome exibido vem do cadastro oficial, nunca de um apelido salvo no navegador.
const nomeUsuario = document.getElementById('nomeUsuario');
nomeUsuario.textContent = usuario.nome || 'Aluno';
// Elementos e estado da navegação.
const area = document.getElementById('conteudo');
const titulo = document.getElementById('titulo');
let view = 'inicio';
let dados = null;
let carregando = false;
// Atualiza o destaque do menu e abre a tela selecionada.
document.querySelectorAll('#nav button').forEach(botao => {
    botao.addEventListener('click', () => {
        view = botao.dataset.view;
        document.querySelectorAll('#nav button').forEach(item => {
            item.classList.toggle('active', item === botao);
        });
        render();
    });
});
// Formata uma data sem alterar o dia por causa do fuso horário.
function dataBR(valor) {
    const data = String(valor ?? '').slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(data) ? data.split('-').reverse().join('/') : data;
}
// Busca os dados do aluno uma única vez e atualiza o nome com o cadastro do banco.
async function carregarDados() {
    if (dados) return dados;
    const resposta = await api('/aluno/painel');
    if (!resposta || !resposta.dados || !Array.isArray(resposta.boletim) || !Array.isArray(resposta.avaliacoes)) {
        throw new Error('O servidor retornou dados incompletos para o painel do aluno.');
    }
    dados = resposta;
    usuario = { ...usuario, nome: resposta.dados.nome || usuario.nome };
    sessionStorage.setItem('usuario', JSON.stringify(usuario));
    nomeUsuario.textContent = usuario.nome || 'Aluno';
    return dados;
}
// Monta o conteúdo da tela inicial.
function renderInicio() {
    const disciplinasComMedia = dados.boletim.filter(item => item.media !== null && item.media !== undefined);
    const mediaGeral = disciplinasComMedia.length
        ? disciplinasComMedia.reduce((soma, item) => soma + Number(item.media), 0) / disciplinasComMedia.length
        : 0;
    const frequencia = dados.frequencia || {};
    area.innerHTML = `
        <div class="grid">
            <div class="stat">Média geral<strong>${mediaGeral.toFixed(2)}</strong></div>
            <div class="stat">Disciplinas<strong>${dados.boletim.length}</strong></div>
            <div class="stat">Avaliações futuras<strong>${dados.avaliacoes.length}</strong></div>
            <div class="stat">Presenças<strong>${Number(frequencia.presentes || 0)}</strong></div>
        </div>
        <div class="panel">
            <h2>Olá, ${esc(dados.dados.nome || usuario.nome)}!</h2>
            <p class="muted">Acompanhe suas notas, frequência e próximos compromissos escolares.</p>
        </div>`;
}
// Monta o boletim com as médias e avaliações lançadas por disciplina.
function renderBoletim() {
    const linhas = dados.boletim.map(item => `
        <tr>
            <td>${esc(item.disciplina)}</td>
            <td>${Number(item.avaliacoes || 0)}</td>
            <td>${item.media === null || item.media === undefined ? 'Pendente' : Number(item.media).toFixed(2)}</td>
        </tr>`).join('');
    const atencao = [...dados.boletim]
        .filter(item => item.media !== null && item.media !== undefined)
        .sort((a, b) => Number(a.media) - Number(b.media));
    area.innerHTML = `
        <div class="panel">
            <h2>Notas e médias por disciplina</h2>
            <div style="overflow:auto">
                <table>
                    <thead><tr><th>Disciplina</th><th>Avaliações lançadas</th><th>Média</th></tr></thead>
                    <tbody>${linhas || '<tr><td colspan="3">Nenhuma disciplina vinculada à matrícula.</td></tr>'}</tbody>
                </table>
            </div>
        </div>
        <div class="panel">
            <h2>Disciplinas que precisam de mais atenção</h2>
            ${atencao.length ? atencao.map(item => `<p>${esc(item.disciplina)} — média ${Number(item.media).toFixed(2)}</p>`).join('') : '<p class="muted">Ainda não existem notas suficientes para gerar o comparativo.</p>'}
        </div>`;
}
// Monta os indicadores de frequência e o percentual de presença.
function renderFrequencia() {
    const frequencia = dados.frequencia || {};
    const total = Number(frequencia.total || 0);
    const presentes = Number(frequencia.presentes || 0);
    const percentual = total ? Math.min(100, (presentes / total) * 100) : 0;
    area.innerHTML = `
        <div class="grid">
            <div class="stat">Aulas registradas<strong>${total}</strong></div>
            <div class="stat">Presenças<strong>${presentes}</strong></div>
            <div class="stat">Ausências<strong>${Number(frequencia.ausentes || 0)}</strong></div>
            <div class="stat">Justificadas<strong>${Number(frequencia.justificadas || 0)}</strong></div>
        </div>
        <div class="panel">
            <h2>Percentual de presença</h2>
            <strong>${percentual.toFixed(1)}%</strong>
            <div role="progressbar" aria-valuenow="${percentual.toFixed(1)}" aria-valuemin="0" aria-valuemax="100" style="height:12px;background:#eaf2ef;border-radius:8px;margin-top:10px;overflow:hidden">
                <div style="height:12px;width:${percentual}%;background:#168b78;border-radius:8px"></div>
            </div>
        </div>`;
}
// Monta a lista de avaliações futuras.
function renderAvaliacoes() {
    const lista = dados.avaliacoes.map(item => `
        <p><b>${esc(item.titulo)}</b> — ${esc(item.disciplina)} — ${esc(dataBR(item.data_avaliacao))}</p>`).join('');
    area.innerHTML = `<div class="panel"><h2>Próximas avaliações</h2>${lista || '<p class="muted">Nenhuma avaliação futura cadastrada.</p>'}</div>`;
}
// Mostra os dados cadastrais retornados pelo banco de dados.
function renderCadastro() {
    const aluno = dados.dados || {};
    area.innerHTML = `
        <div class="panel">
            <h2>Dados pessoais</h2>
            <p><b>Nome:</b> ${esc(aluno.nome)}</p>
            <p><b>CPF:</b> ${esc(aluno.cpf)}</p>
            <p><b>E-mail:</b> ${esc(aluno.email || 'Não informado')}</p>
            <p><b>Matrícula:</b> ${esc(aluno.matricula)}</p>
            <p><b>Situação:</b> ${esc(aluno.status)}</p>
        </div>`;
}
// Carrega e renderiza a aba atual; erros de qualquer clique são tratados aqui.
async function render() {
    const titulos = {
        inicio: 'Meu desempenho',
        boletim: 'Meu boletim',
        frequencia: 'Minha frequência',
        avaliacoes: 'Avaliações futuras',
        cadastro: 'Meus dados cadastrais'
    };
    titulo.textContent = titulos[view] || titulos.inicio;
    area.innerHTML = '<div class="panel"><p class="muted">Carregando informações...</p></div>';
    if (carregando) return;
    carregando = true;
    try {
        await carregarDados();
        switch (view) {
            case 'inicio': renderInicio(); break;
            case 'boletim': renderBoletim(); break;
            case 'frequencia': renderFrequencia(); break;
            case 'avaliacoes': renderAvaliacoes(); break;
            case 'cadastro': renderCadastro(); break;
            default:
                view = 'inicio';
                renderInicio();
        }
    } catch (erro) {
        area.innerHTML = `
            <div class="notice">
                <p>${esc(erro.message || 'Não foi possível carregar esta tela.')}</p>
                <button type="button" id="tentarNovamente" class="btn-small">Tentar novamente</button>
            </div>`;
        document.getElementById('tentarNovamente')?.addEventListener('click', () => {
            dados = null;
            render();
        });
    } finally {
        carregando = false;
    }
}
// Inicia o painel do aluno.
render();
