/* Renderização das telas a partir das respostas da API.
   HTML idêntico ao que o Handlebars gerava — a diferença é que os dados vêm de /api. */
(function () {
  const esc = (v) => String(v === undefined || v === null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  const money = (v) => 'R$ ' + Number(v || 0).toFixed(2).replace('.', ',')
  const preco = (v) => 'R$ ' + esc(v)
  const $ = (sel, root) => (root || document).querySelector(sel)

  function itensNav(user, isAdmin) {
    let itens = '<li><a href="/">Início</a></li><li><a href="/#produtos">Produtos</a></li>'
    if (user) {
      if (isAdmin) {
        itens += '<li><a href="/addProduto">+ Adicionar produto</a></li>'
        itens += '<li><a href="/addServico">+ Adicionar serviço</a></li>'
        itens += '<li><a href="/pedidosAll">Pedidos</a></li>'
        itens += '<li><a href="/agendamentosAll">Agendamentos</a></li>'
        itens += '<li><a href="/clienteAll">Clientes</a></li>'
      } else {
        itens += '<li><a href="/carrinho">Carrinho <span class="cart-count" id="cartCount" hidden>0</span></a></li>'
        itens += '<li><a href="/agendamento">Agendamento</a></li>'
        itens += '<li><a href="/contato">Contato</a></li>'
      }
      itens += '<li><a href="/logout" data-api-post="/logout">Logout</a></li>'
    } else {
      itens += '<li><a href="/login">Login</a></li><li><a href="/register">Cadastro</a></li>'
    }
    return itens
  }

  function setFlash(mensagem) {
    const el = $('#flashMessage')
    if (!el) return
    if (mensagem) { el.textContent = mensagem; el.hidden = false }
    else { el.textContent = ''; el.hidden = true }
  }

  // ---------- home: serviços + produtos ----------
  function htmlServicos(lista, user, isAdmin, fidelidade) {
    const tem = Array.isArray(lista) && lista.length > 0
    let itens = ''
    if (tem) {
      itens = '<ul class="service-list">'
      lista.forEach(s => {
        itens += `<li class="service-item">
                <label class="service-card" for="servico-${esc(s.id)}">
                    <input type="checkbox" name="servicosIds" id="servico-${esc(s.id)}" value="${esc(s.id)}" data-duracao="${esc(s.duracao)}" class="service-radio">
                    <span class="service-card-inner">
                        ${s.image ? `<img src="${esc(s.image)}" alt="${esc(s.nome)}">` : ''}
                        <h1>${esc(s.nome)}</h1>

                        <h2
                            class="fidelidade-preco-original"
                            data-fidelidade-preco="${esc(s.preco)}"
                        >
                            ${preco(s.preco)}
                        </h2>

                        <span class="fidelidade-preco-final" hidden></span>

                        ${isAdmin ? `<a href="/editServico/${esc(s.id)}" class="edit-link" onclick="event.stopPropagation()">Editar</a>` : ''}
                    </span>
                    <span class="check-badge">&#10003;</span>
                </label>
            </li>`
      })
      itens += '</ul>'
    } else {
      itens = '<div class="service-empty"><p>Nenhum serviço cadastrado no momento.</p>' +
        (isAdmin ? '<a href="/addServico" class="empty-link">Cadastrar serviço</a>' : '') + '</div>'
    }
    return `<div class="agendamento-page">
    <h1 class="page-title">Serviços The Barber</h1>
<p class="page-subtitle">
    A The Barber oferece serviços de barbearia com qualidade, dedicação e atenção aos detalhes. Trabalhamos com cortes masculinos e infantis, atendendo a diferentes estilos e preferências, sempre prezando pelo conforto, cuidado e satisfação de cada cliente. Localizada em Santo Antônio do Paraíso – PR, nossa barbearia tem o compromisso de proporcionar uma experiência que valoriza seu estilo e sua personalidade.
</p>

    <form
        class="form agendamento-form"
        action="/api/agendamentos"
        method="POST"
        autocomplete="off"
        data-api
        id="agendamentoForm"
        data-tem-servicos="${tem ? 'true' : 'false'}"
        data-url-ocupados="/api/horarios-ocupados"
        data-fidelidade-contagem="${esc(fidelidade && fidelidade.contagemConcluidos || 0)}"
        data-fidelidade-beneficio="${esc(fidelidade && fidelidade.beneficioDisponivel ? 'true' : 'false')}"
    >

        <label class="section-label">1. Escolha o serviço ${tem ? '' : '<span class="label-opcional">(Selecione pelo menos um serviço. Você pode combinar mais de um.)</span>'}</label>

        ${itens}

        <label class="section-label">2. Escolha a data</label>
        <div class="calendar-card" id="calendarCard">
            <div class="calendar-header">
                <button type="button" class="calendar-nav" id="prevMonth" aria-label="Mês anterior">&#8249;</button>
                <span class="calendar-month" id="calendarMonthLabel"></span>
                <button type="button" class="calendar-nav" id="nextMonth" aria-label="Próximo mês">&#8250;</button>
            </div>
            <div class="calendar-weekdays">
                <span>D</span><span>S</span><span>T</span><span>Q</span><span>Q</span><span>S</span><span>S</span>
            </div>
            <div class="calendar-grid" id="calendarGrid"></div>
        </div>
        <input type="hidden" name="data" id="dataInput" required>

        <label class="section-label">3. Escolha o horário</label>
        <div class="time-slots" id="timeSlots"></div>
        <input type="hidden" name="hora" id="horaInput" required>

        <p class="form-error" id="formError"></p>

        <input type="submit" value="Agendar" class="btn-agendar" id="submitBtn" disabled>
    </form>

    ${user && !isAdmin ? `<div class="fidelidade-area">
        <h2 class="fidelidade-titulo">
            Programa de fidelidade
        </h2>

        <section
            class="fidelidade-painel"
            id="fidelidadePainel"
            data-fidelidade-contagem="${esc(fidelidade && fidelidade.contagemConcluidos || 0)}"
            data-fidelidade-beneficio="${esc(fidelidade && fidelidade.beneficioDisponivel ? 'true' : 'false')}"
        >
            <p class="fidelidade-contador">
                Agendamentos concluídos:
                <strong id="fidelidadeContador">0/11</strong>
            </p>

            <p class="fidelidade-mensagem" id="fidelidadeMensagem">
                Complete 11 agendamentos para liberar o próximo serviço gratuito.
            </p>

            <span class="fidelidade-alerta" id="fidelidadeAlerta" hidden>
                O próximo serviço terá 100% de desconto
            </span>

            <div class="fidelidade-resumo" id="fidelidadeResumo" hidden>
                <p>
                    Total normal:
                    <strong id="fidelidadeTotalNormal">R$ 0,00</strong>
                </p>

                <p>
                    Total com benefício:
                    <strong id="fidelidadeTotalFinal">R$ 0,00</strong>
                </p>
            </div>
        </section>
    </div>` : ''}
</div>`
  }

  function htmlProdutos(lista, user, isAdmin) {
    const tem = Array.isArray(lista) && lista.length > 0
    let estoque = ''
    if (isAdmin) {
      let linhas = ''
      if (tem) {
        lista.forEach(p => {
          linhas += `<tr>
                        <td>${esc(p.nome)}</td>
                        <td>R$ ${esc(p.precoFormatado || Number(p.preco).toFixed(2).replace('.', ','))}</td>
                        <td><span class="estoque-badge" data-estoque="${esc(p.estoque)}">${esc(p.estoque)}</span></td>
                    </tr>`
        })
      }
      estoque = `<div class="produtos-admin-bar">
        <a href="/addProduto" class="produto-btn">+ Adicionar produto</a>
    </div>

    <div class="estoque-card">
        <h3 class="estoque-titulo">Controle de estoque</h3>
        ${tem ? `<div class="tabela-wrap">
            <table class="tabela">
                <thead>
                    <tr><th>Produto</th><th>Preço</th><th>Disponível</th></tr>
                </thead>
                <tbody>${linhas}</tbody>
            </table>
        </div>` : '<p class="produto-vazio">Nenhum produto cadastrado no momento.</p>'}
    </div>`
    }

    let cards = ''
    if (tem) {
      lista.forEach(p => {
        cards += `<li class="produto-card"
                data-id="${esc(p.id)}"
                data-nome="${esc(p.nome)}"
                data-preco="${esc(p.preco)}"
                data-image="${esc(p.image)}"
                data-estoque="${esc(p.estoque)}">
                ${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.nome)}">` : '<div class="produto-img">&#9986;</div>'}
                <h3>${esc(p.nome)}</h3>
                ${p.descricao ? `<p class="produto-descricao">${esc(p.descricao)}</p>` : ''}
                <span class="produto-preco">
                    R$ ${esc(p.precoFormatado || Number(p.preco).toFixed(2).replace('.', ','))}
                </span>

                <span class="produto-estoque">
                    Estoque: ${esc(p.estoque)}
                </span>

                ${p.link ? `<div class="produto-actions">
                    <a href="${esc(p.link)}" target="_blank" rel="noopener noreferrer" class="produto-btn">Ver produto</a>
                </div>` : ''}

                ${user && !isAdmin ? `<div class="produto-actions">
                    <label class="produto-selecionar">
                        <input type="checkbox" name="produtosIds" value="${esc(p.id)}" class="produto-check">
                        <span>Selecionar</span>
                    </label>
                </div>` : ''}

                ${isAdmin ? `<div class="produto-actions">
                    <a href="/editProduto/${esc(p.id)}" class="produto-btn produto-btn-edit">Editar</a>
                </div>` : ''}
            </li>`
      })
    }

    return `<section class="produtos-section" id="produtos">
    <h2 class="produtos-title">Produtos</h2>
    <p class="produtos-subtitle">Conheça os produtos disponíveis na barbearia</p>

    ${estoque}

    ${tem ? `<form action="/api/carrinho" method="POST" id="produtosForm" autocomplete="off">
        <ul class="produto-list">${cards}</ul>

        ${user && !isAdmin ? `<div class="carrinho-bar">
            <p class="carrinho-bar-info" id="produtosSelInfo">Nenhum produto selecionado</p>
            <input type="submit" value="Adicionar ao carrinho" class="btn-agendar" id="addCarrinhoBtn" disabled>
            <p class="carrinho-msg" id="produtosMsg"></p>
        </div>` : ''}
    </form>` : '<p class="produto-vazio">Nenhum produto cadastrado no momento.</p>'}
</section>`
  }

  // ---------- listas ----------
  function htmlAgendamentos(lista) {
    let itens = ''
    if (Array.isArray(lista) && lista.length) {
      lista.forEach(a => {
        let servicos = ''
        ;(a.servicos || []).forEach(s => {
          servicos += `<div class="servico">
                        <p>Nome: ${esc(s.nome)}</p>
                        <p>Preço: R$ ${esc(s.preco)}</p>
                    </div>`
        })
        itens += `<div class="agendamento-card">
                <div class="agendamento-card-header">
                    <h2>Agendamento #${esc(a.id)}</h2>
                    <span class="status-badge">${esc(a.status)}</span>
                </div>

                <div class="agendamento-info">
                    <p><strong>Data:</strong> ${esc(a.data)}</p>
                    <p><strong>Hora:</strong> ${esc(a.hora)}</p>
                </div>

                <h3 class="agendamento-servicos-titulo">Serviço</h3>
                ${servicos}
            </div>`
      })
    } else {
      itens = `<div class="agendamento-card agendamento-vazio">
                <p>Você ainda não possui agendamentos.</p>
                <a href="/">Agendar agora</a>
            </div>`
    }
    return `<div class="agendamento-page">
    <h1 class="page-title">Meus Agendamentos</h1>
    <p class="page-subtitle">Acompanhe abaixo os seus horários marcados no The Barber</p>

    <div class="agendamento-lista">${itens}</div>
</div>`
  }

  function htmlAdminAgendamentos(lista) {
    let itens = ''
    if (Array.isArray(lista) && lista.length) {
      lista.forEach(a => {
        let servicos = ''
        ;(a.servicos || []).forEach(s => {
          servicos += `<div class="servico">
                            <p>Nome: ${esc(s.nome)}</p>
                            <p>Preço: R$ ${esc(s.preco)}</p>
                        </div>`
        })
        const concluido = a.status === 'concluido'
        itens += `<div class="agendamento-card" data-agendamento-data="${esc(a.data)}">
                <div class="agendamento-card-header">
                    <h2>Agendamento #${esc(a.id)}</h2>
                    <span class="status-badge ${concluido ? 'status-concluido' : 'status-pendente'}">${esc(a.status)}</span>
                </div>

                <div class="agendamento-info">
                    <p><strong>Cliente:</strong> ${esc(a.cliente && a.cliente.nome)}</p>
                    <p><strong>Data:</strong> ${esc(a.data)}</p>
                    <p><strong>Hora:</strong> ${esc(a.hora)}</p>
                </div>

                ${(a.servicos || []).length ? `<h3 class="agendamento-servicos-titulo">Serviço</h3>${servicos}` : ''}

                ${concluido ? '' : `<form action="/api/admin/concluir-agendamento" method="post" class="concluir-form">
                        <input type="hidden" name="id" value="${esc(a.id)}">
                        <button type="submit" class="btn-concluir">Marcar como concluído</button>
                    </form>`}
            </div>`
      })
    } else {
      itens = '<div class="agendamento-card agendamento-vazio"><p>Nenhum agendamento encontrado.</p></div>'
    }
    return `<div class="agendamento-page">
    <h1 class="page-title">Agendamentos</h1>
    <p class="page-subtitle">Todos os horários marcados na barbearia</p>

    <div class="agendamento-filtro-data">
        <label for="filtro-data-agendamento">
            Pesquisar agendamentos por data
        </label>

        <div class="agendamento-filtro-controles">
            <input
                type="date"
                id="filtro-data-agendamento"
                aria-label="Pesquisar agendamentos por data"
            >

            <button type="button" id="limpar-filtro-data">
                Limpar
            </button>
        </div>
    </div>

    <div class="agendamento-lista">
        ${itens}
        ${Array.isArray(lista) && lista.length ? `<p class="agendamento-filtro-vazio" id="agendamento-filtro-vazio" hidden> Nenhum agendamento encontrado para esta data. </p>` : ''}
    </div>
</div>`
  }

  function htmlClientes(lista) {
    let itens = ''
    if (Array.isArray(lista) && lista.length) {
      lista.forEach(c => {
        itens += `<div class="agendamento-card" data-cliente-nome="${esc(c.nome)}">
                <div class="agendamento-card-header">
                    <h2>${esc(c.nome)}</h2>
                </div>

                <div class="agendamento-info">
                    <p><strong>Telefone:</strong> ${esc(c.telefone)}</p>

                    <div class="fidelidade-admin-info"
                        data-fidelidade-contagem="${esc(c.agendamentosConcluidos || 0)}"
                        data-fidelidade-beneficio="${esc(c.beneficioDisponivel ? 'true' : 'false')}"
                        data-fidelidade-servico="${esc(c.servicoBeneficiado || '')}">
                        <p>
                            <strong>Agendamentos concluídos:</strong>
                            <span class="fidelidade-admin-contador">0</span>
                        </p>

                        <p class="fidelidade-admin-beneficio" hidden>
                            Benefício disponível:
                            o próximo serviço terá 100% de desconto.
                        </p>

                        <p class="fidelidade-admin-servico" hidden>
                            <strong>Serviço beneficiado:</strong>
                            <span></span>
                        </p>
                    </div>
                </div>
            </div>`
      })
    } else {
      itens = '<div class="agendamento-card agendamento-vazio"><p>Nenhum cliente cadastrado.</p></div>'
    }
    return `<div class="agendamento-page">
    <h1 class="page-title">Clientes</h1>
    <p class="page-subtitle">Todos os clientes da barbearia</p>

    <div class="clientes-filtro">
        <label for="filtro-nome-cliente">
            Pesquisar cliente por nome
        </label>

        <input
            type="search"
            id="filtro-nome-cliente"
            placeholder="Digite o nome do cliente"
            autocomplete="off"
        >
    </div>

    <div class="agendamento-lista">
        ${itens}
        ${Array.isArray(lista) && lista.length ? `<p id="clientes-filtro-vazio" class="clientes-filtro-vazio" hidden> Nenhum cliente encontrado. </p>` : ''}
    </div>
</div>`
  }

  function htmlPedidos(lista) {
    let itens = ''
    if (Array.isArray(lista) && lista.length) {
      lista.forEach(p => {
        let produtos = ''
        ;(p.produtos || []).forEach(item => {
          produtos += `<div class="servico">
                            <p>Nome: ${esc(item.nome)}</p>
                            <p>Quantidade: ${esc(item.quantidade)}</p>
                        </div>`
        })
        itens += `<div class="agendamento-card">
                <div class="agendamento-card-header">
                    <h2>Pedido #${esc(p.id)}</h2>
                    <span class="status-badge">Finalizado</span>
                </div>
                <div class="agendamento-info">
                    <p><strong>Cliente:</strong> ${esc(p.cliente && p.cliente.nome)}</p>
                    <p><strong>Data:</strong> ${esc(p.data)}</p>
                    <p><strong>Hora:</strong> ${esc(p.hora)}</p>
                </div>
                <h3 class="agendamento-servicos-titulo">Produtos</h3>
                ${produtos}
            </div>`
      })
    } else {
      itens = '<div class="agendamento-card agendamento-vazio"><p>Nenhum pedido encontrado.</p></div>'
    }
    return `<div class="agendamento-page">
    <h1 class="page-title">Pedidos</h1>
    <p class="page-subtitle">Todos os pedidos finalizados pelos clientes</p>
    <div class="agendamento-lista">${itens}</div>
</div>`
  }

  // ---------- formulários: envio via API ----------
  function preencherEdicao(item) {
    document.querySelectorAll('[data-campo]').forEach(el => {
      const campo = el.dataset.campo
      const valor = item[campo]
      if (el.tagName === 'IMG') {
        el.src = valor || ''
        el.alt = item.nome || ''
        return
      }
      el.value = valor === undefined || valor === null ? '' : valor
    })
  }

  // mensagem que vem do back no JSON via para a próxima página como ?msg=...
  function irPara(destino, mensagem) {
    const url = new URL(destino || '/', location.origin)
    if (mensagem) url.searchParams.set('msg', mensagem)
    location.href = url.pathname + url.search + url.hash
  }

  function ligarFormularios() {
    document.querySelectorAll('form[data-api]').forEach(form => {
      form.addEventListener('submit', async (evento) => {
        evento.preventDefault()
        const btn = form.querySelector('[type="submit"]')
        if (btn) btn.disabled = true
        try {
          const resposta = await window.api.postForm(form.getAttribute('action'), form)
          irPara((resposta && resposta.redirect) || '/', resposta && resposta.message)
        } catch (erro) {
          setFlash(erro.message || 'Erro ao enviar. Tente novamente.')
          if (btn) btn.disabled = false
        }
      })
    })
    document.querySelectorAll('[data-api-get], [data-api-post]').forEach(link => {
      link.addEventListener('click', async (evento) => {
        evento.preventDefault()
        const usarPost = link.hasAttribute('data-api-post')
        const destino = link.getAttribute(usarPost ? 'data-api-post' : 'data-api-get')
        try {
          const resposta = usarPost ? await window.api.post(destino) : await window.api.get(destino)
          irPara((resposta && resposta.redirect) || '/login', resposta && resposta.message)
        } catch (erro) { location.href = '/login' }
      })
    })
  }

  async function iniciar() {
    let user = null
    let isAdmin = false
    try {
      const eu = await window.api.get('/me')
      user = eu
      isAdmin = Boolean(eu && (eu.isAdmin || eu.tipo_usuario === 'admin'))
    } catch (erro) { /* sem login */ }

    const nav = $('header nav ul')
    if (nav) {
      const novo = itensNav(user, isAdmin)
      const atual = nav.innerHTML.replace(/\s+/g, ' ').trim()
      if (atual !== novo.replace(/\s+/g, ' ').trim()) {
        nav.innerHTML = novo
        window.dispatchEvent(new Event('barber:nav'))
      }
    }

    const params = new URLSearchParams(location.search)
    if (params.get('msg')) setFlash(params.get('msg'))

    const pagina = document.body.dataset.page || ''
    const main = $('main')
    if (main) {
      const comoLista = (valor, chave, fallback) => Array.isArray(valor) ? valor : (valor && Array.isArray(valor[chave]) ? valor[chave] : fallback)
      if (pagina === 'home') {
        const respostaServicos = await window.api.getOr('/servicos', window.DEMO.servicos)
        const servicos = comoLista(respostaServicos, 'servicos', window.DEMO.servicos)
        const produtos = await window.api.getOr('/produtos', window.DEMO.produtos)
        const fidelidade = await window.api.getOr('/fidelidade', window.DEMO.fidelidade)
        main.innerHTML = htmlServicos(servicos, user, isAdmin, fidelidade) + htmlProdutos(produtos, user, isAdmin)
      } else if (pagina === 'agendamento') {
        const resposta = await window.api.getOr('/agendamentos', window.DEMO.agendamentos)
        main.innerHTML = htmlAgendamentos(comoLista(resposta, 'agendamento', window.DEMO.agendamentos))
      } else if (pagina === 'admin-agendamentos') {
        const resposta = await window.api.getOr('/admin/agendamentos', window.DEMO.admin.agendamentos)
        main.innerHTML = htmlAdminAgendamentos(comoLista(resposta, 'agendamentoAll', window.DEMO.admin.agendamentos))
      } else if (pagina === 'admin-clientes') {
        const resposta = await window.api.getOr('/admin/clientes', window.DEMO.admin.clientes)
        main.innerHTML = htmlClientes(comoLista(resposta, 'clientesAll', window.DEMO.admin.clientes))
      } else if (pagina === 'admin-pedidos') {
        const resposta = await window.api.getOr('/admin/pedidos', window.DEMO.admin.pedidos)
        main.innerHTML = htmlPedidos(comoLista(resposta, 'pedidos', window.DEMO.admin.pedidos))
      }
    }

    if (pagina === 'reset-password') {
      const token = params.get('token') || ''
      const form = $('form')
      if (form) form.action = '/api/reset-password/' + encodeURIComponent(token)
    }

    if (pagina === 'edit-servico' || pagina === 'edit-produto') {
      const id = params.get('id') || (location.pathname.match(/\/(\d+)/) || [])[1] || ''
      const base = pagina === 'edit-servico' ? '/admin/servicos/' : '/produtos/'
      try {
        const item = await window.api.get(base + encodeURIComponent(id))
        preencherEdicao(item)
      } catch (erro) { /* item não encontrado: mantém os campos vazios */ }
    }

    ligarFormularios()
    window.__barberReady = true
    window.dispatchEvent(new Event('barber:ready'))
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar)
  else iniciar()
})()
