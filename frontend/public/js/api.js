/* Camada de comunicação com o back-end.
   Toda chamada passa por aqui. Em produção, aponta para o back-end real. */
(function () {
  const BASE = window.API_BASE || '/api'

  function caminho(path) {
    if (path.startsWith(BASE + '/')) return path.slice(BASE.length)
    if (path.startsWith(BASE)) return ''
    return path.startsWith('/') ? path : '/' + path
  }

  async function request(path, options = {}) {
    const destino = BASE + caminho(path)
    const init = {
      method: options.method || 'GET',
      credentials: 'include',
      headers: Object.assign({ Accept: 'application/json' }, options.headers || {}),
    }
    if (options.body !== undefined) {
      if (options.body instanceof FormData) {
        init.body = options.body
      } else {
        init.headers['Content-Type'] = 'application/json'
        init.body = JSON.stringify(options.body)
      }
    }
    const resp = await fetch(destino, init)
    const texto = await resp.text()
    let dados = null
    try { dados = texto ? JSON.parse(texto) : null } catch (e) { dados = texto }
    if (!resp.ok) {
      const erro = new Error((dados && dados.message) || ('HTTP ' + resp.status))
      erro.status = resp.status
      erro.dados = dados
      throw erro
    }
    return dados
  }

  const api = {
    get: (path) => request(path),
    post: (path, body) => request(path, { method: 'POST', body }),
    postForm: (path, form) => {
      const dados = {}
      new FormData(form).forEach((valor, chave) => {
        const v = (typeof File !== 'undefined' && valor instanceof File) ? valor.name : valor
        if (Object.prototype.hasOwnProperty.call(dados, chave)) {
          dados[chave] = Array.isArray(dados[chave]) ? dados[chave].concat(v) : [dados[chave], v]
        } else {
          dados[chave] = v
        }
      })
      return request(path, { method: 'POST', body: dados })
    },
    request,
  }

  // Busca com fallback para os dados da prévia enquanto o back-end não tem a rota.
  api.getOr = async function (path, fallback) {
    try {
      const dados = await api.get(path)
      return dados === null || dados === undefined ? fallback : dados
    } catch (erro) {
      if (erro.status === 401) throw erro
      window.__USANDO_PREVIA = true
      return fallback
    }
  }

  window.api = api
})()
