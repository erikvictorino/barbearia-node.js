import express from 'express'
const router = express.Router()
import Agendamento from '../controllers/agendamentoController.js'
import checkToken from '../middlewares/checkToken.js'
import authorizeRoles from '../middlewares/checkFuncao.js'

router.get('/servicos', Agendamento.servicos)
//rota para criar o agendamento no banco
router.post('/agendamentos', checkToken, Agendamento.agendamentoPost)
//rota para o adm ver todos os agendamentos
router.get('/admin/agendamentos', checkToken, authorizeRoles("admin"), Agendamento.agendamentoAll)
router.get('/agendamentos', checkToken, Agendamento.dashboard)
//router.post('/cancelar-agendamento', checkToken, Agendamento.cancelaAgendamento)
router.post('/admin/concluir-agendamento', checkToken, authorizeRoles("admin"), Agendamento.agendamentoConcluido)

export default router