// ========== main.js ==========
// Lógica de interface do formulário de agendamento (serviço + data + horário)

function iniciarAgendamento() {
    const form = document.getElementById('agendamentoForm')
    if (!form) return // esta página não é a de agendamento, encerra o script

    const calendarGrid = document.getElementById('calendarGrid')
    const calendarMonthLabel = document.getElementById('calendarMonthLabel')
    const prevMonthBtn = document.getElementById('prevMonth')
    const nextMonthBtn = document.getElementById('nextMonth')
    const dataInput = document.getElementById('dataInput')
    const timeSlotsWrapper = document.getElementById('timeSlots')
    const horaInput = document.getElementById('horaInput')
    const submitBtn = document.getElementById('submitBtn')
    const formError = document.getElementById('formError')

    // quando não há serviços cadastrados, a escolha de serviço vira opcional
    const radios = form.querySelectorAll('.service-radio')
    const temServicos = form.getAttribute('data-tem-servicos') === 'true' && radios.length > 0

    const meses = [
        'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
        'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ]

    const horariosDisponiveis = [
        '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
        '11:00', '11:30', '13:00', '13:30', '14:00', '14:30',
        '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
        '18:00', '18:30'
    ]
        // ===== bloqueio de horários (já passou / já agendado / passa do fechamento) =====
    const FECHAMENTO = 19 * 60 // fechamento às 19:00
    const DURACAO_PADRAO = 30         // minutos; só é usado se o back-end mandar apenas "HH:MM"
    const urlOcupados = form.getAttribute('data-url-ocupados')
    let ocupados = []                 // agendamentos do dia escolhido: [{ inicio, fim }] em minutos

    const mensagensBloqueio = {
        passou: 'Esse horário já passou. Escolha um horário mais tarde.',
        ocupado: 'Esse horário já está ocupado. Escolha outro horário.',
        fechamento: 'Com o(s) serviço(s) escolhido(s), esse horário passa do horário de atendimento. Escolha um horário mais cedo.'
    }


    const hoje = new Date()
    hoje.setHours(0, 0, 0, 0)

    let anoAtual = hoje.getFullYear()
    let mesAtual = hoje.getMonth()

    function formatarData(ano, mes, dia) {
        const mesFormatado = String(mes + 1).padStart(2, '0')
        const diaFormatado = String(dia).padStart(2, '0')
        return `${ano}-${mesFormatado}-${diaFormatado}`
    }

    function limparErro() {
        if (formError) formError.textContent = ''
    }

    function servicoValido() {
        if (temServicos && Boolean(form.querySelector('.service-radio:checked'))){
            return true
        }
        return false
    }

    function atualizarBotaoSubmit() {
        const habilitar = servicoValido() && Boolean(dataInput.value) && Boolean(horaInput.value)
        submitBtn.disabled = !habilitar
        if (habilitar) limparErro()
    }
    // "09:30" ou "09:30:00" -> 570
    function paraMinutos(texto) {
        const partes = String(texto).split(':').map(Number)
        return (partes[0] * 60) + (partes[1] || 0)
    }

    // soma da duração (em minutos) dos serviços marcados
    function duracaoEscolhida() {
        let total = 0
        form.querySelectorAll('.service-radio:checked').forEach((radio) => {
            total += Number(radio.getAttribute('data-duracao')) || 0
        })
        return total
    }

    // diz por que um horário está bloqueado ('' = livre)
    function motivoBloqueio(horario) {
        const dataEscolhida = dataInput.value
        if (!dataEscolhida) return ''

        const inicio = paraMinutos(horario)
        const agora = new Date()
        const dataDeHoje = formatarData(agora.getFullYear(), agora.getMonth(), agora.getDate())
        if (dataEscolhida === dataDeHoje && inicio <= (agora.getHours() * 60) + agora.getMinutes()) {
            return 'passou'
        }

        const fim = inicio + Math.max(duracaoEscolhida(), 1)
        if (fim > FECHAMENTO) return 'fechamento'

        // mesma regra do back-end: existe conflito se começa antes do outro terminar e termina depois do outro começar
        const conflito = ocupados.some((o) => inicio < o.fim && fim > o.inicio)
        if (conflito) return 'ocupado'

        return ''
    }

    // aceita [{ inicio: "09:00", fim: "09:40" }] ou só ["09:00", "10:30"]
    function normalizarOcupado(item) {
        if (typeof item === 'string') {
            const inicio = paraMinutos(item)
            return { inicio, fim: inicio + DURACAO_PADRAO }
        }
        if (item && item.inicio) {
            const inicio = paraMinutos(item.inicio)
            return { inicio, fim: item.fim ? paraMinutos(item.fim) : inicio + DURACAO_PADRAO }
        }
        return null
    }

    // busca no servidor os horários já agendados no dia (se a rota não existir, nada é bloqueado por agendamento)
    async function carregarOcupados(dataEscolhida) {
        if (!urlOcupados || !dataEscolhida) return
        try {
            const resposta = await fetch(urlOcupados + '?data=' + encodeURIComponent(dataEscolhida), {
                headers: { Accept: 'application/json' },
                credentials: 'same-origin'
            })
            if (!resposta.ok) return
            const lista = await resposta.json()
            if (dataInput.value !== dataEscolhida) return // a pessoa já trocou de dia
            ocupados = (Array.isArray(lista) ? lista : []).map(normalizarOcupado).filter(Boolean)
        } catch (erro) {
            return
        }
        renderizarHorarios()
    }
    function renderizarCalendario() {
        calendarGrid.innerHTML = ''
        calendarMonthLabel.textContent = `${meses[mesAtual]} ${anoAtual}`

        const primeiroDiaSemana = new Date(anoAtual, mesAtual, 1).getDay()
        const totalDiasNoMes = new Date(anoAtual, mesAtual + 1, 0).getDate()

        for (let i = 0; i < primeiroDiaSemana; i++) {
            const vazio = document.createElement('span')
            vazio.className = 'calendar-day empty'
            calendarGrid.appendChild(vazio)
        }

        for (let dia = 1; dia <= totalDiasNoMes; dia++) {
            const dataDoDia = new Date(anoAtual, mesAtual, dia)
            dataDoDia.setHours(0, 0, 0, 0)
            const valorData = formatarData(anoAtual, mesAtual, dia)

            const botaoDia = document.createElement('button')
            botaoDia.type = 'button'
            botaoDia.className = 'calendar-day'
            botaoDia.textContent = String(dia)
            botaoDia.setAttribute('data-value', valorData)

                       const passado = dataDoDia < hoje
             const domingo = dataDoDia.getDay() === 0 // barbearia fechada aos domingos
              const agora = new Date()
              const hojeEncerrado = dataDoDia.getTime() === hoje.getTime() &&
                ((agora.getHours() * 60) + agora.getMinutes()) >= paraMinutos(horariosDisponiveis[horariosDisponiveis.length - 1])
            if (passado || domingo || hojeEncerrado) {
                botaoDia.classList.add('disabled')
                botaoDia.disabled = true
            }

            if (dataDoDia.getTime() === hoje.getTime()) {
                botaoDia.classList.add('today')
            }

            if (dataInput.value === valorData) {
                botaoDia.classList.add('selected')
            }

            botaoDia.addEventListener('click', () => {
                calendarGrid.querySelectorAll('.calendar-day.selected').forEach((el) => el.classList.remove('selected'))
                botaoDia.classList.add('selected')
                               dataInput.value = valorData
                horaInput.value = ''
                ocupados = []
                renderizarHorarios()
                carregarOcupados(valorData)
                limparErro()
                atualizarBotaoSubmit()
            })

            calendarGrid.appendChild(botaoDia)
        }

        if (prevMonthBtn) {
            const eMesAtual = (anoAtual === hoje.getFullYear() && mesAtual === hoje.getMonth())
            prevMonthBtn.disabled = eMesAtual
        }
    }

        function renderizarHorarios() {
        // se o horário que estava marcado ficou indisponível (passou, alguém agendou, mudou o serviço), desmarca e avisa
        if (horaInput.value && motivoBloqueio(horaInput.value)) {
            horaInput.value = ''
            atualizarBotaoSubmit()
            if (formError) formError.textContent = 'O horário escolhido ficou indisponível. Escolha outro horário.'
        }

        timeSlotsWrapper.innerHTML = ''
        horariosDisponiveis.forEach((horario) => {
            const motivo = motivoBloqueio(horario)
            const botaoHorario = document.createElement('button')
            botaoHorario.type = 'button'
            botaoHorario.className = 'time-slot'
            botaoHorario.textContent = horario
            botaoHorario.setAttribute('data-value', horario)

            if (motivo) {
                // fica bloqueado (cinza), mas continua clicável: se a pessoa clicar, aparece o aviso
                botaoHorario.classList.add('disabled')
                botaoHorario.setAttribute('aria-disabled', 'true')
            } else if (horaInput.value === horario) {
                botaoHorario.classList.add('selected')
            }

            botaoHorario.addEventListener('click', () => {
                const motivoAgora = motivoBloqueio(horario) // confere de novo na hora do clique
                if (motivoAgora) {
                    if (formError) formError.textContent = mensagensBloqueio[motivoAgora]
                    if (!botaoHorario.classList.contains('disabled')) renderizarHorarios()
                    return
                }

                timeSlotsWrapper.querySelectorAll('.time-slot.selected').forEach((el) => el.classList.remove('selected'))
                botaoHorario.classList.add('selected')
                horaInput.value = horario
                limparErro()
                atualizarBotaoSubmit()
            })

            timeSlotsWrapper.appendChild(botaoHorario)
        })
    }

    if (prevMonthBtn) {
        prevMonthBtn.addEventListener('click', () => {
            mesAtual -= 1
            if (mesAtual < 0) {
                mesAtual = 11
                anoAtual -= 1
            }
            renderizarCalendario()
        })
    }

    if (nextMonthBtn) {
        nextMonthBtn.addEventListener('click', () => {
            mesAtual += 1
            if (mesAtual > 11) {
                mesAtual = 0
                anoAtual += 1
            }
            renderizarCalendario()
        })
    }

    radios.forEach((radio) => {
        radio.addEventListener('change', () => {
            limparErro()
            renderizarHorarios()
            atualizarBotaoSubmit()
        })
    })

    form.addEventListener('submit', (evento) => {
        if (!servicoValido()) {
            evento.preventDefault()
            if (formError) formError.textContent = 'Selecione um serviço antes de agendar.'
            return
        }

        if (!dataInput.value || !horaInput.value) {
            evento.preventDefault()
            if (formError) formError.textContent = 'Selecione a data e o horário antes de agendar.'
            return
        }

        submitBtn.disabled = true
        submitBtn.value = 'Agendando...'
    })

    renderizarCalendario()
    renderizarHorarios()
    atualizarBotaoSubmit()

        // com a página aberta: a cada 30s bloqueia os horários que acabaram de passar,
    // e a cada 60s confere se alguém agendou enquanto a pessoa escolhia
    setInterval(() => {
        if (dataInput.value) renderizarHorarios()
    }, 30000)
    setInterval(() => {
        if (dataInput.value && !document.hidden) carregarOcupados(dataInput.value)
    }, 60000)
}

// o app.js busca os serviços na API e avisa quando o formulário está montado
if (window.__barberReady) iniciarAgendamento()
else window.addEventListener('barber:ready', iniciarAgendamento)




// ===== fecha o menu do celular ao clicar em um link da navbar =====

let navMobileIniciado = false
function initNavMobile() {
    if (navMobileIniciado) return
    navMobileIniciado = true
    const toggle = document.querySelector('.nav-toggle')
    const nav = document.querySelector('header nav')
    if (!toggle || !nav) return

    nav.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
            toggle.classList.remove('open')
            nav.classList.remove('open')
        })
    })
}
document.addEventListener('DOMContentLoaded', initNavMobile)
window.addEventListener('barber:nav', initNavMobile)

