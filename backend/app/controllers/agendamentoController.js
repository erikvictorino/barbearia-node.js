//importando operadores para consultas no banco de dados
import { Op } from "sequelize"
import Agendamento from '../models/Agendamento.js'
import Cliente from '../models/Cliente.js'
import Servicos from '../models/Servicos.js'
import ServicoAgendamento from '../models/ServicoAgendamento.js'

export default class AgendamentoController {
    static async servicos(req, res) {
        try {
            const servicos = await Servicos.findAll({ raw: true })
            return res.status(200).json({ servicos })
        } catch (error) {
            console.log(error)
            return res.status(500).json({ message: "Erro interno tente novamente mais tarde" })
        }
    }
    //este metodo vai servir para criar os agendamentos no banco
    static async agendamentoPost(req, res) {
        if (!req.user.id) {
            return res.status(401).json({ message: "Faça login para fazer um agendamento" })
        }

        try {
            //verificando se o usuario enviou a data
            if (!req.body.data) {
                return res.status(400).json({ message: 'escolha uma data para o seu agendamento' })
            }
            //montando expressão regular para as datas do agendamento
            const regexData = /^[0-9]{4}[-][0-9]{2}[-][0-9]{2}$/
            //verificando se a data enviada esta no formato certo aaaa-mm-dd
            if (!regexData.test(req.body.data)) {
                return res.status(400).json({ message: 'Formato de data Errado' })
            }
            //transformando string em number
            const dataUser = req.body.data.split('-').map(Number)

            //data escolhida pelo usuario, 
            const dataEscolhida = new Date(dataUser[0], dataUser[1] - 1, dataUser[2])

            //comparando dia, mes e ano que o usuario escolheu com dia, mes e ano que o js interpretou
            if (dataEscolhida.getFullYear() !== dataUser[0] || dataEscolhida.getMonth() + 1 !== dataUser[1] || dataEscolhida.getDate() !== dataUser[2]) {
                return res.status(400).json({ message: 'Escolha uma data Valida para seu agendamento' })
            }

            //data de hoje com horario
            const data = new Date()
            //reescrevendo a data de hoje mas sem horario
            const dataHoje = new Date(data.getFullYear(), data.getMonth(), data.getDate())
            //verificando se a data escolhida esta no passado
            if (dataEscolhida < dataHoje) {
                return res.status(400).json({ message: 'Não é possivel escolher data anterior a de hoje' })
            }

            //pedir para o fronte enviar um array de Ids
            //pegando o array de ids dos serviços que o usuario escolheu
            let servicosIds = req.body.servicosIds
            //transformando toda variavel que chegar em um array
            if (servicosIds !== undefined && !Array.isArray(servicosIds)) {
                servicosIds = [servicosIds];
            }
            //validação caso array venha vazio
            if (!Array.isArray(servicosIds) || servicosIds.length === 0) {
                return res.status(400).json({ message: 'Escolha o serviço desejado' })
            }

            //criando um novo array apenas com ids unicos
            //ex [1, 3, 3, 5] -> [1, 3, 5]
            const idsUnicos = new Set(servicosIds)

            //se o tamanho dos array forem iguais, não existe id duplicado
            if (servicosIds.length === idsUnicos.size) {
                //procurando os serviços escolhidos
                const servicos = await Servicos.findAll({
                    //filtrando serviços pelos ids
                    where: {
                        id: {
                            //pegando os serviços cujo os ids estejam no array servicosIds
                            [Op.in]: servicosIds
                        }
                    }
                })
                //checando se o serviço escolhido existe no banco
                //se o tamanho de idsUnicos for diferente do tamanho servicos 
                if (idsUnicos.size !== servicos.length) {
                    return res.status(400).json({ message: 'O(s) serviço(s) escolhido não existe' })
                }

                let duracaoNovo = 0
                //looping para somar a duração dos serviços
                for (let i = 0; i < servicos.length; i++) {
                    duracaoNovo = duracaoNovo + servicos[i].duracao
                }

                //criando uma expressão regular para validar horas e minutos e aceitar somente no formato HH:MM
                const regexHoras = /^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/
                if (!regexHoras.test(req.body.hora)) {
                    return res.status(400).json({ message: 'Formato de hora Errada' })
                }

                //separando as horas dos minutos
                const horaInicio = req.body.hora.split(':')
                //convertendo para o tipo numero
                const horas = Number(horaInicio[0])
                //convertendo para o tipo numero
                const minutos = Number(horaInicio[1])
                //calculo de inicio do corte em minutos
                const inicioNovoEmMinutos = (horas * 60) + minutos
                //calculando horario de fim do serviço
                const fimNovoEmMinutos = duracaoNovo + inicioNovoEmMinutos
                //horario de fechamento da barbearia
                const horarioFechamentoEmMinutos = (18 * 60) + 30
                //verificando se o tempo de serviço não ultrapassa o horario de fechamento
                if (fimNovoEmMinutos > horarioFechamentoEmMinutos) {
                    return res.status(400).json({ message: 'Horario escolhido ultrapassa o horario de atendimento' })
                }

                //pegando os agendamentos da data que o usuario escolheu o serviço 
                const agendamentosExistentes = await Agendamento.findAll({
                    where: {
                        data: req.body.data,
                        barbeiro_id: 1
                    }
                })
                //laço de repetição para pegar os serviços relacionados aos agendamentos de agendamentosExistentes
                for (let i = 0; i < agendamentosExistentes.length; i++) {
                    const servicoAgendamento = await ServicoAgendamento.findAll({
                        where: {
                            agendamentoId: agendamentosExistentes[i].id
                        }
                    })
                    //somando a duração dos serviços buscados
                    let duracaoExistente = 0
                    for (let i = 0; i < servicoAgendamento.length; i++) {
                        duracaoExistente = duracaoExistente + servicoAgendamento[i].duracao
                    }

                    //pegando o horario de inicio de cada serviço e calculando o termino

                    const horaAgendamento = agendamentosExistentes[i].hora.split(':')
                    //convertendo para o tipo numero
                    const hora = Number(horaAgendamento[0])
                    //convertendo para o tipo numero
                    const minuto = Number(horaAgendamento[1])
                    //calculo de inicio do corte em minutos
                    const inicioExistente = (hora * 60) + minuto
                    //variavel para guardar o horario fim do agendamento existente
                    const fimExistente = inicioExistente + duracaoExistente
                    // Verifica se o início do novo agendamento é anterior ao fim do agendamento existente
                    // E se o fim do novo agendamento é posterior ao início do agendamento existente.
                    // Se ambas as condições forem verdadeiras, existe conflito de horário.
                    if (inicioNovoEmMinutos < fimExistente && fimNovoEmMinutos > inicioExistente) {
                        return res.status(400).json({ message: 'O horário escolhido já está ocupado' })
                    }
                }

                //pegando os dados do agendamento do cliente
                const agendamento = {
                    data: req.body.data,
                    hora: req.body.hora,
                    clienteId: req.user.id,
                    status: 'pendente',
                    barbeiro_id: 1
                }
                //criando agendamento no banco de dados
                const criaAgendamento = await Agendamento.create(agendamento)

                //laço de repetição para criar
                for (let i = 0; i < servicos.length; i++) {//criando objeto com os dados do serviço escolhido
                    const servico_Agendamento = {
                        //pegando o id do agendamento que acabou de ser criado
                        agendamentoId: criaAgendamento.id,
                        servicoId: servicos[i].id,
                        preco: servicos[i].preco,
                        duracao: servicos[i].duracao,
                    }
                    //criando o relacioanamento entre agendamento e serviços na tabela intermediaria
                    const agendamentoServico = await ServicoAgendamento.create(servico_Agendamento)
                }

                //se for adm vai ser redirecionado para ver todos os agendamentos
                if (req.user.tipo_usuario === 'admin') {
                    return res.status(200).json({ redirect: '/agendamentosAll', message: "Agendamento Criado com sucesso" })
                }
                //caso seja user normal, vai ver os agendamentos correspondente a seu id
                return res.status(200).json({ redirect: '/agendamento', message: "Agendamento Criado com sucesso" })
            }
            //se os tamanhos forem diferentes interrompe processo
            else {
                return res.status(400).json({ message: "Serviços duplicados" })
            }
        } catch (error) {
            console.log(error)
            return res.status(500).json({ message: 'Problemas internos' })
        }
    }

