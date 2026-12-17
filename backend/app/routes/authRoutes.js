//importando o framework
import express from 'express'
//modulo de rotas
const router = express.Router()
//controller de autenticação
import authController from '../controllers/authController.js'
//importando ratelimit
import rateLimit from '../middlewares/rateLimit.js'

router.post('/login', rateLimit, authController.loginPost)
//rotas de redefinição de senha
router.post('/request-reset', rateLimit, authController.redefinirSenhaPost)
router.post('/reset-password/:token', authController.resetPasswordPost)

router.post('/register', rateLimit, authController.registerPost)
router.post('/logout', authController.logout)

//exportando as rotas
export default router