// ===== navbar: pílula líquida que desliza até a opção selecionada =====
function initNavPilula() {
    const lista = document.querySelector('header nav ul')
    if (lista) lista.querySelectorAll('.nav-pilula').forEach((el) => el.remove())
    if (!lista) return
    const links = Array.from(lista.querySelectorAll('li a'))
    if (!links.length) return

    const secaoProdutos = document.getElementById('produtos')
    const linkInicio = links.find((a) => a.getAttribute('href') === '/')
    const linkProdutos = links.find((a) => a.getAttribute('href') === '/#produtos')
    const naHome = !!(secaoProdutos && linkInicio && linkProdutos)
    const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const CHAVE = 'navPilulaPos'

    // cria a pílula (um <li> decorativo dentro da lista)
    const pilula = document.createElement('li')
    pilula.className = 'nav-pilula'
    pilula.setAttribute('aria-hidden', 'true')
    lista.appendChild(pilula)

    let atual = null      // link onde a pílula está agora
    let pos = null        // posição final da pílula {x, y, w, h}
    let animacao = null
    let travadoAte = 0
    let aguardando = false
    let emHover = false   // o cursor está em cima da navbar?

    // posição de um link dentro da lista
    function medir(link) {
        const l = link.getBoundingClientRect()
        const u = lista.getBoundingClientRect()
        return { x: l.left - u.left - lista.clientLeft, y: l.top - u.top - lista.clientTop, w: l.width, h: l.height }
    }

    // posição que a pílula está ocupando neste instante (mesmo no meio da animação)
    function medirPilula() {
        const l = pilula.getBoundingClientRect()
        const u = lista.getBoundingClientRect()
        return { x: l.left - u.left - lista.clientLeft, y: l.top - u.top - lista.clientTop, w: l.width, h: l.height }
    }

    function aplicar(p) {
        pilula.style.width = p.w + 'px'
        pilula.style.height = p.h + 'px'
        pilula.style.transform = 'translate(' + p.x + 'px, ' + p.y + 'px)'
    }

    function quadro(p) {
        return { width: p.w + 'px', height: p.h + 'px', transform: 'translate(' + p.x + 'px, ' + p.y + 'px)' }
    }

    function salvar() {
        try {
            sessionStorage.setItem(CHAVE, JSON.stringify(Object.assign({ vw: window.innerWidth }, pos)))
        } catch (e) { /* sem storage: só não anima entre páginas */ }
    }

    function marcarAtivo(link) {
        links.forEach((a) => a.classList.toggle('active', a === link))
    }

    // leva a pílula até o link (animar = false só posiciona)
    // previa = true: só desliza a pílula até o link (hover), sem marcar como selecionado
    function ir(link, animar, previa) {
        if (!previa) marcarAtivo(link)
        if (!link) {
            pilula.style.opacity = '0'
            atual = null
            pos = null
            return
        }
        const destino = medir(link)
        const origem = pilula.style.opacity === '1' ? medirPilula() : null
        if (animacao) { animacao.cancel(); animacao = null }

        if (!previa) {
            atual = link
            pos = destino
        }
        aplicar(destino)
        pilula.style.opacity = '1'
        if (!previa) salvar()

        if (!animar || reduzirMovimento || !origem || !pilula.animate) return
        const mudou = ['x', 'y', 'w', 'h'].some((k) => Math.abs(destino[k] - origem[k]) > 1)
        if (!mudou) return

        // "gota": no meio do caminho a pílula estica até cobrir origem e destino, depois encolhe no destino
        const x1 = Math.min(origem.x, destino.x)
        const y1 = Math.min(origem.y, destino.y)
        const meio = {
            x: x1,
            y: y1,
            w: Math.max(origem.x + origem.w, destino.x + destino.w) - x1,
            h: Math.max(origem.y + origem.h, destino.y + destino.h) - y1
        }
        animacao = pilula.animate([
            Object.assign(quadro(origem), { easing: 'cubic-bezier(.25, .8, .35, 1)' }),
            Object.assign(quadro(meio), { offset: 0.4, easing: 'cubic-bezier(.3, 1.25, .5, 1)' }),
            quadro(destino)
        ], { duration: 560, easing: 'linear' })
        animacao.onfinish = () => { animacao = null }
    }

    // na página inicial: está na seção Produtos? (mesma regra de antes)
    function naSecaoProdutos() {
        const topo = secaoProdutos.getBoundingClientRect().top
        const chegouNoFim = window.scrollY > 0 &&
            (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4)
        return topo <= window.innerHeight * 0.45 || chegouNoFim
    }

    // qual link representa a página atual
    function linkDaPagina() {
        if (naHome) return naSecaoProdutos() ? linkProdutos : linkInicio
        return links.find((a) => {
            try { return !a.hash && new URL(a.href, location.href).pathname === location.pathname } catch (e) { return false }
        }) || null
    }

    function atualizarScroll() {
        aguardando = false
        if (Date.now() < travadoAte) return
        const alvo = naSecaoProdutos() ? linkProdutos : linkInicio
        if (alvo === atual) return
        if (emHover) {
            // o cursor está na navbar: troca o selecionado sem tirar a pílula de debaixo do cursor
            atual = alvo
            pos = medir(alvo)
            marcarAtivo(alvo)
            salvar()
            return
        }
        ir(alvo, true)
    }

    // depois de um clique, ignora a rolagem por um instante para a pílula não "voltar" no meio do scroll suave
    function travar() {
        travadoAte = Date.now() + 900
        setTimeout(atualizarScroll, 950)
    }

    // corrige a posição se o layout mudou (fontes, imagens, tela redimensionada)
    function remedir() {
        if (!atual || !pos) return
        const novo = medir(atual)
        if (['x', 'y', 'w', 'h'].some((k) => Math.abs(novo[k] - pos[k]) > 1)) ir(atual, false)
    }

    // --- início: começa de onde a pílula parou na página anterior e desliza até o link desta página ---
    const alvoInicial = linkDaPagina()
    let salvo = null
    try { salvo = JSON.parse(sessionStorage.getItem(CHAVE) || 'null') } catch (e) { salvo = null }

    if (alvoInicial && salvo && salvo.vw === window.innerWidth && !reduzirMovimento) {
        pilula.style.transition = 'none'
        aplicar(salvo)
        pilula.style.opacity = '1'
        void pilula.offsetWidth          // força o navegador a assentar a posição antiga
        pilula.style.transition = ''
        window.requestAnimationFrame(() => ir(alvoInicial, true))
    } else {
        ir(alvoInicial, false)
    }

    // --- eventos ---
    window.addEventListener('resize', remedir)
    // no celular, o menu abre e fecha: reposiciona a pílula quando a lista muda de tamanho
    if ('ResizeObserver' in window) new ResizeObserver(remedir).observe(lista)
    window.addEventListener('load', remedir)
    window.addEventListener('pageshow', (e) => { if (e.persisted) ir(linkDaPagina(), false) })

    if (naHome) {
        window.addEventListener('scroll', () => {
            if (aguardando) return
            aguardando = true
            window.requestAnimationFrame(atualizarScroll)
        }, { passive: true })

        // clicar em "Início" já estando na página inicial só volta ao topo (sem recarregar)
        linkInicio.addEventListener('click', (evento) => {
            evento.preventDefault()
            travar()
            ir(linkInicio, true)
            window.scrollTo({ top: 0, behavior: 'smooth' })
        })

        linkProdutos.addEventListener('click', () => {
            travar()
            ir(linkProdutos, true)
        })
    }

    // clicar nos outros links: a pílula para em cima do link clicado
    // (a próxima página começa dali, sem "pular" de volta para o item antigo)
    links.forEach((link) => {
        if (naHome && (link === linkInicio || link === linkProdutos)) return // esses dois já têm tratamento próprio
        link.addEventListener('click', (evento) => {
            if (evento.defaultPrevented || evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return
            ir(link, true)
        })
    })

    // passar o cursor: a pílula desliza até o link; ao sair da navbar, volta para o selecionado
    // (só em dispositivos com mouse; no celular continua só no clique)
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        links.forEach((link) => {
            link.addEventListener('mouseenter', () => {
                emHover = true
                ir(link, true, true)
            })
        })
        lista.addEventListener('mouseleave', () => {
            emHover = false
            if (atual) ir(atual, true)
        })
    }
}
document.addEventListener('DOMContentLoaded', initNavPilula)
window.addEventListener('barber:nav', initNavPilula)
// ========== CARRINHO / PEDIDOS / ESTOQUE (front-end) ==========
document.addEventListener('DOMContentLoaded', () => {
    // INTEGRAÇÃO: quando o carrinho vier do back-end, substitua
    // lerCarrinho/salvarCarrinho (ou remova e renderize pelo handlebars).
    const CHAVE_CARRINHO = 'theBarberCarrinho'

    function lerCarrinho() {
        try {
            const dados = JSON.parse(localStorage.getItem(CHAVE_CARRINHO))
            return Array.isArray(dados) ? dados : []
        } catch (e) {
            return []
        }
    }

    function salvarCarrinho(itens) {
        try { localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(itens)) } catch (e) {}
    }

    function formatarMoeda(valor) {
        return 'R$ ' + Number(valor).toFixed(2).replace('.', ',')
    }

    function limiteDeEstoque(valor) {
        if (valor === null || valor === undefined || valor === '') return 999
        const numero = Number(valor)
        return Number.isNaN(numero) ? 999 : numero
    }

    function atualizarContadorCarrinho() {
        const contador = document.getElementById('cartCount')
        if (!contador) return
        const total = lerCarrinho().reduce((soma, item) => soma + item.quantidade, 0)
        contador.textContent = String(total)
        contador.hidden = total === 0
    }

    function iniciarSelecaoProdutos() {
        const form = document.getElementById('produtosForm')
        if (!form) return

        const botao = document.getElementById('addCarrinhoBtn')
        const info = document.getElementById('produtosSelInfo')
        const msg = document.getElementById('produtosMsg')
        const cards = form.querySelectorAll('.produto-card')

        cards.forEach((card) => {
            const bruto = card.getAttribute('data-estoque')
            const rotulo = card.querySelector('.produto-estoque')
            const check = card.querySelector('.produto-check')
            if (bruto === null || bruto === '' || !rotulo) return

            const qtd = limiteDeEstoque(bruto)
            if (qtd <= 0) {
                rotulo.textContent = 'Esgotado'
                rotulo.classList.add('esgotado')
                card.classList.add('produto-esgotado')
                if (check) check.disabled = true
            } else {
                rotulo.textContent = 'Em estoque: ' + qtd
            }
        })

        function atualizar() {
            const marcados = form.querySelectorAll('.produto-check:checked')
            cards.forEach((card) => {
                const check = card.querySelector('.produto-check')
                const texto = card.querySelector('.produto-selecionar span')
                const ativo = Boolean(check && check.checked)
                card.classList.toggle('selecionado', ativo)
                if (texto) texto.textContent = ativo ? '✓ Selecionado' : 'Selecionar'
            })
            if (info) {
                info.textContent = marcados.length === 0
                    ? 'Nenhum produto selecionado'
                    : marcados.length + ' produto(s) selecionado(s)'
            }
            if (botao) botao.disabled = marcados.length === 0
        }

        form.addEventListener('change', atualizar)

        form.addEventListener('submit', (evento) => {
            // INTEGRAÇÃO: apague este bloco inteiro (até o fim do listener) e deixe o
            // formulário enviar o POST normal; o back-end monta o carrinho.
            evento.preventDefault()
            const marcados = form.querySelectorAll('.produto-check:checked')
            if (marcados.length === 0) return

            const carrinho = lerCarrinho()
            marcados.forEach((check) => {
                const card = check.closest('.produto-card')
                const id = card.getAttribute('data-id')
                const max = limiteDeEstoque(card.getAttribute('data-estoque'))
                const existente = carrinho.find((item) => item.id === id)

                if (existente) {
                    existente.quantidade = Math.min(existente.quantidade + 1, max)
                    existente.estoque = max
                } else {
                    carrinho.push({
                        id,
                        nome: card.getAttribute('data-nome'),
                        preco: Number(card.getAttribute('data-preco')) || 0,
                        image: card.getAttribute('data-image') || '',
                        estoque: max,
                        quantidade: 1
                    })
                }
                check.checked = false
            })

            salvarCarrinho(carrinho)
            atualizarContadorCarrinho()
            atualizar()
            if (msg) msg.innerHTML = 'Produto(s) adicionado(s) ao carrinho. <a href="/carrinho">Ver carrinho</a>'
        })

        atualizar()
    }

    function iniciarPaginaCarrinho() {
        const lista = document.getElementById('carrinhoItens')
        const modelo = document.getElementById('tplCarrinhoItem')
        const form = document.getElementById('carrinhoForm')
        if (!lista || !modelo || !form) return

        const vazio = document.getElementById('carrinhoVazio')
        const campos = document.getElementById('carrinhoCampos')
        const totalEl = document.getElementById('carrinhoTotal')
        const totalItensEl = document.getElementById('carrinhoTotalItens')
        const botao = document.getElementById('carrinhoPronto')
        const erro = document.getElementById('carrinhoErro')

        function desenhar() {
            const itens = lerCarrinho()
            lista.innerHTML = ''

            let total = 0
            let quantidadeTotal = 0

            itens.forEach((item) => {
                const no = modelo.content.firstElementChild.cloneNode(true)
                no.setAttribute('data-id', item.id)
                no.querySelector('.ci-nome').textContent = item.nome
                no.querySelector('.ci-unit').textContent = formatarMoeda(item.preco)
                no.querySelector('.ci-subtotal').textContent = formatarMoeda(item.preco * item.quantidade)
                no.querySelector('.qtd-valor').textContent = String(item.quantidade)
                no.querySelector('[data-acao="menos"]').disabled = item.quantidade <= 1
                no.querySelector('[data-acao="mais"]').disabled = item.quantidade >= limiteDeEstoque(item.estoque)
                lista.appendChild(no)

                total += item.preco * item.quantidade
                quantidadeTotal += item.quantidade
            })

            vazio.hidden = itens.length > 0
            form.hidden = itens.length === 0
            totalEl.textContent = formatarMoeda(total)
            totalItensEl.textContent = quantidadeTotal + ' item(ns)'
            if (erro) erro.textContent = ''
        }

        lista.addEventListener('click', (evento) => {
            const alvo = evento.target.closest('button[data-acao]')
            if (!alvo) return

            const id = alvo.closest('.carrinho-item').getAttribute('data-id')
            let itens = lerCarrinho()
            const item = itens.find((i) => i.id === id)
            if (!item) return

            const acao = alvo.getAttribute('data-acao')
            if (acao === 'mais' && item.quantidade < limiteDeEstoque(item.estoque)) item.quantidade += 1
            if (acao === 'menos' && item.quantidade > 1) item.quantidade -= 1
            if (acao === 'remover') itens = itens.filter((i) => i.id !== id)

            salvarCarrinho(itens)
            atualizarContadorCarrinho()
            desenhar()
        })

        function criarCampo(nome, valor) {
            const input = document.createElement('input')
            input.type = 'hidden'
            input.name = nome
            input.value = valor
            return input
        }

        form.addEventListener('submit', (evento) => {
            const itens = lerCarrinho()
            if (itens.length === 0) {
                evento.preventDefault()
                if (erro) erro.textContent = 'Seu carrinho está vazio.'
                return
            }

            campos.innerHTML = ''
            itens.forEach((item, i) => {
                campos.appendChild(criarCampo('itens[' + i + '][produtoId]', item.id))
                campos.appendChild(criarCampo('itens[' + i + '][quantidade]', item.quantidade))
            })

            botao.disabled = true
            botao.value = 'Finalizando...'

            // INTEGRAÇÃO: limpe o carrinho só depois que o back-end confirmar o pedido
            salvarCarrinho([])
        })

        desenhar()
    }

    function iniciarEstoque() {
        document.querySelectorAll('.estoque-badge[data-estoque]').forEach((el) => {
            const bruto = el.getAttribute('data-estoque')
            if (bruto === '') return
            const qtd = Number(bruto)
            if (qtd <= 0) el.classList.add('estoque-zero')
            else if (qtd <= 3) el.classList.add('estoque-baixo')
        })
    }

    atualizarContadorCarrinho()
    iniciarSelecaoProdutos()
    iniciarPaginaCarrinho()
    iniciarEstoque()
})
// ================================================================
// PROGRAMA DE FIDELIDADE
// ================================================================

