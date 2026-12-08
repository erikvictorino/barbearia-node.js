// ========== main.js ==========
// Lógica de interface do formulário de agendamento (serviço + data + horário)

document.addEventListener('DOMContentLoaded', () => {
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
            if (passado || domingo) {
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
                renderizarHorarios()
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
        timeSlotsWrapper.innerHTML = ''
        horariosDisponiveis.forEach((horario) => {
            const botaoHorario = document.createElement('button')
            botaoHorario.type = 'button'
            botaoHorario.className = 'time-slot'
            botaoHorario.textContent = horario
            botaoHorario.setAttribute('data-value', horario)

            if (horaInput.value === horario) {
                botaoHorario.classList.add('selected')
            }

            botaoHorario.addEventListener('click', () => {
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
})



// ===== fecha o menu do celular ao clicar em um link da navbar =====
document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('.nav-toggle')
    const nav = document.querySelector('header nav')
    if (!toggle || !nav) return

    nav.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
            toggle.classList.remove('open')
            nav.classList.remove('open')
        })
    })
})

// ===== navbar: troca "Início" por "Produtos" conforme a rolagem da página =====
document.addEventListener('DOMContentLoaded', () => {
    const secaoProdutos = document.getElementById('produtos')
    if (!secaoProdutos) return

    const linkInicio = document.querySelector('header nav a[href="/"]')
    const linkProdutos = document.querySelector('header nav a[href="/#produtos"]')
    if (!linkInicio || !linkProdutos) return

    let aguardando = false

    function atualizarNavbar() {
        aguardando = false
        const topoDaSecao = secaoProdutos.getBoundingClientRect().top
        const chegouNoFim = window.scrollY > 0 &&
            (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4)
        const naSecaoProdutos = topoDaSecao <= window.innerHeight * 0.45 || chegouNoFim

        linkProdutos.classList.toggle('active', naSecaoProdutos)
        linkInicio.classList.toggle('active', !naSecaoProdutos)
    }

    window.addEventListener('scroll', () => {
        if (aguardando) return
        aguardando = true
        window.requestAnimationFrame(atualizarNavbar)
    }, { passive: true })
    window.addEventListener('resize', atualizarNavbar)

    linkInicio.addEventListener('click', (evento) => {
        evento.preventDefault()
        window.scrollTo({ top: 0, behavior: 'smooth' })
    })

    atualizarNavbar()
})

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