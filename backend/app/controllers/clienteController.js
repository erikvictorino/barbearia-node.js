import Cliente from '../models/Cliente.js'
export default class clienteController{
    static async clientesAll(req, res){
        try {
            const clientesAll = await Cliente.findAll({raw: true})
            return res.status(200).json({clientesAll})
        } catch (error) {
            return res.status(500).json({message: 'Erro interno'})
        }
    }
}