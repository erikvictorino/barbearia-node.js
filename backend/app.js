//importando o .env
import dotenv from 'dotenv'
dotenv.config()
//porta onde vai rodar a aplicação
const PORT = process.env.PORT || 3000;

import cookieParser from 'cookie-parser'

import checkUser from './app/middlewares/checkUser.js'
//importando framework que vai ser usado no projeto
import express from 'express'

import session from 'express-session'

//importando as flash message
import flash from 'express-flash'
//banco a conexão com o banco
import conn from './config/database.js'

//importando as rotas
import homeRoutes from './app/routes/homeRoutes.js'
import authRoutes from './app/routes/authRoutes.js'
import servicoRoutes from './app/routes/servicoRoutes.js'
import userRoutes from './app/routes/userRoutes.js'

//iniciando express na variavel app
const app = express()

// configuração para receber dados do body das requisições (formulários)
app.use(
    express.urlencoded({
        extended: true
    })
)
app.use(express.json())

app.use(cookieParser())

app.use(
    session({
        name: "session",
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,

        cookie: {
            httpOnly: true,
            maxAge: 3600000
        }
    })
)

//ativando as flash message
app.use(flash())
app.use(checkUser)

// middleware para ROTAS
app.use('/api', authRoutes)
app.use('/api', homeRoutes)
app.use('/api', servicoRoutes)
app.use('/api', userRoutes)

async function start(){
    try {
        await conn.authenticate()
    } catch (error) {
        console.log(error)
    }    
}
start()

export default app