# The Barber — front-end estático + API

O front agora é um site estático (HTML/CSS/JS puro) que conversa com o back **somente por HTTP/JSON**.
O back-end continua intocado. Nenhuma cor, fonte, botão, texto ou layout foi alterado.

Sincronizado com a **versão mais recente do projeto**: CSS modular (`css/pages/*.css`),
programa de fidelidade, filtros de agendamentos/clientes, transição `bg-white-transition`
e o `editServico` reformulado.

## Estrutura

```
projeto-barbearia/
├── backend/     app.js, server.js, app/, api/index.js, config/, .env, node_modules, ...
└── frontend/    site estático
    ├── index.html, login.html, register.html, redefinir.html,
    │   reset-password.html, agendamento.html, carrinho.html, admin/*.html
    ├── public/     css/, js/ (main.js + api.js/app.js/demo-data.js), imeg/
    ├── server.js   servidor de desenvolvimento + API de prévia + proxy
    └── package.json
```

Os `.handlebars`, a pasta `public/` do back e o `vercel.json` foram removidos — o back está
sendo convertido para API e o front estático não depende mais de renderização no servidor.
Quando as rotas `/api/*` estiverem prontas, rode `API_TARGET=backend npm start` em `frontend/`.

Para subir o back: `cd backend && npm start` (porta 3000).

## Rodar

```sh
cd frontend
npm start
```

Abra **http://localhost:5173**. O servidor:

- serve os HTML/CSS/JS/imagens;
- responde `/api/*` com uma **API de prévia** que usa os mesmos dados do banco atual
  (serviços `teste`/`teste2`, produtos vazios, agendamentos vazios);
- com `API_TARGET=backend npm start`, encaminha `/api/*` para o Express na porta 3000.

Validei no navegador: home, login (com troca da navbar), agendamento completo e página de
agendamentos — sem erros no console, visual idêntico ao original.

> A API de prévia existe só para você ver o site funcionando enquanto o back não tem as
> rotas JSON. Assim que elas existirem, rode com `API_TARGET=backend` e a prévia sai do caminho.

## Contrato que o front espera do back

| Front chama | Back deve responder |
|---|---|
| `GET /api/me` | `null` ou `{ id, nome, tipo_usuario, isAdmin }` |
| `GET /api/servicos` | `[{ id, nome, preco, duracao, image }]` |
| `GET /api/servicos/:id` | o serviço (para editar) |
| `GET /api/produtos` | `[{ id, nome, preco, precoFormatado, image, descricao, link, estoque }]` |
| `GET /api/produtos/:id` | o produto (para editar) |
| `GET /api/horarios-ocupados?data=AAAA-MM-DD` | `[{ inicio, fim }]` |
| `GET /api/fidelidade` | `{ contagemConcluidos, beneficioDisponivel }` do cliente logado |
| `GET /api/agendamentos` | agendamentos do usuário logado |
| `GET /api/admin/agendamentos` · `/clientes` · `/pedidos` | listas administrativas |
| `POST /api/login` · `/register` · `/request-reset` · `/reset-password/:token` | `{ ok: true, redirect: "/", message? }` e cookie JWT |
| `GET /api/logout` | `{ ok: true, redirect: "/login" }` e limpa o cookie |
| `POST /api/agendamentos` | `{ ok: true, redirect: "/agendamento" }` (se houver benefício de fidelidade, consumir no servidor) |
| `GET /api/admin/clientes` | clientes com `agendamentosConcluidos`, `beneficioDisponivel`, `servicoBeneficiado` (para o painel admin) |
| `POST /api/carrinho` · `/pedido` | `{ ok: true, redirect: "/carrinho" }` |
| `POST /api/admin/servicos` · `/produtos` · `.../editar` · `.../excluir` · `/concluir-agendamento` | `{ ok: true, redirect: "/" }` |

Todas as chamadas usam `credentials: 'include'` (cookie JWT httpOnly). Erros devem vir com
status HTTP e corpo `{ message: "..." }` — o front mostra essa mensagem no `.flash-message`.

## O que precisa mudar no back-end da raiz (você faz, eu não mexi)

1. **`app.js`**: ✅ `app.engine('handlebars')`, `app.set('view engine')`, `app.set('views')`
   e `express.static('public')` já foram removidos. Manter `express.json()`,
   `express.urlencoded()`, cookie-parser, session/flash e CORS.
2. **CORS**: se o front estiver em outro domínio/porta, `app.use(cors({ origin: '<url-do-front>', credentials: true }))`
   (o pacote `cors` já está no `package.json`). Com proxy no mesmo domínio, não precisa.
3. **Controllers**: trocar `res.render('...')` por `res.json(...)`. Hoje os controllers de
   `agendamento`, `auth`, `cliente` e `servico` renderizam templates — viram JSON.
4. **Middlewares**: `checkToken` e `checkFuncao` hoje redirecionam para `/login` e respondem
   403 em JSON. Para API: responder `401 { message }` / `403 { message }`, sem redirect.
   `checkUser` continua popular `res.locals` ou passa a devolver o usuário no `/api/me`.
5. **Rotas faltantes** (referenciadas pelo front, mas ausentes nas routers):
   `/api/me`, `/api/fidelidade`, `/api/produtos`, `/api/carrinho`, `/api/pedido`,
   `/api/admin/pedidos`, `/api/horarios-ocupados`, `/api/admin/servicos` (e `/editar`,
   `/excluir`), `/api/admin/concluir-agendamento`. Reaproveitar os roteadores existentes,
   mudando só os caminhos e o ponto de montagem para `/api`.
6. **Flash**: como o front é estático, a mensagem deve voltar no JSON (`message`) ou num
   `GET /api/flash`. Hoje o flash só aparece dentro do template renderizado.
7. **Upload**: multipart/`multer` + Cloudinary continua igual; só trocar o `res.redirect`
   por JSON com `redirect`.
8. **`vercel.json`**: ✅ arquivo removido (não era mais usado). As dependências
   `express-handlebars` e `ejs` também saíram do `package.json`; rode `npm install` no
   `backend/` para sincronizar o `package-lock.json`.
9. **Programa de fidelidade (versão nova do projeto)**: o `main.js` original marca os pontos com
   `// CONECTAR COM OS DADOS REAIS AQUI`. O back precisa calcular e gravar a contagem de
   agendamentos **concluídos**, o benefício (11º serviço grátis) e o consumo do benefício —
   incluindo o campo `servicoBeneficiado` e os dados por cliente no painel admin. O front
   estático já lê `/api/fidelidade` e aplica o desconto na tela; sem essa parte do back, o
   desconto é só visual.
10. A imagem `fundoBranco.jpg` virou `fundoBranco.jpeg` na versão nova — os CSS e o HTML
    atualizados já usam o novo nome. Depois que tudo isso estiver pronto, a API de prévia
    do `frontend/server.js` pode ser desligada.

Depois que você aplicar isso, eu removo a API de prévia e deixo o front falando direto com
o back real.
