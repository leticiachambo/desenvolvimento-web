# GTA VI Explorer — Aplicação Full-Stack

| | |
|---|---|
| **Integrante** | Letícia Souza dos Santos Chambó |
| **Disciplina** | Desenvolvimento Web (FACET-SNP-307) — UNEMAT, Campus Sinop — 2026/2 |
| **Professor** | Prof. Dr. Ivan Luiz Pedroso Pires |
| **Avaliação** | Avaliação Final — Aplicação Full-Stack Integrada (Frontend + Backend) |
| **Autenticação escolhida** | **Opção A: JWT** (login com e-mail e senha, senha com hash bcrypt) |

---

## Tema e descrição

**GTA VI Explorer** é um catálogo colaborativo do universo de **Grand Theft Auto VI**, com personagens, locais,
veículos e vestuário do estado de Leonida.

- **Visitantes** podem explorar o catálogo: listar, buscar, filtrar por categoria, ordenar e ver os detalhes de cada item.
- **Usuários logados** podem **cadastrar** novos itens e **editar ou excluir os itens que eles mesmos cadastraram**.
  O dono do item é definido pelo token JWT, nunca pelo corpo da requisição.

O frontend (HTML, CSS, Bootstrap e JavaScript) consome uma **API REST própria** em Node.js/Express, que guarda os
dados em um banco **MySQL**.

