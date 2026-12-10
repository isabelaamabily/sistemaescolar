// variável que guarda o perfil selecionado
let perfil = '';


// recupera os elementos do formulário no html
const form = document.getElementById('loginForm');
const cpf = document.getElementById('cpf');
let usuarioEncontrado = null; // guarda os dados do usuário encontrado
let timer; // controla o tempo de espera antes de consultar o cpf


// seleção do perfil
document.querySelectorAll('.profile').forEach(btn => 
    btn.addEventListener('click', () => {

    document.querySelectorAll('.profile').forEach(b => {
        b.classList.remove('selected'); // remove o destaque dos outros perfis
    });

    btn.classList.add('selected'); // destaca o perfil escolhido
    perfil = btn.dataset.role; // guarda o perfil selecionado
    
    form.classList.remove('hidden'); // mostra o formulário
    document.getElementById('identificacao').textContent = 'Informe seu CPF para localizar seu cadastro.';
    cpf.focus(); // coloca o cursor no campo do cpf
}));


// identificação do usuário pelo cpf
cpf.addEventListener('input', () => {
    cpf.value = cpf.value.replace(/\D/g, '').slice(0, 11); // permite somente números e limita a 11 dígitos
    usuarioEncontrado = null; // limpa o usuário encontrado anteriormente
   
   
    document.getElementById('identificacao').textContent = ''; // limpa a mensagem anterior
    clearTimeout(timer); // cancela a consulta anterior, se ainda estiver aguardando
    
    if (cpf.value.length === 11) { // verifica se o cpf está completo
        const cpfConsultado = cpf.value; // mantém o CPF desta consulta, evitando respostas antigas
        
        timer = setTimeout(async () => { // espera um pouco antes de consultar o servidor
            try {
                const resposta = await fetch('/api/auth/identificar', {
                    method: 'POST', // envia uma solicitação ao servidor
                    headers: { 'Content-Type': 'application/json' }, // informa que os dados são json
                    body: JSON.stringify({ cpf: cpfConsultado }) // envia o cpf em formato json
                });

                const dados = await resposta.json(); // transforma a resposta em objeto
                
                if (!resposta.ok) {
                    throw new Error(dados.erro || 'Cadastro não encontrado.'); // mostra o erro se a consulta falhar
                }
                
                if (cpf.value !== cpfConsultado) return; // ignora resposta de uma consulta antiga
                usuarioEncontrado = dados; // guarda os dados encontrados
                document.getElementById('identificacao').textContent = dados.nome + ' • ' + dados.perfil; // mostra o nome e o perfil
                
                if (dados.perfil !== perfil) { // verifica se o perfil selecionado está correto
                    document.getElementById('identificacao').textContent += ' • Selecione o perfil correto.';
                    return; // encerra a consulta se o perfil estiver diferente
                }
            } catch (e) {
                document.getElementById('identificacao').textContent = e.message; // mostra a mensagem de erro
            }
        }, 250);
    }
});
// envio do formulário
form.addEventListener('submit', async e => {
    e.preventDefault(); // impede o formulário de recarregar a página
    const msg = document.getElementById('mensagem'); // recupera o espaço das mensagens
    msg.textContent = ''; // limpa mensagens anteriores
    try {
        if (!usuarioEncontrado) {
            throw new Error('Digite o CPF e aguarde a identificação.'); // verifica se o cpf foi identificado
        }
        if (usuarioEncontrado.perfil !== perfil) {
            throw new Error('O perfil selecionado não corresponde ao cadastro.'); // verifica se o perfil está correto
        }
        const resposta = await fetch('/api/auth/login', {
            method: 'POST', // envia os dados para realizar o login
            headers: { 'Content-Type': 'application/json' }, // informa que os dados são json
            body: JSON.stringify({ cpf: cpf.value, perfil }) // envia somente os dados necessários
        });
        const dados = await resposta.json(); // transforma a resposta em objeto
        if (!resposta.ok) {
            throw new Error(dados.erro || 'Não foi possível entrar.'); // mostra o erro se o login falhar
        }
        sessionStorage.setItem('token', dados.token); // salva o token de acesso
        sessionStorage.setItem('usuario', JSON.stringify(dados.usuario)); // salva os dados do usuário
        location.href = '/pages/' + perfil.toLowerCase() + '.html'; // abre a página conforme o perfil
    } catch (err) {
        msg.textContent = err.message; // mostra o erro na tela
    }
});
