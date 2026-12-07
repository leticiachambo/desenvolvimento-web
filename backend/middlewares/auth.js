// Middleware de autenticação (opção A — JWT).
// Lê o cabeçalho "Authorization: Bearer <token>", valida o token e
// coloca os dados do usuário em req.usuario. Sem token válido → 401.
import jwt from 'jsonwebtoken';

export const exigirLogin = (req, res, next) => {
  const [tipo, token] = (req.headers.authorization ?? '').split(' ');
  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ erro: 'Token não informado. Faça login para continuar.' });
  }
  try {
    req.usuario = jwt.verify(token, process.env.JWT_SECRET); // { id, nome, email }
    next();
  } catch {
    return res.status(401).json({ erro: 'Token inválido ou expirado. Faça login novamente.' });
  }
};
