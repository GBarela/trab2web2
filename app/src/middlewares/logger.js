// Middleware de logs - loga todas as ações feitas
// Indica IP, HTTP Method, Payload (esconde passwords), Response Status Code

const sensitiveFields = ['password', 'senha', 'pass', 'pwd'];

function maskSensitiveData(obj) {
    if (!obj || typeof obj !== 'object') return obj;
    
    const masked = { ...obj };
    for (const key of Object.keys(masked)) {
        if (sensitiveFields.includes(key.toLowerCase())) {
            masked[key] = '******';
        } else if (typeof masked[key] === 'object') {
            masked[key] = maskSensitiveData(masked[key]);
        }
    }
    return masked;
}

export function loggerMiddleware(req, res, next) {
    const startTime = Date.now();
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const method = req.method;
    const url = req.originalUrl;
    
    // Captura o payload (body) e mascara dados sensíveis
    const payload = req.body ? maskSensitiveData(req.body) : null;
    
    // Intercepta o final da response para capturar o status code
    const originalEnd = res.end;
    res.end = function(...args) {
        const duration = Date.now() - startTime;
        const statusCode = res.statusCode;
        
        const logData = {
            timestamp: new Date().toISOString(),
            ip,
            method,
            url,
            statusCode,
            duration: `${duration}ms`,
            payload: payload && Object.keys(payload).length > 0 ? payload : undefined
        };
        
        console.log('[LOG]', JSON.stringify(logData, null, 2));
        
        originalEnd.apply(res, args);
    };
    
    next();
}
