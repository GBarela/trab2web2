import crypto from 'crypto';

// Armazenamento de sessões em memória (em produção usar Redis ou similar)
const sessions = new Map();

// Gera um ID de sessão único
function generateSessionId() {
    return crypto.randomBytes(32).toString('hex');
}

// Middleware de sessão
export function sessionMiddleware(req, res, next) {
    // Pega o session ID do cookie
    const cookies = parseCookies(req.headers.cookie || '');
    let sessionId = cookies['sessionId'];
    
    // Se não existe sessão ou é inválida, cria uma nova
    if (!sessionId || !sessions.has(sessionId)) {
        sessionId = generateSessionId();
        sessions.set(sessionId, {});
        res.setHeader('Set-Cookie', `sessionId=${sessionId}; HttpOnly; Path=/; SameSite=Lax`);
    }
    
    // Adiciona a sessão ao request
    req.session = sessions.get(sessionId);
    req.sessionId = sessionId;
    
    // Função para destruir a sessão (logout)
    req.destroySession = () => {
        sessions.delete(sessionId);
        res.setHeader('Set-Cookie', `sessionId=; HttpOnly; Path=/; Max-Age=0`);
    };
    
    next();
}

// Middleware que requer autenticação
export function requireAuth(req, res, next) {
    if (!req.session || !req.session.userId) {
        return res.redirect('/login');
    }
    next();
}

// Middleware que adiciona o usuário ao res.locals (disponível nas views)
export async function loadUser(req, res, next) {
    res.locals.user = null;
    if (req.session && req.session.userId) {
        // O usuário será carregado do banco quando necessário
        res.locals.user = {
            id: req.session.userId,
            name: req.session.userName,
            email: req.session.userEmail
        };
    }
    next();
}

// Helper para parsear cookies
function parseCookies(cookieHeader) {
    const cookies = {};
    if (!cookieHeader) return cookies;
    
    cookieHeader.split(';').forEach(cookie => {
        const [name, ...rest] = cookie.split('=');
        if (name && rest.length > 0) {
            cookies[name.trim()] = rest.join('=').trim();
        }
    });
    
    return cookies;
}
