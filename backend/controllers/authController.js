// Regras de autenticação: cadastro, login e dados do usuário logado.
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../db/mysql.js';

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Gera o token JWT com expiração (o segredo vem do .env)
const gerarToken = usuario => jwt.sign(
  { id: usuario.id, nome: usuario.nome, email: usuario.email },
  process.env.JWT_SECRET,
  { expiresIn: process.env.JWT_EXPIRES_IN || '2h' }
);

const dadosPublicos = usuario => ({ id: usuario.id, nome: usuario.nome, email: usuario.email });

// POST /auth/registro
export const registrar = async (req, res) => {
  try {
    const nome = String(req.body?.nome ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const senha = String(req.body?.senha ?? '');

    const erros = [];
    if (nome.length < 2 || nome.length > 100) erros.push('nome deve ter entre 2 e 100 caracteres');
    if (!EMAIL_VALIDO.test(email) || email.length > 150) erros.push('email inválido');
    if (senha.length < 6) erros.push('senha deve ter pelo menos 6 caracteres');
    if (erros.length) return res.status(400).json({ erro: 'Dados inválidos', detalhes: erros });

    const [existentes] = await db.query('SELECT id FROM usuarios WHERE email = ?', [email]);
    if (existentes.length) return res.status(409).json({ erro: 'Este e-mail já está cadastrado' });

    const senhaHash = await bcrypt.hash(senha, 10);
    const [resultado] = await db.query(
      'INSERT INTO usuarios (nome, email, senha_hash) VALUES (?, ?, ?)',
      [nome, email, senhaHash]
    );
    const usuario = { id: resultado.insertId, nome, email };
    res.status(201).json({ token: gerarToken(usuario), usuario });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao cadastrar usuário' });
  }
};

// POST /auth/login
export const login = async (req, res) => {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const senha = String(req.body?.senha ?? '');
    if (!email || !senha) return res.status(400).json({ erro: 'Informe e-mail e senha' });

    const [linhas] = await db.query('SELECT * FROM usuarios WHERE email = ?', [email]);
    const usuario = linhas[0];
    const senhaConfere = usuario && await bcrypt.compare(senha, usuario.senha_hash);
    if (!senhaConfere) return res.status(401).json({ erro: 'E-mail ou senha incorretos' });

    res.status(200).json({ token: gerarToken(usuario), usuario: dadosPublicos(usuario) });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao fazer login' });
  }
};

// GET /auth/me (protegida) — confirma se o token ainda vale e devolve o usuário
export const perfil = async (req, res) => {
  try {
    const [linhas] = await db.query('SELECT id, nome, email FROM usuarios WHERE id = ?', [req.usuario.id]);
    if (!linhas.length) return res.status(401).json({ erro: 'Usuário não encontrado. Faça login novamente.' });
    res.status(200).json(linhas[0]);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao buscar usuário' });
  }
};
