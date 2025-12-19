import express from 'express';

// Middlewares
import { loggerMiddleware } from './middlewares/logger.js';
import { sessionMiddleware, loadUser } from './middlewares/session.js';

// Routes
import authRoutes from './routes/authRoutes.js';
import pinRoutes from './routes/pinRoutes.js';

const app = express();
const PORT = 3000;

// Middleware para parsear body
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Configuração do EJS
app.set("view engine", "ejs");
app.set("views", "./src/views");

// Arquivos estáticos
app.use(express.static('public'));

// Middleware de logs
app.use(loggerMiddleware);

// Middleware de sessão
app.use(sessionMiddleware);
app.use(loadUser);

// Rotas
app.use(authRoutes);
app.use(pinRoutes);

// 404 - Rota não encontrada
app.use((req, res) => {
    res.status(404).send("NOT FOUND");
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Erro:', err);
    res.status(500).send("Erro interno do servidor");
});

app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
});