function iniciarFidelidade() {
    const LIMITE_FIDELIDADE = 11

    function numeroSeguro(valor, padrao = 0) {
        if (valor === null || valor === undefined || valor === '') {
            return padrao
        }

        const numero = Number(String(valor).replace(',', '.'))

        return Number.isFinite(numero) ? numero : padrao
    }

    function booleanoSeguro(valor) {
        return ['true', '1', 'sim', 'yes', 'on']
            .includes(String(valor).toLowerCase())
    }

    function formatarMoeda(valor) {
        return Number(valor).toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        })
    }

    function obterEstadoFidelidade(elemento) {
        const contagem = numeroSeguro(
            elemento?.dataset.fidelidadeContagem
        )

        const beneficioInformado = booleanoSeguro(
            elemento?.dataset.fidelidadeBeneficio
        )

        // CONECTAR COM OS DADOS REAIS AQUI:
        // A contagem deve vir do cliente autenticado.
        // Devem ser considerados somente agendamentos concluídos.
        // O benefício deve ser salvo e validado no backend.

        return {
            contagem,
            beneficioDisponivel:
                beneficioInformado || contagem >= LIMITE_FIDELIDADE
        }
    }

    function prepararCliente() {
        const form = document.getElementById('agendamentoForm')
        const painel = document.getElementById('fidelidadePainel')

        if (!form || !painel) return

        const estado = obterEstadoFidelidade(form)

        const contador = document.getElementById(
            'fidelidadeContador'
        )

        const mensagem = document.getElementById(
            'fidelidadeMensagem'
        )

        const alerta = document.getElementById(
            'fidelidadeAlerta'
        )

        const resumo = document.getElementById(
            'fidelidadeResumo'
        )

        const totalNormal = document.getElementById(
            'fidelidadeTotalNormal'
        )

        const totalFinal = document.getElementById(
            'fidelidadeTotalFinal'
        )

        const servicos = Array.from(
            form.querySelectorAll('.service-radio')
        )

        if (contador) {
            contador.textContent =
                `${Math.min(
                    estado.contagem,
                    LIMITE_FIDELIDADE
                )}/${LIMITE_FIDELIDADE}`
        }

        if (alerta) {
            alerta.hidden = !estado.beneficioDisponivel
        }

        if (mensagem) {
            mensagem.textContent = estado.beneficioDisponivel
                ? 'Benefício disponível: selecione seu próximo serviço e receba 100% de desconto em 1 serviço.'
                : `Faltam ${Math.max(
                    LIMITE_FIDELIDADE - estado.contagem,
                    0
                )} agendamento(s) concluído(s) para liberar o benefício.`
        }

        function atualizarPrecos() {
            const marcados = servicos.filter(
                (radio) => radio.checked
            )

            const itens = marcados.map((radio) => {
                const card = radio.closest('.service-card')

                const precoElement = card?.querySelector(
                    '[data-fidelidade-preco]'
                )

                return {
                    card,
                    precoElement,
                    finalElement: card?.querySelector(
                        '.fidelidade-preco-final'
                    ),
                    preco: numeroSeguro(
                        precoElement?.dataset.fidelidadePreco
                    )
                }
            })

            const total = itens.reduce(
                (soma, item) => soma + item.preco,
                0
            )

            /*
             * Se houver vários serviços, somente o serviço
             * de menor valor recebe o desconto.
             */
            const beneficiado =
                estado.beneficioDisponivel && itens.length
                    ? itens.reduce(
                        (menor, item) =>
                            item.preco < menor.preco
                                ? item
                                : menor,
                        itens[0]
                    )
                    : null

            servicos.forEach((radio) => {
                const card = radio.closest('.service-card')

                if (!card) return

                card.classList.remove(
                    'fidelidade-aplicada'
                )

                const finalElement = card.querySelector(
                    '.fidelidade-preco-final'
                )

                if (finalElement) {
                    finalElement.hidden = true
                    finalElement.textContent = ''
                }
            })

            if (beneficiado) {
                beneficiado.card.classList.add(
                    'fidelidade-aplicada'
                )

                if (beneficiado.finalElement) {
                    beneficiado.finalElement.textContent =
                        'GRÁTIS — 100% DE DESCONTO'

                    beneficiado.finalElement.hidden = false
                }
            }

            if (resumo) {
                resumo.hidden = !itens.length
            }

            if (totalNormal) {
                totalNormal.textContent =
                    formatarMoeda(total)
            }

            if (totalFinal) {
                totalFinal.textContent =
                    formatarMoeda(
                        total -
                        (beneficiado
                            ? beneficiado.preco
                            : 0)
                    )
            }
        }

        servicos.forEach((radio) => {
            radio.addEventListener(
                'change',
                atualizarPrecos
            )
        })

        form.addEventListener('submit', () => {
            if (!estado.beneficioDisponivel) return

            const servicoSelecionado = servicos.find(
                (radio) => radio.checked
            )

            if (!servicoSelecionado) return

            // CONECTAR COM OS DADOS REAIS AQUI:
            // Depois da confirmação aceita pelo servidor:
            // 1. consumir o benefício;
            // 2. registrar o serviço beneficiado;
            // 3. reiniciar o ciclo do cliente;
            // 4. atualizar a contagem real.

            form.dataset.fidelidadeConsumoPendente = 'true'
        })

        atualizarPrecos()
    }

    function prepararAdministrador() {
        document
            .querySelectorAll('.fidelidade-admin-info')
            .forEach((bloco) => {
                const estado =
                    obterEstadoFidelidade(bloco)

                const contador = bloco.querySelector(
                    '.fidelidade-admin-contador'
                )

                const beneficio = bloco.querySelector(
                    '.fidelidade-admin-beneficio'
                )

                const servico = bloco.querySelector(
                    '.fidelidade-admin-servico'
                )

                const nomeServico =
                    bloco.dataset.fidelidadeServico

                if (contador) {
                    contador.textContent =
                        String(estado.contagem)
                }

                if (beneficio) {
                    beneficio.hidden =
                        !estado.beneficioDisponivel
                }

                if (servico) {
                    servico.hidden = !nomeServico

                    const texto =
                        servico.querySelector('span')

                    if (texto) {
                        texto.textContent =
                            nomeServico || ''
                    }
                }
            })
    }

    prepararCliente()
    prepararAdministrador()
}
window.addEventListener('barber:ready', iniciarFidelidade)

