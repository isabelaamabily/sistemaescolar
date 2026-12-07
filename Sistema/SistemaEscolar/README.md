# Sistema Escolar – Escola Saber
Sistema de gerenciamento escolar desenvolvido como projeto do curso Técnico em Desenvolvimento de Sistemas do SENAI, utilizando Node.js, Express e MySQL.

## 1. Tecnologias utilizadas
- Node.js
- Express
- MySQL
- HTML, CSS e JavaScript
- Nodemon

## 2. Requisitos para executar o sistema
Antes de iniciar, é necessário ter instalado:

- [Node.js](https://nodejs.org/)
- [MySQL](https://dev.mysql.com/downloads/installer/)
- [Visual Studio Code](https://code.visualstudio.com/)
- MySQL Workbench (recomendado para gerenciar o banco de dados)

## 3. Abrindo o projeto
1. Baixe ou clone o projeto do GitHub.
2. Abra a pasta principal `sistemaescolar` no Visual Studio Code.
3. Abra o terminal integrado do VS Code.

## 4. Configurando o banco de dados
1. Abra o MySQL Workbench.
2. Conecte-se ao servidor MySQL.
3. Execute os scripts SQL disponíveis na pasta `BancoDeDados`, seguindo a ordem indicada nos arquivos.
4. Verifique se o banco `DB_SISTEMA_ESCOLAR` foi criado corretamente.

## 5. Configurando o arquivo .env
Na pasta principal do projeto, deve existir um arquivo chamado `.env`.

Configure as informações de conexão com o MySQL:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=sua_senha_mysql
DB_NAME=DB_SISTEMA_ESCOLAR
PORT=3000
JWT_SECRET=coloque_uma_chave_secreta_com_pelo_menos_32_caracteres
```

**Importante:** substitua `sua_senha_mysql` pela senha configurada no seu MySQL. A chave JWT_SECRET deve ter pelo menos 32 caracteres.

Não compartilhe o arquivo `.env` nem publique suas senhas no GitHub.

## 6. Instalando as dependências
No terminal, certifique-se de estar na pasta principal do projeto, onde está o `package.json`.

Execute:

```bash
npm install
```
Esse comando instala as dependências necessárias para executar o sistema.

## 7. Iniciando o sistema
Na mesma pasta principal, execute:

```bash
npm run dev
```

O Nodemon iniciará o servidor Node.js.
Para iniciar sem o Nodemon, utilize:

```bash
npm start
```

## 8. Acessando pelo navegador
Com o servidor em execução, abra o navegador e acesse:

http://localhost:3000

O sistema estará disponível enquanto o servidor estiver rodando.
Para encerrar a execução, volte ao terminal e pressione `Ctrl + C`.

## 9. Estrutura do projeto

```text
sistemaescolar/
│
├── BancoDeDados/
├── descricao/
├── Diagramas/
├── Sistema/
│   └── SistemaEscolar/
│       ├── public/
│       ├── src/
│       │   └── server.js
│       └── README.md
│
├── .env
├── .gitignore
├── package.json
└── package-lock.json
```

## 10. Observações

- O MySQL precisa estar em execução para que o sistema consiga acessar os dados.
- O arquivo `.env` deve estar configurado corretamente.
- Os dados cadastrados ficam armazenados no banco de dados MySQL.
- Com a configuração atual usando `localhost`, o banco de dados fica no próprio computador.
- Para acessar o sistema por outros computadores, será necessário configurar um servidor e um banco de dados compartilhado.