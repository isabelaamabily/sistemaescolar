// verificar acesso da secretaria
const usuario = JSON.parse(sessionStorage.getItem('usuario') || 'null');
if (!token() || !usuario || usuario.perfil !== 'SECRETARIA') {
    sair(); // encerra a sessão se o usuário não for da secretaria
}
// mostrar nome do usuário
document.getElementById('nomeUsuario').textContent = usuario?.nome || 'Secretaria';
// elementos principais da página
const conteudo = document.getElementById('conteudo');
const titulo = document.getElementById('titulo');
let view = 'inicio'; // guarda a tela que está aberta
let editId = null; // guarda o id do cadastro que está sendo editado
// navegação entre as telas
document.querySelectorAll('#nav button').forEach(b => b.onclick = () => {
    document.querySelectorAll('#nav button').forEach(x => {
        x.classList.remove('active'); // remove o destaque dos outros botões
    });
    b.classList.add('active'); // destaca o botão selecionado
    view = b.dataset.view; // identifica qual tela foi selecionada
    render(); // atualiza o conteúdo da página
});
// proteger textos que serão exibidos no html
function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[c]));
}
// carregar a tela selecionada
async function render() {
    // definir o título de cada tela
    titulo.textContent = ({
        inicio: 'Visão geral',
        alunos: 'Gerenciamento de alunos',
        professores: 'Gerenciamento de professores',
        cursos: 'Gerenciamento de cursos',
        disciplinas: 'Gerenciamento de disciplinas',
        matriculas: 'Matrículas',
        vinculos: 'Vincular alunos às disciplinas'
    })[view];
    try {
        // mostrar a visão geral
        if (view === 'inicio') {
            const [a, p, c, d] = await Promise.all([
                api('/alunos'),
                api('/professores'),
                api('/cursos'),
                api('/disciplinas')
            ]);
            conteudo.innerHTML = `
                <div class="grid">
                    ${[['Alunos', a.length], ['Professores', p.length], ['Cursos', c.length], ['Disciplinas', d.length]].map(x => `
                        <div class="stat">${x[0]}<strong>${x[1]}</strong></div>
                    `).join('')}
                </div>
                <div class="panel">
                    <h2>Bem-vindo à secretaria</h2>
                    <p class="muted">Gerencie os cadastros e os vínculos acadêmicos da instituição.</p>
                </div>
            `;
            return;
        }
        // abrir as telas de cadastro
        if (['alunos', 'professores', 'cursos', 'disciplinas'].includes(view)) {
            await crudView();
            return;
        }
        // abrir a tela de matrículas
        if (view === 'matriculas') {
            await matriculaView();
            return;
        }
        // abrir a tela de vínculos
        if (view === 'vinculos') {
            await vinculoView();
            return;
        }
    } catch (e) {
        conteudo.innerHTML = `<div class="notice">${esc(e.message)}</div>`; // mostra o erro na página
    }
}
// tela de gerenciamento dos cadastros
async function crudView() {
    const rows = await api('/' + view); // busca os registros da tela atual
    const isPessoa = ['alunos', 'professores'].includes(view);
    // definir quais informações aparecem na tabela
    const cols = view === 'alunos'
        ? ['nome', 'matricula', 'cpf', 'status']
        : view === 'professores'
            ? ['nome', 'cpf', 'email', 'titulacao']
            : view === 'cursos'
                ? ['nome', 'carga_horaria', 'inicio', 'ativo']
                : ['nome', 'curso_id', 'carga_horaria'];
    // nomes que aparecem no cabeçalho da tabela
    const label = {
        nome: 'Nome',
        matricula: 'Matrícula',
        cpf: 'CPF',
        status: 'Situação',
        email: 'E-mail',
        titulacao: 'Titulação',
        carga_horaria: 'Carga horária',
        inicio: 'Início',
        ativo: 'Ativo',
        curso_id: 'Curso',
        curso: 'Curso'
    };
    // montar a tabela de registros
    conteudo.innerHTML = `
        <div class="panel">
            <div class="toolbar">
                <h2>${rows.length} registro(s)</h2>
                <button class="primary" id="novo">+ Novo cadastro</button>
            </div>
            <div style="overflow:auto">
                <table>
                    <thead>
                        <tr>
                            ${cols.map(c => `<th>${label[c]}</th>`).join('')}
                            <th>Ações</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rows.map(r => `
                            <tr>
                                ${cols.map(c => `<td>${esc(r[c])}</td>`).join('')}
                                <td>
                                    <div class="actions">
                                        <button class="btn-small" data-edit="${r.id}">Editar</button>
                                        <button class="btn-small danger" data-del="${r.id}">Excluir</button>
                                    </div>
                                </td>
                            </tr>
                        `).join('') || '<tr><td colspan="6" class="empty">Nenhum registro cadastrado.</td></tr>'}
                    </tbody>
                </table>
            </div>
        <div id="formArea"></div>
    `;
    // abrir formulário de novo cadastro
    document.getElementById('novo').onclick = () => formView(null);
    // abrir formulário para editar um registro
    conteudo.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => {
        formView(rows.find(r => r.id == b.dataset.edit));
    });
    // excluir um registro
    conteudo.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
        if (confirm('Confirma a exclusão?')) {
            try {
                await api('/' + view + '/' + b.dataset.del, {
                    method: 'DELETE'
                });
                render(); // atualiza a tabela depois da exclusão
            } catch (e) {
                alert(e.message); 
            }
        }
    });
}
// formulário de cadastro e edição
async function formView(r) {
    const isPessoa = ['alunos', 'professores'].includes(view);
    editId = r?.id || null; // guarda o id do registro em edição
    let extra = ''; // guarda campos adicionais de cada cadastro
    // campo específico de professor
    if (view === 'professores') {
        extra = '<label>Titulação<input name="titulacao" required value="' + esc(r?.titulacao || '') + '"></label>';
    }
    // campos específicos de curso
    if (view === 'cursos') {
        extra = '<label>Descrição<input name="descricao" value="' + esc(r?.descricao || '') + '"></label><label>Carga horária<input name="carga_horaria" type="number" min="1" required value="' + (r?.carga_horaria || '') + '"></label><label>Data de início<input name="inicio" type="date" required value="' + (r?.inicio || '') + '"></label>';
    }
    // campos específicos de disciplina
    if (view === 'disciplinas') {
        const cursos = await api('/cursos');
        extra = `
            <label>Curso
                <select name="curso_id" required>
                    ${cursos.map(c => `<option value="${c.id}" ${Number(r?.curso_id) === Number(c.id) ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}
                </select>
            </label>
            <label>Descrição<input name="descricao" value="${esc(r?.descricao || '')}"></label>
            <label>Carga horária<input name="carga_horaria" type="number" min="1" required value="${r?.carga_horaria || ''}"></label>
        `;
    }
    let fields = ''; // guarda os campos que serão exibidos no formulário
    // campos de alunos e professores
    if (isPessoa) {
        fields = `
            <label>Nome<input name="nome" required value="${
                esc(r?.nome || '')}"></label>
            <label>CPF<input name="cpf" maxlength="11" required ${
                r ? '' : 'placeholder="Somente números"'} value="${esc(r?.cpf || '')}"></label>
            <label>E-mail<input name="email" type="email" required value="${
                esc(r?.email || '')}"></label>
            <label>Nascimento<input name="nascimento" type="date" required value="${
                r?.nascimento ? String(r.nascimento).slice(0, 10) : ''}"></label>
            ${r && view === 'alunos' ? `
                <label>Situação
                    <select name="status">
                        <option>ATIVO</option>
                        <option ${r.status === 'INATIVO' ? 'selected' : ''}>INATIVO</option>
                        <option ${r.status === 'FORMADO' ? 'selected' : ''}>FORMADO</option>
                    </select>
                </label>
            ` : ''}
            ${extra}
        `;
        // campos de cursos
    } else if (view === 'cursos') {
        fields = `
            <label>Nome<input name="nome" required value="${esc(r?.nome || '')}"></label>
            ${extra}
        `;
        // campos de disciplinas
    } else {
        fields = `
            <label>Nome da disciplina<input name="nome" required value="${esc(r?.nome || '')}"></label>
            ${extra}
        `;
    }
    // mostrar o formulário na página
    document.getElementById('formArea').innerHTML = `
        <form class="panel" id="cadForm">
            <h2>${r ? 'Editar' : 'Novo'} ${({ alunos: 'aluno', professores: 'professor', cursos: 'curso', disciplinas: 'disciplina' })[view]}</h2>
            <div class="form-grid">${fields}</div>
            <div class="form-actions">
                <button class="primary">Salvar</button>
                <button type="button" class="btn-small" id="cancelar">Cancelar</button>
            </div>
        </form>
    `;
    // fechar o formulário
    document.getElementById('cancelar').onclick = () => {
        document.getElementById('formArea').innerHTML = '';
    };
    // salvar o cadastro
    document.getElementById('cadForm').onsubmit = async e => {
        e.preventDefault(); // impede a página de recarregar
        const d = Object.fromEntries(new FormData(e.target)); // transforma os campos em um objeto
        try {
            await api('/' + view + (r ? '/' + r.id : ''), {
                method: r ? 'PUT' : 'POST',
                body: JSON.stringify(d) // transforma o objeto em JSON para enviar para a API
            });
            alert('Salvo com sucesso!');
            render(); // atualiza a lista depois de salvar
        } catch (err) {
            alert(err.message);
        }
    };
}
// tela de matrículas
async function matriculaView() {
    const [alunosCadastrados, cursos] = await Promise.all([
        api('/alunos'),
        api('/cursos')
    ]);
    const alunos = alunosCadastrados.filter(aluno => aluno.status === 'ATIVO');
    // Impede criar matrícula sem alunos ou cursos disponíveis.
    if (!alunos.length || !cursos.length) {
        conteudo.innerHTML = '<div class="panel">Cadastre ao menos um aluno ativo e um curso antes de realizar uma matrícula.</div>';
        return;
    }
    // montar o formulário de matrícula
    conteudo.innerHTML = `
        <div class="panel">
            <h2>Nova matrícula</h2>
            <form id="matForm" class="form-grid">
                <label>Aluno
                    <select name="aluno_id" required>
                        ${alunos.map(a => `<option value="${a.id}">${esc(a.nome)} (${esc(a.matricula)})</option>`).join('')}
                    </select>
                </label>
                <label>Curso
                    <select name="curso_id" required>
                        ${cursos.map(c => `<option value="${c.id}">${esc(c.nome)}</option>`).join('')}
                    </select>
                </label>
                <div class="wide">
                    <button class="primary">Matricular aluno</button>
                </div>
            </form>
        </div>
    `;
    // enviar os dados da matrícula
    document.getElementById('matForm').onsubmit = async e => {
        e.preventDefault();
        try {
            await api('/matriculas', {
                method: 'POST',
                body: JSON.stringify(Object.fromEntries(new FormData(e.target)))
            });
            alert('Matrícula criada.');
        } catch (err) {
            alert(err.message);
        }
    };
}
// tela de vínculos entre alunos e disciplinas
async function vinculoView() {
    const [cursos, disciplinas] = await Promise.all([
        api('/cursos'),
        api('/disciplinas-lista')
    ]);
    if (!cursos.length || !disciplinas.length) {
        conteudo.innerHTML = '<div class="panel">Cadastre cursos e disciplinas antes de criar vínculos.</div>';
        return;
    }
    // montar os campos de vínculo
    conteudo.innerHTML = `
        <div class="panel">
            <h2>Vincular alunos às disciplinas</h2>
            <label>Curso
                <select id="curso">
                    ${cursos.map(c => `<option value="${c.id}">${esc(c.nome)}</option>`).join('')}
                </select>
            </label>
            <label>Disciplina
                <select id="disciplina">
                    ${disciplinas.map(d => `<option value="${d.id}" data-curso="${d.curso_id}">${esc(d.nome)} — ${esc(d.curso)}</option>`).join('')}
                </select>
            </label>
            <div id="listaAlunos" class="panel">Selecione o curso para carregar os alunos.</div>
        </div>
        <div class="panel">
            <h2>Vincular professor a disciplina</h2>
            <form id="profVinculo" class="form-grid">
                <label>Professor<select id="professor" name="professor_id"></select></label>
                <label>Disciplina
                    <select name="disciplina_id">
                        ${disciplinas.map(d => `<option value="${d.id}">${esc(d.nome)}</option>`).join('')}
                    </select>
                </label>
                <div class="wide">
                    <button class="primary">Vincular professor</button>
                </div>
            </form>
        </div>
    `;
    // carregar alunos do curso selecionado
    const refresh = async () => {
        const curso = document.getElementById('curso').value;
        const ds = [...document.getElementById('disciplina').options];
        ds.forEach(o => {
            o.hidden = o.dataset.curso !== curso; // mostra somente disciplinas do curso
        });
        const primeiraDisponivel = ds.find(o => !o.hidden);
        if (primeiraDisponivel && document.getElementById('disciplina').selectedOptions[0]?.hidden) {
            document.getElementById('disciplina').value = primeiraDisponivel.value;
        }
        const alunos = await api('/cursos/' + curso + '/alunos');
        document.getElementById('listaAlunos').innerHTML = `
            ${alunos.map(a => `
                <label>
                    <input type="checkbox" data-mat="${a.matricula_id}" style="width:auto">
                    ${esc(a.nome)}
                </label>
            `).join('') || 'Nenhum aluno matriculado neste curso.'}
            <br>
            <button class="primary" id="salvarVinculos">Salvar vínculos</button>
        `;
        // salvar os vínculos dos alunos selecionados
        const b = document.getElementById('salvarVinculos');
        if (b) {
            b.onclick = async () => {
                const selecionados = [...document.querySelectorAll('[data-mat]:checked')];
                if (!selecionados.length) {
                    alert('Selecione ao menos um aluno.');
                    return;
                }
                for (const x of selecionados) {
                    await api('/vincular-aluno-disciplina', {
                        method: 'POST',
                        body: JSON.stringify({
                            matricula_id: x.dataset.mat,
                            disciplina_id: document.getElementById('disciplina').value
                        })
                    });
                }
                alert('Vínculos salvos.');
            };
        }
    };
    // atualizar alunos quando o curso ou a disciplina mudar
    document.getElementById('curso').onchange = refresh;
    document.getElementById('disciplina').onchange = refresh;
    await refresh();
    // carregar professores disponíveis
    const ps = await api('/professores');
    document.getElementById('professor').innerHTML = ps.map(p => `
        <option value="${p.id}">${esc(p.nome)}</option>
    `).join('');
    // enviar o vínculo do professor
    document.getElementById('profVinculo').onsubmit = async e => {
        e.preventDefault();
        try {
            await api('/vincular-professor-disciplina', {
                method: 'POST',
                body: JSON.stringify(Object.fromEntries(new FormData(e.target)))
            });
            alert('Professor vinculado.');
        } catch (err) {
            alert(err.message);
        }
    };
}
// iniciar o sistema na tela inicial
render();
