function mostrarTela(tela) {
    const conteudo = document.getElementById('conteudo');

    if (tela === 'alunos') {
        conteudo.innerHTML = `
            <h2>Alunos</h2>
            <p>Área de gerenciamento dos alunos.</p>
        `;
    }

    else if (tela === 'professores') {
        conteudo.innerHTML = `
            <h2>Professores</h2>
            <p>Área de gerenciamento dos professores.</p>
        `;
    }

    else if (tela === 'disciplinas') {
        conteudo.innerHTML = `
            <h2>Disciplinas</h2>
            <p>Área de gerenciamento das disciplinas.</p>
        `;
    }

    else if (tela === 'avaliacoes') {
        conteudo.innerHTML = `
            <h2>Avaliações e Notas</h2>
            <p>Área de registro e consulta de notas.</p>
        `;
    }
}