// Configuração central da API e utilitários compartilhados do navegador.
const API = '/api';
/** Recupera o token da sessão atual. */
function token() {
    return sessionStorage.getItem('token') || '';
}
/** Envia requisições à API e padroniza o tratamento das respostas e erros. */
async function api(url, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
    if (token()) headers.Authorization = `Bearer ${token()}`;
    let response;
    try {
        response = 
        await fetch(`${API}${url}`, { ...options, headers });
    } catch (erro) {
        throw new Error('Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.');
    }
    const tipo = response.headers.get('content-type') || '';
    const dados = tipo.includes('application/json') ? 
    await response.json() : {};
    if (!response.ok) 
        throw new Error(dados.erro || 'Ocorreu um erro na solicitação.');
    return dados;
}
/** Encerra a sessão e retorna à página de login. */
function sair() {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('usuario');
    location.href = '/';
}
