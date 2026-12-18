import { sendMail } from '../../config/mailer.js'
import Cliente from '../models/Cliente.js'
import resetPass from '../models/resetPassToken.js'
import crypto from 'node:crypto'
import dotenv from 'dotenv'
//importando a biblioteca de criptografia
import bcrypt from 'bcryptjs'
//importando o jwt
import jwt from 'jsonwebtoken'

export default class authController {
    static async loginPost(req, res) {
        const { telefone, senha } = req.body
        
        //se não vier telefone ou telefone for igual a string vazia cai no if
        //mesma condição para senha
        if (!telefone || telefone.trim() === "" || !senha) {
            return res.status(400).json({message: 'Telefone e senha são obrigatorios'})
        }

        //resgatando cliente
        const user = await Cliente.findOne({ where: { telefone } })

        if (!user) {
            return res.status(400).json({message: 'Telefone ou senha incorretos'})
        }
        //comparando senhas
        const senhaCerta = bcrypt.compareSync(senha, user.senha)

        if (!senhaCerta) {
            return res.status(400).json({message: 'Usuario ou senha incorretos tente novamente'})
        }
        const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '1h' })
        res.cookie(
            'token',
            token,
            {
                httpOnly: true,
                secure: false,
                maxAge: 3600000,
            }
        )
        return res.status(200).json({redirect: '/', message: 'Logado com sucesso'})
    }

    static async redefinirSenhaPost(req, res) {
        //pegando o email digitado pelo usuario
        const { email } = req.body

        try {
            //verificando se o usuario existe no banco de dados
            const user = await Cliente.findOne({ where: { email } })
            if (!user) {
                return res.status(400).json({message: 'Email não encontrado'})
            }
            //gerando o token de reset
            const resetToken = crypto.randomBytes(32).toString("hex")
            //definindo tempo de expiração do token
            const expiresAt = new Date(Date.now() + 1000 * 60 * 15)

            //deletando o token antigo do usuario caso tenha
            await resetPass.destroy({
                where: { clienteId: user.id }
            })

            //salvando token no banco de dados
            await resetPass.create({
                //token criado
                token: resetToken,
                //id do cliente
                clienteId: user.id,
                //tempo de expiração do token
                expiresAt
            })

            //try catch para tratamento de erros relacionado ao envio do email
            try {
                //chamando função de enviar email
                await sendMail(
                    //destinatario
                    user.email,
                    //assunto do email
                    "Redefinição de senha",
                    //html para redefinição de senha
                    `
                <h2> Olá, ${user.nome}</h2>
                <p>Você solicitou redefinição de senha. Clique no link abaixo para redefinir: </p>
                <a href="${process.env.API_URL}/reset-password/${resetToken}">
                    Redefinir minha senha
                </a>
                <p>Esse link expira em 15 minutos.</p>
                `,
                )
                return res.status(200).json({redirect: '/redefinir', message: 'Email enviado com sucesso'})
            } catch (error) {
                //se o envio do email falhar o token recen criado é destroido
                await resetPass.destroy({
                    where: { token: resetToken }
                })
                return res.status(500).json({message: 'Não foi possível enviar o e-mail de redefinição de senha. Tente novamente.'})
            }
        } catch (error) {
            console.error("Erro em requestPasswordReset:", error)
            return res.status(500).json({message: 'Não foi possível enviar o e-mail de redefinição de senha. Tente novamente.'})
        }
    }

    //criando a função para salvar a nova senha 
    static async resetPasswordPost(req, res) {
        //pegando o token pela URL
        const token = req.params.token
        //pegando a nova senha do usuario
        const { novaSenha, confirmarNovaSenha } = req.body

        if (novaSenha !== confirmarNovaSenha) {
            return res.status(400).json({message: 'As senhas não conferem, tente novamente '})
        }

        try {
            //resgatando o token do banco de dados 
            const resetToken = await resetPass.findOne({ where: { token } })
            //verificando se o token existe ou se ainda esta valido
            if (!resetToken || resetToken.expiresAt < new Date()) {
                return res.status(400).json({message: 'Token invalido ou expirado, tente novamente'})
            }
            //encriptando a nova senha do usuario
            const salt = bcrypt.genSaltSync(10)
            const hashedSenha = bcrypt.hashSync(novaSenha, salt)
            //atualizando a senha do usuario
            await Cliente.update(
                {
                    senha: hashedSenha,
                },
                {
                    where: { id: resetToken.clienteId, }
                })
            //deletando o token depois de usado
            await resetPass.destroy({
                where: { id: resetToken.id }
            })
            return res.status(200).json({redirect: '/login', message: 'Senha atualizada com sucesso.'})
           
        } catch (error) {
            console.log(error)
            return res.status(500).json({message: 'Erro interno'})
        }
    }

    static async registerPost(req, res) {
        const { nome, telefone, email, senha, confirma_senha } = req.body

        //validando se veio todos os dados
        //se não vier nome ou nome for igual a string vazia mostra erro
        if (!nome || nome.trim() === "") {
            return res.status(400).json({message: 'Nome é obrigatório'})
        }
        //se não vier telefone ou telefone for igual a string vazia mostra erro
        else if (!telefone || telefone.trim() === "") {
            return res.status(400).json({message: 'Telefone é obrigatório'})
        }
        //se não vier email ou email for igual a string vazia mostra erro
        else if (!email || email.trim() === "") {
            return res.status(400).json({message: 'E-mail é obrigatório'})
        }
        else if (!senha) {
            return res.status(400).json({message: 'Senha é obrigatório'})
        }
        else if (!confirma_senha) {
            return res.status(400).json({message: 'Contra senha é obrigatório'})
        }

        if (senha !== confirma_senha) {
            return res.status(400).json({message: 'As senhas não conferem, tente novamente'})
        }

        const checkIfUserExists = await Cliente.findOne({ where: { telefone } })

        if (checkIfUserExists) {
            return res.status(400).json({message: 'Este telefone já possui uma conta. Faça login ou redefina sua senha caso não se lembre dela.'})
        }

        const salt = bcrypt.genSaltSync(10)
        const hashedSenha = bcrypt.hashSync(senha, salt)

        const cliente = {
            nome,
            telefone,
            email,
            senha: hashedSenha,
            tipo_usuario: "user",
        }

        try {
            const novoCliente = await Cliente.create(cliente)
            const token = jwt.sign({ id: novoCliente.id }, process.env.JWT_SECRET, { expiresIn: '1h' })
            res.cookie(
                'token',
                token,
                {
                    httpOnly: true,
                    secure: false,
                    maxAge: 3600000,
                }
            )
            return res.status(200).json({redirect: '/', message: 'Cadastro realizado com sucesso'})
        } catch (err) {
            console.log(err)
            return res.status(500).json({message: 'Erro ao realizar cadastro'})
        }
    }
    static logout(req, res) {
        res.clearCookie('token')
        return res.status(200).json({redirect: '/login', message: 'Até mais!'})
    }
}