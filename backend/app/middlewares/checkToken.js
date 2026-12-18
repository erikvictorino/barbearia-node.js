import jwt from 'jsonwebtoken'
import Cliente from '../models/Cliente.js'

async function checkToken(req, res, next){
    const token = req.cookies.token

    if(!token){
        return res.status(401).json({message: "Faça login para realizar esse serviço"})
    }

    try {
        const secret = process.env.JWT_SECRET
        const decoded = jwt.verify(token, secret)
        const user = await Cliente.findOne({
        where: {
            id: decoded.id,
        }
    })
    if(!user){
        res.clearCookie('token')
        return res.status(401).json({message: "Usuario não encontrado"})
    }
    req.user = user
    return next()
    } catch (err) {
        res.clearCookie('token')
        return res.status(401).json({message: "Sessão expirada, faça login novamente"})
    }
}
export default checkToken