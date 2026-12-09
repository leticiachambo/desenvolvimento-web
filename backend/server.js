// Servidor da API GTA VI Explorer — enxuto: middlewares + rotas + listen.
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import itensRoutes from './routes/itens.js';
import { testarConexao } from './db/mysql.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Só os endereços listados em CORS_ORIGIN podem chamar a API pelo navegador
const origensPermitidas = (process.env.CORS_ORIGIN ?? '').split(',').map(o => o.trim()).filter(Boolean);
app.use(cors({ origin: origensPermitidas }));
app.use(express.json());

app.get('/', (req, res) => res.json({ api: 'GTA VI Explorer', status: 'online' }));
app.use('/auth', authRoutes);
app.use('/itens', itensRoutes);

// Rota inexistente
app.use((req, res) => res.status(404).json({ erro: 'Rota não encontrada' }));

// JSON mal formatado no corpo da requisição
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido no corpo da requisição' });
  }
  console.error(err);
  res.status(500).json({ erro: 'Erro interno do servidor' });
});

app.listen(PORT, () => {
  console.log(`API rodando em http://localhost:${PORT}`);
  if (!process.env.JWT_SECRET) {
    console.error('\n⚠️  JWT_SECRET está vazio no arquivo .env — o login não vai funcionar.\n');
  }
  testarConexao();
});
