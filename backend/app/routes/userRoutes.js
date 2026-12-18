import express from 'express'
const router = express.Router()
import Cliente from '../controllers/clienteController.js'
import checkToken from '../middlewares/checkToken.js'
import authorizeRoles from '../middlewares/checkFuncao.js'

router.get('/admin/clientes', checkToken, authorizeRoles('admin'), Cliente.clientesAll)
router.get('/me', checkToken, Cliente.clienteMe)

export default router