// ================================================================
// TRANSIÇÃO DO VÍDEO PARA A IMAGEM BRANCA DURANTE A ROLAGEM
// ================================================================

document.addEventListener('DOMContentLoaded', () => {
   const camadaBranca = document.querySelector(
    '.bg-white-transition'
)

const videoFundo = document.querySelector(
    '.bg-video'
)

if (!camadaBranca) return
if (window.location.pathname !== '/') {
    camadaBranca.style.opacity = '0'

    if (videoFundo) {
        videoFundo.style.opacity = '1'
    }

    return
}

    const caminhoAtual = window.location.pathname

    const paginasSemTransicao = [
        '/login',
        '/register',
        '/addServico'
        
    ]

    const telaEditandoServico =
        caminhoAtual.startsWith('/editServico')

    const bloquearTransicao =
        paginasSemTransicao.includes(caminhoAtual) ||
        telaEditandoServico

    if (bloquearTransicao) {
        camadaBranca.style.opacity = '0'
        return
    }

    const DISTANCIA_TRANSICAO = 570

    function atualizarFundo() {
            const rolagemAtual = Math.max(
                window.scrollY || 0,
                0
            )

            const progresso = Math.min(
                rolagemAtual / DISTANCIA_TRANSICAO,
                1
            )

            camadaBranca.style.opacity = String(progresso)
            if (videoFundo) {
                videoFundo.style.opacity = String(
                    1 - progresso
                )
            }

    }

    let quadroAgendado = false

    window.addEventListener(
        'scroll',
        () => {
            if (quadroAgendado) return

            quadroAgendado = true

            window.requestAnimationFrame(() => {
                atualizarFundo()
                quadroAgendado = false
            })
        },
        { passive: true }
    )

    window.addEventListener(
        'resize',
        atualizarFundo
    )

    atualizarFundo()
})
// ================================================================
// FILTRO DE AGENDAMENTOS DO ADMINISTRADOR POR DATA
// ================================================================

