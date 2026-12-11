/* Servidor de desenvolvimento do front estático.
   - serve HTML/CSS/JS/imagens de frontend/
   - expõe /api/* com uma API de prévia idêntica ao banco atual
   Para ligar no back-end real: API_TARGET=backend node server.js  (proxy para :3000) */
const http = require('http')
const fs = require('fs')
const path = require('path')
const { URL } = require('url')

const RAIZ = __dirname
const PORTA = process.env.PORT || 5173
const ALIASES = {
  '/addServico': '/admin/add-servico.html',
  '/addProduto': '/admin/add-produto.html',
  '/agendamentosAll': '/admin/agendamentos.html',
  '/clienteAll': '/admin/clientes.html',
  '/pedidosAll': '/admin/pedidos.html',
}
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4', '.ico': 'image/x-icon', '.pdf': 'application/pdf',
}

// ---------- estado da prévia (os mesmos dados que o banco devolve hoje) ----------
const servicos = [
  { id: 11, nome: 'teste', preco: 27, duracao: 30, image: 'https://res.cloudinary.com/ogzqcesy/image/upload/v1789601993/uploads/usgnajskldt1zwi8qzgf.jpg' },
  { id: 12, nome: 'teste2', preco: 39, duracao: 45, image: 'https://res.cloudinary.com/ogzqcesy/image/upload/v1789602019/uploads/waqmqfo21mezgv4wiosi.jpg' },
]
const produtos = []
const agendamentos = []
let usuario = null

function cookie(req, nome) {
  const linha = req.headers.cookie || ''
  const parte = linha.split(';').map(s => s.trim()).find(s => s.startsWith(nome + '='))
  return parte ? decodeURIComponent(parte.slice(nome.length + 1)) : null
}

function json(res, status, dados, headers = {}) {
  res.writeHead(status, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, headers))
  res.end(JSON.stringify(dados))
}

function lerCorpo(req) {
  return new Promise(resolve => {
    let corpo = ''
    req.on('data', parte => { corpo += parte })
    req.on('end', () => {
      const tipo = req.headers['content-type'] || ''
      if (tipo.includes('application/json')) {
        try { resolve(JSON.parse(corpo || '{}')) } catch (e) { resolve({}) }
        return
      }
      const dados = {}
      new URLSearchParams(corpo).forEach((v, k) => { dados[k] = v })
      resolve(dados)
    })
  })
}

async function proxy(req, res, url) {
  const opcoes = {
    hostname: '127.0.0.1', port: 3000, method: req.method,
    path: '/api' === url.pathname.slice(0, 4) ? url.pathname.replace(/^\/api/, '') : url.pathname,
    headers: Object.assign({}, req.headers, { host: '127.0.0.1:3000' }),
  }
  const modulo = req.method === 'GET' || req.method === 'HEAD' ? require('http') : require('http')
  const p = modulo.request(opcoes, r => {
    res.writeHead(r.statusCode, r.headers)
    r.pipe(res)
  })
  p.on('error', () => json(res, 503, { message: 'Back-end indisponível na porta 3000.' }))
  if (req.method !== 'GET' && req.method !== 'HEAD') req.pipe(p)
  else p.end()
}

