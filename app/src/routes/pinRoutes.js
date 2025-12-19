import { Router } from 'express';
import { getHome, getPublish, postPublish, toggleLike, deletePin } from '../controllers/pinController.js';
import { requireAuth } from '../middlewares/session.js';

const router = Router();

// Página inicial (pública)
router.get('/', getHome);

// Publicação (requer autenticação)
router.get('/publish', requireAuth, getPublish);
router.post('/publish', requireAuth, postPublish);

// Like/Unlike (requer autenticação)
router.post('/pin/:id/like', toggleLike);

// Deletar pin (requer autenticação)
router.delete('/pin/:id', requireAuth, deletePin);

export default router;