function iniciarFiltroAgendamentos() {
    const filtroData = document.querySelector(
        '#filtro-data-agendamento'
    )

    const limparFiltro = document.querySelector(
        '#limpar-filtro-data'
    )

    const listaAgendamentos = document.querySelector(
        '.agendamento-lista'
    )

    if (
        !filtroData ||
        !limparFiltro ||
        !listaAgendamentos
    ) {
        return
    }

    const cards = Array.from(
        listaAgendamentos.querySelectorAll(
            '.agendamento-card[data-agendamento-data]'
        )
    )

    const mensagemVazia = document.querySelector(
        '#agendamento-filtro-vazio'
    )

    function normalizarData(data) {
        const valor = String(data || '').trim()

        if (!valor) {
            return ''
        }

        // Formato usado pelo Sequelize DATEONLY:
        // YYYY-MM-DD
        if (/^\d{4}-\d{2}-\d{2}/.test(valor)) {
            return valor.slice(0, 10)
        }

        // Compatibilidade caso a data seja exibida como DD/MM/YYYY
        const partes = valor.split(/[/-]/)

        if (
            partes.length === 3 &&
            partes[0].length === 2 &&
            partes[2].length === 4
        ) {
            return [
                partes[2],
                partes[1].padStart(2, '0'),
                partes[0].padStart(2, '0')
            ].join('-')
        }

        return valor
    }

    function aplicarFiltroData() {
        const dataSelecionada = filtroData.value
        let quantidadeVisivel = 0

        cards.forEach((card) => {
            const dataAgendamento =
                normalizarData(
                    card.dataset.agendamentoData
                )

            const deveExibir =
                !dataSelecionada ||
                dataAgendamento === dataSelecionada

            card.hidden = !deveExibir

            if (deveExibir) {
                quantidadeVisivel += 1
            }
        })

        if (mensagemVazia) {
            mensagemVazia.hidden =
                !dataSelecionada ||
                quantidadeVisivel > 0
        }
    }

    filtroData.addEventListener(
        'change',
        aplicarFiltroData
    )

    limparFiltro.addEventListener(
        'click',
        () => {
            filtroData.value = ''
            aplicarFiltroData()
        }
    )
}
window.addEventListener('barber:ready', iniciarFiltroAgendamentos)



