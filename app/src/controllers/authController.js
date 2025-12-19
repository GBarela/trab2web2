import prisma from '../db/prisma.js';
import crypto from 'crypto';

// Hash de senha simples (em produção usar bcrypt)
function hashPassword(password) {
    return crypto.createHash('sha256').update(password).digest('hex');
}

// Página de signup
export function getSignup(req, res) {
    if (req.session.userId) {
        return res.redirect('/');
    }
    res.render('signup', { error: null });
}

// Processar signup
export async function postSignup(req, res) {
    const { name, email, password, cpf } = req.body;
    
    if (!email || !password || !cpf) {
        return res.render('signup', { error: 'Todos os campos obrigatórios devem ser preenchidos' });
    }
    
    try {
        // Verifica se usuário já existe
        const existingUser = await prisma.usuario.findFirst({
            where: {
                OR: [
                    { email },
                    { cpf }
                ]
            }
        });
        
        if (existingUser) {
            return res.render('signup', { error: 'Email ou CPF já cadastrado' });
        }
        
        // Cria o usuário
        const user = await prisma.usuario.create({
            data: {
                name: name || null,
                email,
                password: hashPassword(password),
                cpf
            }
        });
        
        // Faz login automático após cadastro
        req.session.userId = user.id;
        req.session.userName = user.name;
        req.session.userEmail = user.email;
        
        res.redirect('/');
    } catch (error) {
        console.error('Erro ao criar usuário:', error);
        res.render('signup', { error: 'Erro ao criar conta. Tente novamente.' });
    }
}

// Página de login
export function getLogin(req, res) {
    if (req.session.userId) {
        return res.redirect('/');
    }
    res.render('login', { error: null });
}

// Processar login
export async function postLogin(req, res) {
    const { email, password } = req.body;
    
    if (!email || !password) {
        return res.render('login', { error: 'Email e senha são obrigatórios' });
    }
    
    try {
        const user = await prisma.usuario.findUnique({
            where: { email }
        });
        
        if (!user || user.password !== hashPassword(password)) {
            return res.render('login', { error: 'Email ou senha inválidos' });
        }
        
        // Salva dados na sessão
        req.session.userId = user.id;
        req.session.userName = user.name;
        req.session.userEmail = user.email;
        
        res.redirect('/');
    } catch (error) {
        console.error('Erro ao fazer login:', error);
        res.render('login', { error: 'Erro ao fazer login. Tente novamente.' });
    }
}

// Logout
export function logout(req, res) {
    req.destroySession();
    res.redirect('/login');
}