async function api(req, res, url) {
  const caminho = url.pathname.replace(/^\/api/, '')
  const metodo = req.method

  if (process.env.API_TARGET === 'backend') return proxy(req, res, url)

  if (metodo === 'GET' && caminho === '/me') return json(res, 200, usuario)
  if (metodo === 'GET' && caminho === '/servicos') return json(res, 200, servicos)
  if (metodo === 'GET' && caminho.startsWith('/servicos/')) {
    const id = caminho.split('/')[2]
    const achado = servicos.find(s => String(s.id) === id)
    return achado ? json(res, 200, achado) : json(res, 404, { message: 'Serviço não encontrado' })
  }
  if (metodo === 'GET' && caminho === '/produtos') return json(res, 200, produtos)
  if (metodo === 'GET' && caminho.startsWith('/produtos/')) {
    const id = caminho.split('/')[2]
    const achado = produtos.find(p => String(p.id) === id)
    return achado ? json(res, 200, achado) : json(res, 404, { message: 'Produto não encontrado' })
  }
  if (metodo === 'GET' && caminho === '/horarios-ocupados') return json(res, 200, [])
  if (metodo === 'GET' && caminho === '/fidelidade') {
    return json(res, 200, { contagemConcluidos: 0, beneficioDisponivel: false })
  }
  if (metodo === 'GET' && caminho === '/agendamentos') {
    if (!usuario) return json(res, 401, { message: 'Faça login' })
    return json(res, 200, agendamentos)
  }
  if (metodo === 'GET' && caminho.startsWith('/admin/')) {
    if (!usuario || !usuario.isAdmin) return json(res, 403, { message: 'Sem permissão' })
    if (caminho === '/admin/agendamentos') return json(res, 200, [])
    if (caminho === '/admin/clientes') return json(res, 200, [])
    if (caminho === '/admin/pedidos') return json(res, 200, [])
  }

  if (metodo === 'POST' && ['/login', '/register'].includes(caminho)) {
    const dados = await lerCorpo(req)
    const telefone = String(dados.telefone || '')
    if (!telefone || !dados.senha) return json(res, 400, { message: 'Telefone e senha são obrigatórios' })
    usuario = {
      id: 1,
      nome: dados.nome || 'Cliente The Barber',
      telefone,
      tipo_usuario: /admin/i.test(telefone) ? 'admin' : 'user',
      isAdmin: /admin/i.test(telefone),
    }
    return json(res, 200, { ok: true, redirect: '/', message: 'Logado com sucesso', user: usuario }, {
      'Set-Cookie': 'demo_token=1; Path=/; HttpOnly; SameSite=Lax',
    })
  }
  if (metodo === 'GET' && caminho === '/logout') {
    usuario = null
    return json(res, 200, { ok: true, redirect: '/login' }, {
      'Set-Cookie': 'demo_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0',
    })
  }
  if (metodo === 'POST' && (caminho === '/request-reset' || caminho.startsWith('/reset-password'))) {
    return json(res, 200, { ok: true, message: 'Solicitação enviada', redirect: '/redefinir' })
  }
  if (metodo === 'POST' && caminho === '/agendamentos') {
    if (!usuario) return json(res, 401, { message: 'Faça login para agendar' })
    const dados = await lerCorpo(req)
    agendamentos.push({
      id: agendamentos.length + 1,
      data: dados.data, hora: dados.hora, status: 'pendente',
      servicos: servicos.filter(s => String(s.id) === String(dados.servicosIds)),
    })
    return json(res, 200, { ok: true, redirect: '/agendamento' })
  }
  if (metodo === 'POST' && ['/carrinho', '/pedido', '/admin/servicos', '/admin/produtos',
    '/admin/servicos/editar', '/admin/servicos/excluir', '/admin/produtos/editar',
    '/admin/produtos/excluir', '/admin/concluir-agendamento'].includes(caminho)) {
    return json(res, 200, { ok: true, redirect: '/' })
  }
  return json(res, 404, { message: 'Rota de prévia não implementada: ' + caminho })
}

function arquivoEstatico(req, res, url) {
  let caminho
  try { caminho = decodeURIComponent(url.pathname) } catch (e) { caminho = url.pathname }

  const reset = caminho.match(/^\/reset-password\/([^/]+)$/)
  if (reset) {
    res.writeHead(302, { Location: '/reset-password.html?token=' + encodeURIComponent(reset[1]) })
    return res.end()
  }
  if (/^\/(css|js|imeg)\//.test(caminho)) caminho = '/public' + caminho
  if (caminho.startsWith('/editServico/')) caminho = '/admin/edit-servico.html'
  if (caminho.startsWith('/editProduto/')) caminho = '/admin/edit-produto.html'
  if (ALIASES[caminho]) caminho = ALIASES[caminho]
  if (caminho.endsWith('/')) caminho += 'index.html'
  let alvo = path.resolve(RAIZ, '.' + caminho)
  if (!alvo.startsWith(RAIZ)) { res.writeHead(403); return res.end() }

  let candidatos = [alvo]
  if (!path.extname(alvo)) candidatos = [alvo + '.html', path.join(alvo, 'index.html')]

  for (const candidato of candidatos) {
    if (fs.existsSync(candidato) && fs.statSync(candidato).isFile()) {
      const ext = path.extname(candidato).toLowerCase()
      const cabecalhos = { 'Content-Type': MIME[ext] || 'application/octet-stream' }
      if (ext === '.html') cabecalhos['Cache-Control'] = 'no-cache'
      res.writeHead(200, cabecalhos)
      return fs.createReadStream(candidato).pipe(res)
    }
  }
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
  res.end('404 — ' + caminho)
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost:' + PORTA)
  if (url.pathname.startsWith('/api/') || url.pathname === '/api') {
    return api(req, res, url).catch(() => json(res, 500, { message: 'Erro interno da prévia' }))
  }
  return arquivoEstatico(req, res, url)
}).listen(PORTA, () => {
  console.log(`Front estático em http://localhost:${PORTA}  (API: ${process.env.API_TARGET === 'backend' ? 'back-end :3000' : 'prévia local'})`)
})