function iniciarFiltroClientes() {
    const campoNome = document.querySelector(
        '#filtro-nome-cliente'
    )

    const listaClientes = document.querySelector(
        '.agendamento-page .agendamento-lista'
    )

    const mensagemVazia = document.querySelector(
        '#clientes-filtro-vazio'
    )

    if (!campoNome || !listaClientes) return

    const clientes = Array.from(
        listaClientes.querySelectorAll(
            '.agendamento-card[data-cliente-nome]'
        )
    )

    clientes.sort((a, b) => {
        const nomeA = a.dataset.clienteNome || ''
        const nomeB = b.dataset.clienteNome || ''

        return nomeA.localeCompare(
            nomeB,
            'pt-BR',
            { sensitivity: 'base' }
        )
    })

    clientes.forEach((cliente) => {
        listaClientes.appendChild(cliente)
    })

    campoNome.addEventListener('input', () => {
        const pesquisa = campoNome.value
            .trim()
            .toLocaleLowerCase('pt-BR')

        let encontrados = 0

        clientes.forEach((cliente) => {
            const nome = (
                cliente.dataset.clienteNome || ''
            ).toLocaleLowerCase('pt-BR')

            const visivel = nome.includes(pesquisa)

            cliente.hidden = !visivel

            if (visivel) encontrados += 1
        })

        if (mensagemVazia) {
            mensagemVazia.hidden = encontrados > 0
        }
    })
}
window.addEventListener('barber:ready', iniciarFiltroClientes)
// ================================================================
// DESVANECIMENTO DO CONTEÚDO DURANTE A ROLAGEM
// ================================================================

