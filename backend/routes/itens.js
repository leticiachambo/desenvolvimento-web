// Rotas do recurso "itens". Leitura é pública; escrita exige login (JWT).
import { Router } from 'express';
import { listar, buscarPorId, criar, atualizar, excluir } from '../controllers/itensController.js';
import { exigirLogin } from '../middlewares/auth.js';

const router = Router();

router.get('/', listar);
router.get('/:id', buscarPorId);
router.post('/', exigirLogin, criar);
router.put('/:id', exigirLogin, atualizar);
router.delete('/:id', exigirLogin, excluir);

export default router;