> Este projeto continua o catálogo AJAX da atividade anterior. A versão antiga continua disponível no commit
> [`6bb4d1f`](https://github.com/leticiachambo/desenvolvimento-web/tree/6bb4d1fd89220c06ce0624be68366e253b75d848).

---

## Tecnologias

| Parte | Tecnologias |
|---|---|
| **Frontend** | HTML5 semântico, CSS3, Bootstrap 5.3 e Bootstrap Icons (CDN), JavaScript puro (Fetch API, `async/await`, DOM) |
| **Backend** | Node.js 18+, Express 5, `express.Router()`, ES Modules, `nodemon` |
| **Banco de dados** | MySQL 8, acessado com `mysql2/promise` e pool de conexões |
| **Autenticação** | JWT (`jsonwebtoken`) com expiração e senhas com hash (`bcryptjs`) |
| **Configuração e segurança** | `dotenv` (`.env`), `cors` restrito às origens do frontend, consultas parametrizadas com `?` |

> O `bcryptjs` é a versão em JavaScript puro do `bcrypt`. Ele gera o mesmo tipo de hash (`$2b$...`) e não precisa
> compilar nada na instalação, o que evita erros de `npm install` no Windows.

---

## Estrutura do repositório

```
desenvolvimento-web/
├── README.md
├── .gitignore               ← node_modules/, .env e chaves fora do Git
├── frontend/
│   ├── index.html           ← página única (Bootstrap)
│   ├── css/style.css        ← identidade visual do tema
│   ├── js/main.js           ← fetch + async/await + DOM + sessão JWT
│   └── img/                 ← imagens dos itens de exemplo
└── backend/
    ├── package.json         ← "type": "module" e script "dev" com nodemon
    ├── server.js            ← middlewares + app.use(rotas) + listen
    ├── .env.example         ← nomes das variáveis, sem valores reais
    ├── banco.sql            ← CREATE DATABASE/TABLE + INSERTs de exemplo
    ├── db/mysql.js          ← pool de conexões (mysql2/promise)
    ├── middlewares/auth.js  ← valida o token JWT (exigirLogin)
    ├── routes/
    │   ├── auth.js          ← /auth/registro, /auth/login, /auth/me
    │   └── itens.js         ← /itens (CRUD)
    └── controllers/
        ├── authController.js   ← cadastro, login, perfil
        └── itensController.js  ← regras de validação + SQL do CRUD
```

---

## Banco de dados

Duas tabelas relacionadas:

| Tabela | Campos principais |
|---|---|
| `usuarios` | `id`, `nome`, `email` (único), `senha_hash` (bcrypt), `criado_em` |
| `itens` | `id`, `titulo`, `categoria` (Personagens, Locais, Veículos ou Vestuário), `resumo`, `descricao`, `imagem`, **`usuario_id` → `usuarios.id`** (chave estrangeira), `criado_em`, `atualizado_em` |

O `banco.sql` cria o banco `gtavi_explorer`, as duas tabelas, **2 usuários** e **26 itens** de exemplo.

**Usuários de exemplo:**

| E-mail | Senha | Observação |
|---|---|---|
| `admin@gtavi.com` | `vicecity123` | Dono dos 26 itens de exemplo |
| `visitante@gtavi.com` | `leonida123` | Não tem itens. Serve para testar que um usuário não altera itens de outro |

---

## Como criar o banco e executar o projeto

### Pré-requisitos
- **Node.js 18 ou superior** (`node -v`)
- **MySQL 8** em execução (MySQL Server, XAMPP, Docker etc.)
- Conexão com a internet, para o Bootstrap carregar pela CDN

### 1. Clonar o repositório
```bash
git clone https://github.com/leticiachambo/desenvolvimento-web.git
cd desenvolvimento-web
```

### 2. Criar o banco de dados
Use **uma** das opções:

- **Terminal (Linux, macOS ou Prompt de Comando do Windows):**
  ```bash
  mysql -u root -p < backend/banco.sql
  ```
- **PowerShell (Windows)**, que não aceita o `<`:
  ```powershell
  cmd /c "mysql -u root -p < backend\banco.sql"
  ```
- **MySQL Workbench:** *File → Open SQL Script…* → abra `backend/banco.sql` → execute com o raio (⚡).

> ⚠️ O script começa com `DROP DATABASE IF EXISTS gtavi_explorer`, ou seja, recria o banco do zero.

### 3. Configurar e iniciar a API (backend)
```bash
cd backend
npm install
cp .env.example .env        # no Windows: copy .env.example .env
```
Abra o arquivo `.env` e preencha:

| Variável | O que colocar |
|---|---|
| `DB_USER` / `DB_PASSWORD` | Usuário e senha do seu MySQL (ex.: `root` e a sua senha). **Se a senha tiver `#` ou espaços, coloque entre aspas:** `DB_PASSWORD="minha#senha"` |
| `JWT_SECRET` | Um texto longo e aleatório. Para gerar um: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `CORS_ORIGIN` | Endereços do frontend. O padrão já aceita as portas `5500` e `8000` |

Depois, inicie a API:
```bash
npm run dev
```
Devem aparecer `API rodando em http://localhost:3000` e `Conectado ao MySQL (banco "gtavi_explorer")`. Se aparecer
"Não foi possível conectar ao MySQL", confira o usuário e a senha no `.env`. Para conferir a API, abra
<http://localhost:3000/itens> no navegador.

### 4. Abrir o frontend
O frontend é separado do backend e precisa ser servido por HTTP. Em **outro terminal**, na raiz do projeto, use **uma** das opções:

- **VS Code + Live Server:** clique com o botão direito em `frontend/index.html` → **Open with Live Server**
  (abre em `http://127.0.0.1:5500`).
- **Node:** `npx serve -l 5500 frontend` → <http://localhost:5500>
- **Python:** `python -m http.server 5500 -d frontend` → <http://localhost:5500>

> Se usar outra porta, adicione o endereço em `CORS_ORIGIN` no `.env` e reinicie a API.
> O endereço da API usado pelo frontend fica no início de `frontend/js/main.js` (`API_URL`).

Abra <http://localhost:5500> e entre com `admin@gtavi.com` / `vicecity123`.

### 5. Ligar de novo nos próximos dias
Depois da primeira instalação, os passos 1 a 3 (banco, `npm install` e `.env`) **não precisam ser repetidos**.
Basta garantir que o MySQL está ligado (normalmente ele inicia com o computador) e abrir **dois terminais**:

| Terminal | Pasta | Comando | Deixe aberto enquanto usa |
|---|---|---|---|
| 1 — API | `backend` | `npm run dev` | ✅ |
| 2 — Site | raiz do projeto (onde ficam `backend` e `frontend`) | `npx serve -l 5500 frontend` | ✅ |

Depois, abra <http://localhost:5500>. Para desligar, aperte **Ctrl+C** em cada terminal.

> **Dica no Windows:** para abrir o terminal já dentro da pasta certa, entre nela pelo Explorador de Arquivos,
> clique na barra de endereço, digite `cmd` e aperte **Enter**.

### Problemas comuns (Windows)

| Sintoma | Solução |
|---|---|
| Ao digitar `npm ...`, aparece um texto de script (`if ! [ -x "$NODE_EXE" ]...`) ou o terminal fecha | Use `npm.cmd` e `npx.cmd` no lugar de `npm` e `npx`. Ex.: `npm.cmd run dev` e `npx.cmd serve -l 5500 frontend` |
| `Não foi possível conectar ao MySQL: Access denied` | Usuário ou senha errados no `.env`. Se a senha tiver `#`, coloque entre aspas: `DB_PASSWORD="minha#senha"` |
| Login dá "Erro no servidor" e o terminal mostra `secretOrPrivateKey must have a value` | O `JWT_SECRET` está vazio. Preencha no `.env`, ou rode na pasta `backend`: `echo JWT_SECRET=um-texto-longo-qualquer>> .env`. Depois reinicie a API (Ctrl+C e `npm run dev`) |
| O site mostra "Não foi possível conectar à API" | O terminal da API foi fechado. Rode `npm run dev` de novo na pasta `backend` |
| Alterei o `.env` e nada mudou | O `nodemon` não percebe mudanças no `.env`. Reinicie a API (Ctrl+C e `npm run dev`) |
| O Bloco de Notas salvou como `.env.txt` | Salve de novo escolhendo **Tipo: Todos os arquivos** e o nome exato `.env` |

---

## Endpoints da API

URL base: `http://localhost:3000`. 🔒 = exige o cabeçalho `Authorization: Bearer <token>`.

| Método e rota | Função | Status |
|---|---|---|
| `POST /auth/registro` | Cria uma conta (`nome`, `email`, `senha`) e devolve `{ token, usuario }` | 201, 400, 409, 500 |
| `POST /auth/login` | Confere e-mail e senha no banco e devolve `{ token, usuario }` | 200, 400, 401, 500 |
| `GET /auth/me` 🔒 | Devolve o usuário do token (usado para restaurar a sessão) | 200, 401, 500 |
| `GET /itens?busca=…&categoria=…&ordem=asc\|desc` | Lista os itens. A busca (`LIKE ?` em título e resumo), o filtro e a ordenação (`ORDER BY titulo`) são feitos **no SQL** | 200, 400, 500 |
| `GET /itens/:id` | Busca um item | 200, 404, 500 |
| `POST /itens` 🔒 | Cria um item. O dono vem do token (`req.usuario.id`) | 201, 400, 401, 500 |
| `PUT /itens/:id` 🔒 | Atualiza um item (só o dono) | 200, 400, 401, 403, 404, 500 |
| `DELETE /itens/:id` 🔒 | Remove um item (só o dono) | 200, 401, 403, 404, 500 |

**Corpo de `POST/PUT /itens`:**
```json
{
  "titulo": "Jet Ski de Vice Beach",
  "categoria": "Veículos",
  "resumo": "Moto aquática perfeita para as praias de Vice City.",
  "descricao": "Texto opcional, com parágrafos separados por linha em branco.",
  "imagem": "img/veiculos/squalo.jpg"
}
```

**Regras de validação** (a API responde 400 com a lista de problemas em `detalhes`):
- `titulo`: 2 a 100 caracteres
- `categoria`: `Personagens`, `Locais`, `Veículos` ou `Vestuário`
- `resumo`: 10 a 255 caracteres
- `descricao`: opcional, até 5000 caracteres
- `imagem`: opcional, URL `http(s)://` ou caminho começando com `img/`

**Exemplos de erro:**
```json
{ "erro": "Token não informado. Faça login para continuar." }
{ "erro": "Dados inválidos", "detalhes": ["titulo deve ter entre 2 e 100 caracteres"] }
```

---

## Autenticação (Opção A: JWT)

1. `POST /auth/login` busca o usuário pelo e-mail e compara a senha com `bcrypt.compare`. As senhas ficam no banco
   apenas como hash.
2. Se a senha estiver correta, o servidor gera o token com `jwt.sign({ id, nome, email }, JWT_SECRET, { expiresIn })`.
   O segredo e a validade (`JWT_EXPIRES_IN`, padrão `2h`) vêm do `.env`.
3. O frontend guarda o token no `localStorage` e o envia em toda requisição como `Authorization: Bearer <token>`.
4. O middleware `exigirLogin` (`backend/middlewares/auth.js`) valida o token com `jwt.verify` dentro de `try/catch`.
   Sem token, ou com token inválido ou expirado, responde **401** e interrompe a requisição com `return`.
5. Na tela, um **401** encerra a sessão e abre o login com o aviso "Sua sessão expirou".

---

## Segurança

- **SQL Injection:** todas as consultas usam marcadores `?` do `mysql2`. A ordenação usa lista fechada
  (`ASC`/`DESC`), porque `ORDER BY` não aceita `?`.
- **Segredos:** ficam no `.env`, que está no `.gitignore`. Só o `.env.example` (sem valores) é versionado.
- **CORS:** só os endereços listados em `CORS_ORIGIN` podem chamar a API pelo navegador.
- **Dono do registro:** `usuario_id` sempre vem do token. Um `usuario_id` enviado no corpo é ignorado, e editar ou
  excluir item de outra pessoa retorna **403**.
- **XSS:** o frontend escapa todo texto vindo da API antes de inserir no HTML.

---

## Roteiro de teste (checklist da avaliação)

1. **Sem login:** a lista aparece, e os botões "Novo item", editar e excluir não aparecem. Uma requisição direta
   sem token retorna **401**:
   ```bash
   curl -i -X POST http://localhost:3000/itens -H "Content-Type: application/json" -d "{\"titulo\":\"x\"}"
   ```
2. **Busca e ordenação:** digite `vice` na busca (8 itens), troque para **Z → A** e escolha a categoria **Locais**
   (6 itens). Na aba *Network* do DevTools, veja `GET /itens?ordem=desc&busca=vice...`.
3. **Lista vazia:** busque `xyzabc` e veja a mensagem "Nenhum item encontrado".
4. **Login:** clique em **Entrar** e use `admin@gtavi.com` / `vicecity123`. Aparecem o avatar, o nome, o e-mail e o
   botão **Sair**.
5. **Formulário vazio:** clique em **Novo item** → **Salvar** sem preencher. O frontend destaca os campos. Pela API, o
   envio vazio retorna **400** com a lista de erros.
6. **Criar, editar e excluir:** cadastre um item, edite o título e exclua (há uma confirmação antes). A lista
   atualiza sem recarregar a página, e as requisições levam `Authorization: Bearer`.
7. **Itens de outro usuário:** saia e entre como `visitante@gtavi.com` / `leonida123`. Os itens do admin não têm
   botões de editar e excluir, e pela API a tentativa retorna **403**.
8. **Persistência:** pare a API (Ctrl+C), rode `npm run dev` de novo e recarregue a página. Os dados continuam lá.
9. **Erros:** com a API desligada, a tela mostra "Não foi possível conectar à API" com o botão **Tentar novamente**.
   Com o MySQL desligado, a API responde **500** e a tela mostra "Erro no servidor".

---

## Fontes e créditos

| Recurso | Fonte |
|---|---|
| Informações dos itens de exemplo | Site oficial (<https://www.rockstargames.com/VI>) e trailers de GTA VI. Textos escritos pela autora |
| Imagens (`frontend/img/`) | Material oficial de divulgação de GTA VI, **© Rockstar Games / Take-Two Interactive**, usado só para fins educacionais |
| Bootstrap 5.3.3 e Bootstrap Icons 1.11.3 | <https://getbootstrap.com> (licença MIT), via CDN jsDelivr |
| Express, mysql2, jsonwebtoken, bcryptjs, cors, dotenv, nodemon | Pacotes npm de código aberto (licença MIT) |

> GTA, Grand Theft Auto e as marcas e imagens relacionadas pertencem à Rockstar Games e à Take-Two Interactive.
> Projeto acadêmico, sem vínculo com essas empresas.