function iniciarDesvanecimento() {
    const elementos = document.querySelectorAll(
        [
            'main .page-title',
            'main .page-subtitle',
            'main .agendamento-filtro-data',
            'main .clientes-filtro',
            'main .agendamento-card',
            'main .service-card-inner',
            'main .calendar-card',
            'main .form.agendamento-form',
            'main .produtos-section',
            'main > .form'
        ].join(', ')
    )

    if (!elementos.length) return

    const DISTANCIA_DESAPARECIMENTO = 10

    elementos.forEach((elemento) => {
        elemento.classList.add('scroll-fade-item')
    })

    function limitar(valor, minimo, maximo) {
        return Math.max(
            minimo,
            Math.min(maximo, valor)
        )
    }

    function atualizarDesvanecimento() {
        const alturaTela = window.innerHeight

        elementos.forEach((elemento) => {
            const rect = elemento.getBoundingClientRect()

            /*
             * Elementos altos, como o calendário e o formulário
             * principal, permanecem visíveis enquanto ainda ocupam
             * alguma parte da tela.
             */
            if (
                rect.top < alturaTela &&
                rect.bottom > 0
            ) {
                elemento.style.opacity = '1'
                return
            }

            let opacidade = 0

            /*
             * Elemento saiu pela parte superior.
             * Ele desaparece gradualmente nos 300px seguintes.
             */
            if (rect.bottom <= 0) {
                opacidade = limitar(
                    (rect.bottom + DISTANCIA_DESAPARECIMENTO) /
                    DISTANCIA_DESAPARECIMENTO,
                    0,
                    1
                )
            }

            /*
             * Elemento ainda está abaixo da tela.
             * Ele começa a aparecer quando entra na faixa
             * de 300px antes da parte inferior.
             */
            if (rect.top >= alturaTela) {
                opacidade = limitar(
                    (
                        alturaTela +
                        DISTANCIA_DESAPARECIMENTO -
                        rect.top
                    ) / DISTANCIA_DESAPARECIMENTO,
                    0,
                    1
                )
            }

            elemento.style.opacity = String(opacidade)
        })
    }

    let quadroAgendado = false

    function solicitarAtualizacao() {
        if (quadroAgendado) return

        quadroAgendado = true

        window.requestAnimationFrame(() => {
            atualizarDesvanecimento()
            quadroAgendado = false
        })
    }

    window.addEventListener(
        'scroll',
        solicitarAtualizacao,
        { passive: true }
    )

    window.addEventListener(
        'resize',
        solicitarAtualizacao
    )

    atualizarDesvanecimento()
}
window.addEventListener('barber:ready', iniciarDesvanecimento)