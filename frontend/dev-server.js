/* Servidor de desenvolvimento do front estático.
   - serve HTML/CSS/JS/imagens de frontend/
   - encaminha /api/* para o back-end real em http://127.0.0.1:3000
   Suba o back-end primeiro: cd ../backend && npm start */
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

function json(res, status, dados, headers = {}) {
  res.writeHead(status, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, headers))
  res.end(JSON.stringify(dados))
}

function proxy(req, res, url) {
  const opcoes = {
    hostname: '127.0.0.1', port: 3000, method: req.method,
    path: url.pathname + url.search,
    headers: Object.assign({}, req.headers, { host: '127.0.0.1:3000' }),
  }
  const pedido = http.request(opcoes, resposta => {
    res.writeHead(resposta.statusCode, resposta.headers)
    resposta.pipe(res)
  })
  pedido.on('error', () => json(res, 503, { message: 'Back-end indisponível na porta 3000.' }))
  if (req.method !== 'GET' && req.method !== 'HEAD') req.pipe(pedido)
  else pedido.end()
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
    return proxy(req, res, url)
  }
  return arquivoEstatico(req, res, url)
}).listen(PORTA, () => {
  console.log(`Front estático em http://localhost:${PORTA}  (API: back-end :3000)`)
})
