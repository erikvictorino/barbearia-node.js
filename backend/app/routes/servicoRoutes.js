import express from 'express'
const router = express.Router()
import Servico from '../controllers/servicoController.js'
import checkToken from '../middlewares/checkToken.js'
import authorizeRoles from '../middlewares/checkFuncao.js'
import upload from '../middlewares/upload.js'

router.post('/admin/servicos', checkToken, authorizeRoles('admin'), upload.single("image"), Servico.addServicoPost)
router.get('/admin/servicos/:id', checkToken, authorizeRoles('admin'), Servico.editServico)
router.post('/admin/servicos/editar', checkToken, authorizeRoles('admin'), upload.single("image"), Servico.editServicoPost)
router.post('/admin/servicos/excluir', checkToken, authorizeRoles('admin'), Servico.deleteServico)

export default router