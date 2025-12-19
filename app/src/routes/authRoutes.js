import { Router } from 'express';
import { getLogin, postLogin, getSignup, postSignup, logout } from '../controllers/authController.js';

const router = Router();

// Páginas de autenticação
router.get('/login', getLogin);
router.post('/login', postLogin);
router.get('/signup', getSignup);
router.post('/signup', postSignup);
router.get('/logout', logout);

export default router;
