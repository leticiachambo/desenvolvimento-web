// Rotas de autenticação
import { Router } from 'express';
import { registrar, login, perfil } from '../controllers/authController.js';
import { exigirLogin } from '../middlewares/auth.js';

const router = Router();

router.post('/registro', registrar);
router.post('/login', login);
router.get('/me', exigirLogin, perfil);

export default router;
