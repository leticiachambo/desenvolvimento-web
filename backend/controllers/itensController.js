// Regras e SQL do recurso principal: itens do catálogo.
// Todas as consultas usam marcadores "?" (nunca concatenação de texto).
import db from '../db/mysql.js';

export const CATEGORIAS = ['Personagens', 'Locais', 'Veículos', 'Vestuário'];

// Campos devolvidos nas consultas (com o nome de quem cadastrou)
const CAMPOS = `
  i.id, i.titulo, i.categoria, i.resumo, i.descricao, i.imagem,
  i.usuario_id, u.nome AS autor, i.criado_em, i.atualizado_em`;

// Converte o :id da rota em número inteiro positivo (ou null se inválido)
const lerId = valor => {
  const id = Number(valor);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const buscarItem = async id => {
  const [linhas] = await db.query(
    `SELECT ${CAMPOS} FROM itens i JOIN usuarios u ON u.id = i.usuario_id WHERE i.id = ?`, [id]);
  return linhas[0] ?? null;
};

// Valida o corpo da requisição de criação/edição
const validarItem = corpo => {
  const dados = {
    titulo: String(corpo?.titulo ?? '').trim(),
    categoria: String(corpo?.categoria ?? '').trim(),
    resumo: String(corpo?.resumo ?? '').trim(),
    descricao: String(corpo?.descricao ?? '').trim() || null,
    imagem: String(corpo?.imagem ?? '').trim() || null
  };
  const erros = [];
  if (dados.titulo.length < 2 || dados.titulo.length > 100) erros.push('titulo deve ter entre 2 e 100 caracteres');
  if (!CATEGORIAS.includes(dados.categoria)) erros.push(`categoria deve ser uma destas: ${CATEGORIAS.join(', ')}`);
  if (dados.resumo.length < 10 || dados.resumo.length > 255) erros.push('resumo deve ter entre 10 e 255 caracteres');
  if (dados.descricao && dados.descricao.length > 5000) erros.push('descricao deve ter no máximo 5000 caracteres');
  if (dados.imagem && (dados.imagem.length > 255 || !/^(https?:\/\/|img\/)/.test(dados.imagem))) {
    erros.push('imagem deve ser uma URL (http/https) ou um caminho começando com img/');
  }
  return { dados, erros };
};

// GET /itens?busca=&categoria=&ordem=asc|desc
export const listar = async (req, res) => {
  try {
    const busca = `%${req.query.busca ?? ''}%`;
    const ordem = req.query.ordem === 'desc' ? 'DESC' : 'ASC'; // lista fechada (ORDER BY não aceita "?")
    const params = [busca, busca];
    let filtroCategoria = '';
    const { categoria } = req.query;
    if (categoria) {
      // Só aceita uma categoria da lista (?categoria=A&categoria=B chega como vetor e também é recusado)
      if (!CATEGORIAS.includes(categoria)) {
        return res.status(400).json({ erro: `categoria deve ser uma destas: ${CATEGORIAS.join(', ')}` });
      }
      filtroCategoria = 'AND i.categoria = ?';
      params.push(categoria);
    }
    const [linhas] = await db.query(
      `SELECT ${CAMPOS} FROM itens i JOIN usuarios u ON u.id = i.usuario_id
       WHERE (i.titulo LIKE ? OR i.resumo LIKE ?) ${filtroCategoria}
       ORDER BY i.titulo ${ordem}`,
      params
    );
    res.status(200).json(linhas);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao listar itens' });
  }
};

// GET /itens/:id
export const buscarPorId = async (req, res) => {
  try {
    const id = lerId(req.params.id);
    const item = id && await buscarItem(id);
    if (!item) return res.status(404).json({ erro: 'Item não encontrado' });
    res.status(200).json(item);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao buscar item' });
  }
};

// POST /itens (protegida) — o dono vem do token, nunca do corpo
export const criar = async (req, res) => {
  try {
    const { dados, erros } = validarItem(req.body);
    if (erros.length) return res.status(400).json({ erro: 'Dados inválidos', detalhes: erros });

    const [resultado] = await db.query(
      'INSERT INTO itens (titulo, categoria, resumo, descricao, imagem, usuario_id) VALUES (?, ?, ?, ?, ?, ?)',
      [dados.titulo, dados.categoria, dados.resumo, dados.descricao, dados.imagem, req.usuario.id]
    );
    res.status(201).json(await buscarItem(resultado.insertId));
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao cadastrar item' });
  }
};

// PUT /itens/:id (protegida) — só quem cadastrou pode editar
export const atualizar = async (req, res) => {
  try {
    const id = lerId(req.params.id);
    const item = id && await buscarItem(id);
    if (!item) return res.status(404).json({ erro: 'Item não encontrado' });
    if (item.usuario_id !== req.usuario.id) {
      return res.status(403).json({ erro: 'Você só pode editar itens que você cadastrou' });
    }

    const { dados, erros } = validarItem(req.body);
    if (erros.length) return res.status(400).json({ erro: 'Dados inválidos', detalhes: erros });

    await db.query(
      'UPDATE itens SET titulo = ?, categoria = ?, resumo = ?, descricao = ?, imagem = ? WHERE id = ?',
      [dados.titulo, dados.categoria, dados.resumo, dados.descricao, dados.imagem, id]
    );
    res.status(200).json(await buscarItem(id));
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao atualizar item' });
  }
};

// DELETE /itens/:id (protegida) — só quem cadastrou pode excluir
export const excluir = async (req, res) => {
  try {
    const id = lerId(req.params.id);
    const item = id && await buscarItem(id);
    if (!item) return res.status(404).json({ erro: 'Item não encontrado' });
    if (item.usuario_id !== req.usuario.id) {
      return res.status(403).json({ erro: 'Você só pode excluir itens que você cadastrou' });
    }

    await db.query('DELETE FROM itens WHERE id = ?', [id]);
    res.status(200).json({ mensagem: 'Item excluído com sucesso', id });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao excluir item' });
  }
};