    static async dashboard(req, res) {
        if (!req.user.id) {
            return res.status(401).json({ message: "Faça login para acessar esse serviço" })
        }
        const userId = req.user.id
        try {
            //buscando cliente no banco
            const cliente = await Cliente.findOne({
                where: {
                    id: userId
                },
                //pega agendamentos relacionados ao ID
                include: [
                    {
                        model: Agendamento,
                        include: [
                            { model: Servicos, }
                        ],
                    }
                ]
            })
            //tranformando os agendamentos e serviços buscados em uma array e guardando em uma variavel
            const agendamento = cliente.agendamentos.map((result) => result.get({ plain: true }))
            return res.status(200).json({ agendamento })
        } catch (error) {
            console.log(error)
            return res.status(500).json({ message: 'Erro interno tente novamente mais tarde' })
        }
    }

    //este metodo vai servir para o barbeiro ver todos os agendamentos 
    static async agendamentoAll(req, res) {
        if (!req.user.id) {
            return res.status(401).json({ message: "Faça login para acessar esse serviço" })
        }
        try {
            const todosAgendamentos = await Agendamento.findAll({
                include: [
                    {
                        model: Cliente,
                    },
                    {
                        model: Servicos,
                    }
                ]
            })
            //tranformando os clientes, serviços e agendamentos buscados em uma array e guardando em uma variavel
            const agendamentoAll = todosAgendamentos.map((result) => {
                const agendamento = result.get({ plain: true })
                //usado na tela para esconder o botão de concluir
                agendamento.concluido = agendamento.status === 'concluido'
                return agendamento
            })
            return res.status(200).json({ agendamentoAll })
        } catch (error) {
            console.log(error)
            return res.status(500).json({ message: 'Erro interno' })
        }
    }
    /* método para usuario cancelar o agendamento
    static async cancelaAgendamento(req, res){

    }*/

    //método para o barbeiro mudar o status do serviço
    static async agendamentoConcluido(req, res) {
        try {
            //pegando id do agendamento que foi concluido
            const idAgendamento = req.body.id

            //verificando se o agendamento existe no banco
            let verifyAgendamento = await Agendamento.findOne({ where: { id: idAgendamento } })

            //verificando se o agendamento existe no banco e se ja esta concluido
            if (!verifyAgendamento) {
                return res.status(400).json({ message: 'Agendamento Inexistente' })
            } else if (verifyAgendamento.status === 'concluido') {
                return res.status(400).json({ message: 'Serviço já foi concluido' })
            }

            //mudando coluna status para concluido
            const data = {
                status: 'concluido'
            }

            //atualizando status do agendamento
            const agendamentoConcluido = await Agendamento.update(data, { where: { id: idAgendamento } })

            return res.status(200).json({ redirect: '/agendamentosAll', message: 'Agendamento Concluido com sucesso!' })
        } catch (error) {
            return res.status(500).json({ message: 'Erro! tente novamente mais tarde' })
        }
    }
}