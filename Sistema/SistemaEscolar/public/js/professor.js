// verificar acesso do professor
const usuario = JSON.parse(sessionStorage.getItem('usuario') || 'null'); // recupera os dados do usuário
if (!token() || !usuario || usuario.perfil !== 'PROFESSOR') {
    sair(); // encerra a sessão se não for um professor
}
document.getElementById('nomeUsuario').textContent = usuario.nome; // mostra o nome do professor
// variáveis do sistema
const area = document.getElementById('conteudo'); // espaço onde as telas serão exibidas
let view = 'inicio'; // tela que será exibida inicialmente
let avaliacaoSelecionada = null; // guarda a avaliação escolhida
// navegação entre as telas
document.querySelectorAll('#nav button').forEach(b => {
    b.onclick = () => {
        document.querySelectorAll('#nav button').forEach(x => {
            x.classList.remove('active'); // remove o destaque dos outros botões
        });
        b.classList.add('active'); // destaca o botão selecionado
        view = b.dataset.view; // guarda o nome da tela selecionada
        avaliacaoSelecionada = null; // limpa a avaliação selecionada anteriormente
        render(); // atualiza a tela
    };
});
// proteção de textos exibidos na página
function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[c])); // substitui caracteres especiais para evitar que sejam interpretados como html
}
// organizar datas
function dataISO(v) {
    return String(v ?? '').slice(0, 10); // mantém somente o ano, mês e dia
}
function dataBR(v) {
    const d = dataISO(v); // recupera a data no formato original
    return d.includes('-') ? d.split('-').reverse().join('/') : d; // transforma a data para dia/mês/ano
}
// mudar de tela pelo código
function mudarView(novaView) {
    view = novaView; // atualiza a tela selecionada
    document.querySelectorAll('#nav button').forEach(b => {
        b.classList.toggle('active', b.dataset.view === novaView); // destaca somente o botão da tela escolhida
    });
    render(); // atualiza o conteúdo da página
}
// exibição das telas
async function render() {
    const titulos = {
        inicio: 'Visão geral',
        avaliacoes: 'Avaliações',
        notas: 'Lançamento de notas',
        frequencia: 'Frequência',
        planejamento: 'Planejamento de aulas',
        consulta: 'Consulta de alunos',
        grafico: 'Desempenho por disciplina'
    }; // relaciona cada tela com seu título
    document.getElementById('titulo').textContent = titulos[view] || 'Visão geral'; // mostra o título da tela
    try {
        // tela inicial
        if (view === 'inicio') {
            const [ds, av] = await Promise.all([
                api('/professor/disciplinas'),
                api('/professor/avaliacoes')
            ]); // busca as disciplinas e avaliações ao mesmo tempo
            area.innerHTML = `
                <div class="grid">
                    <div class="stat">
                        Disciplinas vinculadas
                        <strong>${ds.length}</strong>
                    </div>
                    <div class="stat">
                        Avaliações cadastradas
                        <strong>${av.length}</strong>
                    </div>
                </div>
                <div class="panel">
                    <h2>Painel do professor</h2>
                    <p class="muted">Acompanhe as disciplinas vinculadas, consulte alunos e gerencie avaliações, notas e frequências.</p>
                </div>
            `;
        }
        // outras telas
        if (view === 'avaliacoes') await avaliacoes(); // abre a tela de avaliações
        if (view === 'notas') await notas(avaliacaoSelecionada); // abre a tela de lançamento de notas
        if (view === 'frequencia') await frequencia(); // abre a tela de frequência
        if (view === 'planejamento') await planejamento(); // abre a tela de planejamento
        if (view === 'consulta') await consultaAlunos(); // abre a consulta de alunos
        if (view === 'grafico') await grafico(); // abre o gráfico de desempenho
    } catch (e) {
        area.innerHTML = `<div class="notice">${esc(e.message)}</div>`; // mostra o erro na tela
    }
}
// carregar disciplinas do professor
async function carregarDisciplinas() {
    return api('/professor/disciplinas'); // busca as disciplinas vinculadas ao professor
}
// mostrar a situação de uma avaliação
function rotuloSituacao(a) {
    if (a.situacao === 'CONCLUIDA') {
        return '<span class="status status-ok">Concluída</span>';
    }
    if (a.situacao === 'AGUARDANDO_NOTA') {
        return '<span class="status status-wait">Aguardando nota</span>';
    }
    return '<span class="status">Futura</span>'; // situação padrão
}
// tela de avaliações
async function avaliacoes() {
    const [ds, av] = await Promise.all([
        carregarDisciplinas(),
        api('/professor/avaliacoes')
    ]); // busca disciplinas e avaliações ao mesmo tempo
    const futuras = av.filter(a => a.situacao === 'FUTURA'); // separa as avaliações futuras
    const passadas = av.filter(a => a.situacao !== 'FUTURA'); // separa as avaliações que não são futuras
    // montar uma linha da tabela para cada avaliação
    const linha = a => `
        <tr>
            <td>${esc(a.titulo)}</td>
            <td>${esc(a.curso)} — ${esc(a.disciplina)}</td>
            <td>${dataBR(a.data_avaliacao)}</td>
            <td>${rotuloSituacao(a)}</td>
            <td>${Number(a.notas_lancadas || 0)} / ${Number(a.total_alunos || 0)}</td>
            <td>
                <div class="actions">
                    <button class="btn-small" data-notas="${a.id}">Abrir / editar notas</button>
                    ${a.notas_lancadas == 0 ? `<button class="btn-small danger" data-del="${a.id}">Excluir</button>` : ''}
                </div>
            </td>
        </tr>
    `;
    // montar a tabela de avaliações
    const tabela = lista => lista.length
        ? `
            <div style="overflow-x:auto">
                <table>
                    <thead>
                        <tr>
                            <th>Avaliação</th>
                            <th>Curso / disciplina</th>
                            <th>Data</th>
                            <th>Situação</th>
                            <th>Notas lançadas</th>
                            <th>Ações</th>
                        </tr>
                    </thead>
                    <tbody>${lista.map(linha).join('')}</tbody>
                </table>
            </div>
        `
        : '<p class="muted">Nenhuma avaliação nesta categoria.</p>'; // mensagem quando não existem avaliações
    // mostrar formulário e tabelas
    area.innerHTML = `
        <div class="panel">
            <h2>Cadastrar avaliação</h2>
            <form id="avForm" class="form-grid">
                <label>
                    Disciplina
                    <select name="disciplina_id" required>
                        ${ds.map(d => `<option value="${d.id}">${esc(d.curso)} — ${esc(d.nome)}</option>`).join('')}
                    </select>
                </label>
                <label>
                    Título
                    <input name="titulo" required>
                </label>
                <label>
                    Data
                    <input name="data_avaliacao" type="date" required>
                </label>
                <label>
                    Descrição
                    <input name="descricao">
                </label>
                <div class="wide">
                    <button class="primary">Cadastrar avaliação</button>
                </div>
            </form>
        </div>
        <div class="panel">
            <h2>Próximas avaliações</h2>
            ${tabela(futuras)}
        </div>
        <div class="panel">
            <h2>Avaliações realizadas</h2>
            <p class="muted">As provas com notas lançadas aparecem como concluídas. Quando a data já passou e ainda não há notas, aparecem como aguardando nota.</p>
            ${tabela(passadas)}
        </div>
    `;
    // cadastrar uma nova avaliação
    document.getElementById('avForm').onsubmit = async e => {
        e.preventDefault(); // impede o formulário de recarregar a página
        try {
            await api('/professor/avaliacoes', {
                method: 'POST',
                body: JSON.stringify(Object.fromEntries(new FormData(e.target)))
            }); // envia os dados da avaliação para o servidor
            await avaliacoes(); // atualiza a lista de avaliações
        } catch (err) {
            alert(err.message); // mostra o erro
        }
    };
    // abrir a tela de notas da avaliação
    area.querySelectorAll('[data-notas]').forEach(b => {
        b.onclick = () => {
            avaliacaoSelecionada = Number(b.dataset.notas); // guarda o id da avaliação
            mudarView('notas'); // abre a tela de notas
        };
    });
    // excluir uma avaliação
    area.querySelectorAll('[data-del]').forEach(b => {
        b.onclick = async () => {
            if (confirm('Excluir avaliação?')) { // pede confirmação antes de excluir
                try {
                    await api('/professor/avaliacoes/' + b.dataset.del, {
                        method: 'DELETE'
                    }); // envia a solicitação de exclusão
                    await avaliacoes(); // atualiza a lista
                } catch (err) {
                    alert(err.message);
                }
            }
        };
    });
}
// tela de lançamento de notas
async function notas(idSelecionado = null) {
    const [ds, av] = await Promise.all([
        carregarDisciplinas(),
        api('/professor/avaliacoes')
    ]); // busca disciplinas e avaliações
    if (!av.length) {
        area.innerHTML = '<div class="panel"><p>Nenhuma avaliação cadastrada. Cadastre uma avaliação na aba Avaliações.</p></div>';
        return; // encerra a função se não houver avaliações
    }
    const inicial = av.find(a => a.id === Number(idSelecionado)) || av[0]; // seleciona a avaliação escolhida ou a primeira da lista
    area.innerHTML = `
        <div class="panel">
            <h2>Selecionar avaliação para lançar ou alterar notas</h2>
            <div class="form-grid">
                <label>
                    Disciplina
                    <select id="disc">
                        ${ds.map(d => `<option value="${d.id}" ${d.id === inicial.disciplina_id ? 'selected' : ''}>${esc(d.curso)} — ${esc(d.nome)}</option>`).join('')}
                    </select>
                </label>
                <label>
                    Avaliação
                    <select id="avaliacao">
                        ${av.map(a => `<option value="${a.id}" data-disc="${a.disciplina_id}" ${a.id === inicial.id ? 'selected' : ''}>${esc(a.titulo)} — ${esc(a.disciplina)} (${dataBR(a.data_avaliacao)})</option>`).join('')}
                    </select>
                </label>
            </div>
            <p class="muted">Se já houver notas, elas serão carregadas nos campos. Você pode alterá-las e salvar novamente.</p>
            <div id="listaNotas"></div>
        </div>
    `;
    const disc = document.getElementById('disc'); // campo de seleção da disciplina
    const sel = document.getElementById('avaliacao'); // campo de seleção da avaliação
    // mostrar somente avaliações da disciplina escolhida
    const filter = () => {
        [...sel.options].forEach(o => {
            o.hidden = o.dataset.disc !== disc.value; // esconde avaliações de outras disciplinas
        });
        if (sel.selectedOptions[0]?.hidden) {
            const first = [...sel.options].find(o => !o.hidden); // procura a primeira avaliação disponível
            if (first) sel.value = first.value; // seleciona a primeira avaliação encontrada
        }
    };
    // carregar alunos e notas da avaliação
    const load = async () => {
        const avaliacaoId = Number(sel.value); // recupera o id da avaliação
        const alunos = await api('/professor/disciplinas/' + disc.value + '/alunos'); // busca os alunos da disciplina
        const salvas = await api('/professor/avaliacoes/' + avaliacaoId + '/notas'); // busca as notas já registradas
        const porMatricula = new Map(salvas.map(n => [Number(n.matricula_id), n.valor])); // relaciona a matrícula do aluno com sua nota
        // mostrar os alunos e seus campos de nota
        document.getElementById('listaNotas').innerHTML = alunos.length
            ? `
                <form id="notaForm">
                    <div style="overflow-x:auto">
                        <table>
                            <thead>
                                <tr>
                                    <th>Aluno</th>
                                    <th>Nota (0 a 10)</th>
                                    <th>Situação</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${alunos.map(a => {
                const tem = porMatricula.has(Number(a.matricula_id)); // verifica se o aluno já possui nota
                const valor = porMatricula.get(Number(a.matricula_id)); // recupera a nota salva
                return `
                                        <tr>
                                            <td>${esc(a.nome)}</td>
                                            <td>
                                                <input type="number" min="0" max="10" step="0.01" required data-mat="${a.matricula_id}" value="${tem ? esc(valor) : ''}" style="max-width:130px">
                                            </td>
                                            <td>${tem ? 'Nota registrada' : 'Aguardando nota'}</td>
                                        </tr>
                                    `;
            }).join('')}
                            </tbody>
                        </table>
                    </div>
                    <button class="primary">Salvar / atualizar notas</button>
                </form>
            `
            : '<p class="muted">Não há alunos vinculados a esta disciplina para lançamento de notas.</p>';
        const form = document.getElementById('notaForm'); // recupera o formulário de notas
        if (form) {
            form.onsubmit = async e => {
                e.preventDefault(); // impede o recarregamento da página
                const lista = [...e.target.querySelectorAll('[data-mat]')].map(i => ({
                    matricula_id: Number(i.dataset.mat),
                    valor: Number(i.value)
                })); // organiza as notas dos alunos para enviar ao servidor
                try {
                    await api('/professor/avaliacoes/' + sel.value + '/notas', {
                        method: 'POST',
                        body: JSON.stringify({ notas: lista })
                    }); // salva as notas
                    alert('Notas salvas. A avaliação foi marcada como concluída.');
                    await load(); // atualiza a lista de notas
                } catch (err) {
                    alert(err.message);
                }
            };
        }
    };
    // atualizar a lista quando a disciplina mudar
    disc.onchange = () => {
        filter();
        load().catch(e => alert(e.message));
    };
    // atualizar a lista quando a avaliação mudar
    sel.onchange = () => load().catch(e => alert(e.message));
    filter(); // aplica o filtro inicial
    await load(); // carrega os alunos e as notas
}
// tela de frequência
async function frequencia() {
    const ds = await carregarDisciplinas(); // busca as disciplinas do professor
    area.innerHTML = `
        <div class="panel">
            <h2>Registrar frequência</h2>
            <form id="aulaForm" class="form-grid">
                <label>
                    Disciplina
                    <select name="disciplina_id" id="freqDisc" required>
                        ${ds.map(d => `<option value="${d.id}">${esc(d.nome)} — ${esc(d.curso)}</option>`).join('')}
                    </select>
                </label>
                <label>
                    Data da aula
                    <input type="date" name="data_aula" required>
                </label>
                <label class="wide">
                    Conteúdo da aula
                    <input name="conteudo" required>
                </label>
                <div class="wide">
                    <button class="primary">Criar aula e carregar alunos</button>
                </div>
            </form>
            <div id="listaFreq"></div>
        </div>
        <div class="panel">
            <h2>Aulas registradas</h2>
            <p class="muted">Você pode abrir uma aula já registrada para corrigir ou atualizar a frequência dos alunos.</p>
            <div id="aulasRegistradas"></div>
        </div>
    `;
    // cadastrar uma aula
    document.getElementById('aulaForm').onsubmit = async e => {
        e.preventDefault(); // impede o recarregamento da página
        try {
            const d = Object.fromEntries(new FormData(e.target)); // recupera os dados preenchidos
            const a = await api('/professor/aulas', {
                method: 'POST',
                body: JSON.stringify(d)
            }); // envia os dados da aula ao servidor
            await carregarAulasRegistradas(); // atualiza a lista de aulas
            await abrirFrequencia(a.id); // abre a frequência da aula cadastrada
        } catch (err) {
            alert(err.message);
        }
    };
    await carregarAulasRegistradas(); // mostra as aulas já cadastradas
}
// carregar aulas registradas
async function carregarAulasRegistradas() {
    const alvo = document.getElementById('aulasRegistradas'); // espaço onde a tabela será exibida
    if (!alvo) return; // encerra se o espaço não existir
    try {
        const aulas = await api('/professor/aulas'); // busca as aulas no servidor
        alvo.innerHTML = aulas.length
            ? `
                <div style="overflow-x:auto">
                    <table>
                        <thead>
                            <tr>
                                <th>Data</th>
                                <th>Curso</th>
                                <th>Disciplina</th>
                                <th>Conteúdo</th>
                                <th>Registros</th>
                                <th>Ação</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${aulas.map(a => `
                                <tr>
                                    <td>${dataBR(a.data_aula)}</td>
                                    <td>${esc(a.curso)}</td>
                                    <td>${esc(a.disciplina)}</td>
                                    <td>${esc(a.conteudo)}</td>
                                    <td>${Number(a.registros || 0)}</td>
                                    <td>
                                        <button class="btn-small" data-editar-freq="${a.id}">Editar frequência</button>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `
            : '<p class="muted">Nenhuma aula registrada ainda.</p>';
        // abrir a frequência da aula escolhida
        alvo.querySelectorAll('[data-editar-freq]').forEach(b => {
            b.onclick = () => abrirFrequencia(Number(b.dataset.editarFreq)).catch(e => alert(e.message));
        });
    } catch (err) {
        alvo.innerHTML = `<p class="notice">${esc(err.message)}</p>`; // mostra o erro na tela
    }
}
// abrir e editar a frequência de uma aula
async function abrirFrequencia(aulaId) {
    const dados = await api('/professor/aulas/' + aulaId + '/frequencia'); // busca os dados da aula e dos alunos
    const aula = dados.aula; // recupera as informações da aula
    const alunos = dados.alunos; // recupera a lista de alunos
    const alvo = document.getElementById('listaFreq'); // espaço onde a frequência será exibida
    alvo.innerHTML = `
        <div class="panel" style="margin-top:16px">
            <h3>Editar frequência — ${esc(aula.disciplina)}</h3>
            <p class="muted">${dataBR(aula.data_aula)} · ${esc(aula.conteudo)}</p>
            ${alunos.length
            ? `
                    <form id="freqForm">
                        <div style="overflow-x:auto">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Aluno</th>
                                        <th>Frequência</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${alunos.map(x => `
                                        <tr>
                                            <td>${esc(x.nome)}</td>
                                            <td>
                                                <select data-mat="${x.matricula_id}">
                                                    <option value="PRESENTE" ${(x.situacao === 'PRESENTE' || x.situacao === 'PR') ? 'selected' : ''}>Presente</option>
                                                    <option value="AUSENTE" ${(x.situacao === 'AUSENTE' || x.situacao === 'AU') ? 'selected' : ''}>Ausente</option>
                                                    <option value="JUSTIFICADO" ${(x.situacao === 'JUSTIFICADO' || x.situacao === 'JU') ? 'selected' : ''}>Justificado</option>
                                                </select>
                                            </td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                        <button class="primary">Salvar alterações de frequência</button>
                    </form>
                `
            : '<p class="muted">Não há alunos ativos vinculados a esta disciplina.</p>'
        }
        </div>
    `;
    const form = document.getElementById('freqForm'); // recupera o formulário de frequência
    if (form) {
        form.onsubmit = async e => {
            e.preventDefault(); // impede o recarregamento da página
            const registros = [...e.target.querySelectorAll('[data-mat]')].map(s => ({
                matricula_id: Number(s.dataset.mat),
                situacao: s.value
            })); // organiza a situação de cada aluno
            try {
                await api('/professor/aulas/' + aulaId + '/frequencia', {
                    method: 'POST',
                    body: JSON.stringify({ registros })
                }); // salva a frequência dos alunos
                alert('Frequência salva/atualizada com sucesso.');
                await abrirFrequencia(aulaId); // atualiza a frequência exibida
                await carregarAulasRegistradas(); // atualiza a lista de aulas
            } catch (err) {
                alert(err.message);
            }
        };
    }
    alvo.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); // leva a tela até a frequência
}
// Planejamento de aulas
async function planejamento() {
    const [disciplinas, planejamentos] = await Promise.all([
        carregarDisciplinas(),
        api('/professor/planejamentos')
    ]);
    area.innerHTML = `
        <div class="panel">
            <h2>Novo planejamento</h2>
            ${disciplinas.length ? `
                <form id="planejamentoForm" class="form-grid">
                    <label>Disciplina
                        <select name="disciplina_id" required>
                            ${disciplinas.map(d => `<option value="${d.id}">${esc(d.curso)} — ${esc(d.nome)}</option>`).join('')}
                        </select>
                    </label>
                    <label>Título
                        <input name="titulo" maxlength="120" required>
                    </label>
                    <label>Data
                        <input name="data_planejamento" type="date" required>
                    </label>
                    <label class="wide">Descrição
                        <textarea name="descricao" maxlength="500" rows="3"></textarea>
                    </label>
                    <div class="wide"><button class="primary">Salvar planejamento</button></div>
                </form>
            ` : '<p class="muted">Você ainda não possui disciplinas vinculadas.</p>'}
        </div>
        <div class="panel">
            <h2>Planejamentos cadastrados</h2>
            ${planejamentos.length ? `
                <div style="overflow-x:auto">
                    <table>
                        <thead><tr><th>Data</th><th>Curso</th><th>Disciplina</th><th>Título</th><th>Descrição</th></tr></thead>
                        <tbody>${planejamentos.map(p => `
                            <tr><td>${dataBR(p.data_planejamento)}</td><td>${esc(p.curso)}</td>
                            <td>${esc(p.disciplina)}</td><td>${esc(p.titulo)}</td><td>${esc(p.descricao || '—')}</td></tr>
                        `).join('')}</tbody>
                    </table>
                </div>
            ` : '<p class="muted">Nenhum planejamento cadastrado.</p>'}
        </div>
    `;
    const form = document.getElementById('planejamentoForm');
    if (form) form.onsubmit = async evento => {
        evento.preventDefault();
        try {
            await api('/professor/planejamentos', {
                method: 'POST',
                body: JSON.stringify(Object.fromEntries(new FormData(form)))
            });
            await planejamento();
        } catch (erro) {
            alert(erro.message);
        }
    };
}
// consulta de alunos
async function consultaAlunos() {
    const op = await api('/professor/consulta/opcoes'); // busca cursos e disciplinas disponíveis
    if (!op.cursos.length) {
        area.innerHTML = '<div class="panel">Nenhum curso cadastrado.</div>';
        return; // encerra se não houver cursos
    }
    area.innerHTML = `
        <div class="panel">
            <h2>Consultar alunos por turma/curso e disciplina</h2>
            <p class="muted">Consulte os alunos das disciplinas vinculadas ao seu perfil.</p>
            <div class="form-grid">
                <label>
                    Turma / curso
                    <select id="consultaCurso">
                        ${op.cursos.map(c => `<option value="${c.id}">${esc(c.nome)}</option>`).join('')}
                    </select>
                </label>
                <label>
                    Disciplina
                    <select id="consultaDisciplina"></select>
                </label>
            </div>
            <div id="consultaResultado"></div>
        </div>
    `;
    const curso = document.getElementById('consultaCurso'); // campo de seleção do curso
    const disc = document.getElementById('consultaDisciplina'); // campo de seleção da disciplina
    const resultado = document.getElementById('consultaResultado'); // espaço onde os resultados serão exibidos
    // filtrar as disciplinas conforme o curso escolhido
    const filtrarDisciplinas = () => {
        const lista = op.disciplinas.filter(d => Number(d.curso_id) === Number(curso.value));
        disc.innerHTML = lista.map(d => `<option value="${d.id}">${esc(d.nome)}</option>`).join('');
    };
    // carregar os alunos do curso e da disciplina
    const carregar = async () => {
        if (!disc.value) {
            resultado.innerHTML = '<p class="muted">Não há disciplinas cadastradas neste curso.</p>';
            return; // encerra se não houver disciplina selecionada
        }
        const alunos = await api(`/professor/consulta/alunos?curso_id=${curso.value}&disciplina_id=${disc.value}`);
        // mostrar os alunos encontrados
        resultado.innerHTML = alunos.length
            ? `
                <div style="overflow-x:auto;margin-top:18px">
                    <table>
                        <thead>
                            <tr>
                                <th>Aluno</th>
                                <th>Matrícula</th>
                                <th>Média</th>
                                <th>Notas</th>
                                <th>Frequência</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            ${alunos.map(a => {
                const freq = Number(a.total_aulas)
                    ? Math.round((Number(a.presentes) / Number(a.total_aulas)) * 100)
                    : null; // calcula o percentual de presença
                return `
                                    <tr>
                                        <td>${esc(a.nome)}</td>
                                        <td>${esc(a.matricula)}</td>
                                        <td>${a.quantidade_notas ? esc(a.media_notas) : 'Sem notas'}</td>
                                        <td>${a.quantidade_notas}</td>
                                        <td>${freq === null ? 'Sem registros' : `${freq}% (${a.presentes}/${a.total_aulas} presenças)`}</td>
                                        <td>
                                            <button class="btn-small" data-detalhe="${a.matricula_id}">Ver detalhes</button>
                                        </td>
                                    </tr>
                                `;
            }).join('')}
                        </tbody>
                    </table>
                </div>
                <div id="detalheAluno"></div>
            `
            : '<p class="muted">Não há alunos ativos matriculados neste curso.</p>';
        // abrir os detalhes do aluno selecionado
        resultado.querySelectorAll('[data-detalhe]').forEach(b => {
            b.onclick = async () => {
                try {
                    const det = await api(`/professor/consulta/alunos/${b.dataset.detalhe}?disciplina_id=${disc.value}`);
                    const alvo = document.getElementById('detalheAluno');
                    alvo.innerHTML = `
                        <div class="panel" style="margin-top:18px">
                            <h2>${esc(det.aluno.nome)} — ${esc(det.aluno.disciplina)}</h2>
                            <h3>Notas das avaliações</h3>
                            ${det.notas.length
                            ? `
                                    <div style="overflow-x:auto">
                                        <table>
                                            <thead>
                                                <tr>
                                                    <th>Avaliação</th>
                                                    <th>Data</th>
                                                    <th>Nota</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                ${det.notas.map(n => `
                                                    <tr>
                                                        <td>${esc(n.titulo)}</td>
                                                        <td>${dataBR(n.data_avaliacao)}</td>
                                                        <td>${n.valor === null || n.valor === undefined ? 'Aguardando nota' : esc(n.valor)}</td>
                                                    </tr>
                                                `).join('')}
                                            </tbody>
                                        </table>
                                    </div>
                                `
                            : '<p class="muted">Nenhuma avaliação cadastrada.</p>'
                        }
                            <h3 style="margin-top:18px">Frequência nas aulas</h3>
                            ${det.frequencias.length
                            ? `
                                    <div style="overflow-x:auto">
                                        <table>
                                            <thead>
                                                <tr>
                                                    <th>Data</th>
                                                    <th>Conteúdo</th>
                                                    <th>Situação</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                ${det.frequencias.map(f => `
                                                    <tr>
                                                        <td>${dataBR(f.data_aula)}</td>
                                                        <td>${esc(f.conteudo)}</td>
                                                        <td>${esc(f.situacao || 'Sem registro')}</td>
                                                    </tr>
                                                `).join('')}
                                            </tbody>
                                        </table>
                                    </div>
                                `
                            : '<p class="muted">Nenhuma aula registrada.</p>'
                        }
                        </div>
                    `;
                    alvo.scrollIntoView({ behavior: 'smooth', block: 'start' }); // leva a tela até os detalhes
                } catch (err) {
                    alert(err.message);
                }
            };
        });
    };
    // atualizar os resultados quando o curso mudar
    curso.onchange = () => {
        filtrarDisciplinas();
        carregar().catch(e => resultado.innerHTML = `<p class="notice">${esc(e.message)}</p>`);
    };
    // atualizar os resultados quando a disciplina mudar
    disc.onchange = () => carregar().catch(e => resultado.innerHTML = `<p class="notice">${esc(e.message)}</p>`);
    filtrarDisciplinas(); // aplica o filtro inicial
    await carregar(); // carrega os alunos do primeiro curso
}
// gráfico de desempenho
async function grafico() {
    const r = await api('/professor/grafico'); // busca as médias das disciplinas
    area.innerHTML = `
        <div class="panel">
            <h2>Média das notas por disciplina</h2>
            ${r.map(x => `
                <div style="margin:15px 0">
                    <div style="display:flex;justify-content:space-between">
                        <span>${esc(x.disciplina)}</span>
                        <b>${x.media ?? 'Sem notas'}</b>
                    </div>
                    <div style="height:10px;background:#eaf2ef;border-radius:8px">
                        <div style="height:10px;width:${Math.max(0, Math.min(100, (x.media || 0) * 10))}%;background:#168b78;border-radius:8px"></div>
                    </div>
                </div>
            `).join('') || 'Sem dados para exibir.'}
        </div>
    `;
}
// iniciar o sistema
render(); // executa a função que mostra a tela inicial
