/* =========================================================
   GTA VI Explorer — frontend
   Autora: Letícia Souza dos Santos Chambó

   Consome a API própria (Node.js/Express) com fetch + async/await:
   - GET  /itens?busca=&categoria=&ordem=   → listagem (pública)
   - GET  /itens/:id                        → detalhes (pública)
   - POST/PUT/DELETE /itens                 → exigem token JWT
   - POST /auth/login, /auth/registro e GET /auth/me → sessão
   ========================================================= */

// Endereço da API (backend rodando com "npm run dev")
const API_URL = 'http://localhost:3000';
const CHAVE_TOKEN = 'gtavi_token';

// ---------- Elementos da página ----------
const $ = seletor => document.querySelector(seletor);

const listaItens = $('#lista-itens');
const estadoLista = $('#estado-lista');
const contador = $('#contador');
const formFiltros = $('#form-filtros');
const campoBusca = $('#campo-busca');
const filtroCategoria = $('#filtro-categoria');
const filtroOrdem = $('#filtro-ordem');

const formLogin = $('#form-login');
const formRegistro = $('#form-registro');
const loginAlerta = $('#login-alerta');

const formItem = $('#form-item');
const itemTitulo = $('#itemTitulo');
const itemAlerta = $('#item-alerta');
const btnSalvarItem = $('#btn-salvar-item');

const detalhesTitulo = $('#detalhesTitulo');
const detalhesCorpo = $('#detalhesCorpo');

// Modais do Bootstrap
const modal = id => bootstrap.Modal.getOrCreateInstance(document.getElementById(id));
const modalDetalhes = modal('modalDetalhes');
const modalLogin = modal('modalLogin');
const modalItem = modal('modalItem');
const modalExcluir = modal('modalExcluir');

// Fecha um modal e só depois executa a ação. Abrir outro modal (como o login) enquanto
// este ainda está fechando faz o Bootstrap liberar a rolagem da página por baixo.
const depoisDeFechar = (id, acao) => {
  const elemento = document.getElementById(id);
  if (!elemento.classList.contains('show')) return acao();
  elemento.addEventListener('hidden.bs.modal', acao, { once: true });
  modal(id).hide();
};

// ---------- Estado da aplicação ----------
let token = localStorage.getItem(CHAVE_TOKEN);
let usuario = null;          // { id, nome, email } quando logado
let itens = [];              // último resultado da listagem
let itemEmEdicao = null;     // item sendo editado (null = novo)
let itemParaExcluir = null;
let ultimaBusca = 0;         // número da listagem mais recente (para ignorar respostas atrasadas)

/* =========================================================
   Utilitários
   ========================================================= */

// Escapa texto vindo da API antes de inserir no HTML (evita XSS).
// Troca também as aspas, porque alguns valores vão dentro de atributos (src, alt, value):
// sem isso, um título com " fecharia o atributo e poderia injetar código na página.
const ENTIDADES_HTML = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapar = texto => String(texto ?? '').replace(/[&<>"']/g, caractere => ENTIDADES_HTML[caractere]);

// Executa a função só depois que o usuário para de digitar
const debounce = (funcao, espera = 300) => {
  let temporizador;
  return (...args) => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => funcao(...args), espera);
  };
};

const classeCategoria = categoria =>
  'badge-' + categoria.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const formatarData = iso => new Date(iso).toLocaleDateString('pt-BR');

const htmlAlerta = (mensagem, tipo = 'danger') => `
  <div class="alert alert-${tipo}" role="alert">${mensagem}</div>`;

/* =========================================================
   Comunicação com a API
   ========================================================= */

// Erro com o status HTTP, para tratar cada caso (400, 401, 404, 500...)
class ErroApi extends Error {
  constructor(status, mensagem, detalhes = []) {
    super(mensagem);
    this.status = status;
    this.detalhes = detalhes;
  }
}

// Faz a requisição, envia o token (se houver) e devolve o JSON
const api = async (caminho, { metodo = 'GET', corpo } = {}) => {
  const cabecalhos = { 'Content-Type': 'application/json' };
  if (token) cabecalhos.Authorization = `Bearer ${token}`;

  let resposta;
  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      method: metodo,
      headers: cabecalhos,
      body: corpo ? JSON.stringify(corpo) : undefined
    });
  } catch {
    throw new ErroApi(0, 'Não foi possível conectar à API. Verifique se o backend está rodando (npm run dev).');
  }

  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    throw new ErroApi(resposta.status, dados.erro || `Erro ${resposta.status}`, dados.detalhes);
  }
  return dados;
};

// Mensagem amigável para cada tipo de erro.
// "prefixosDaTela" troca o rótulo em uma tela específica (no login, 401 é senha errada, não sessão vencida)
const mensagemDeErro = (erro, prefixosDaTela = {}) => {
  if (!(erro instanceof ErroApi)) return 'Ocorreu um erro inesperado.';
  const detalhes = erro.detalhes?.length
    ? `<ul class="mb-0 mt-1">${erro.detalhes.map(d => `<li>${escapar(d)}</li>`).join('')}</ul>`
    : '';
  const prefixos = {
    400: 'Verifique os dados enviados',
    401: 'Sessão inválida',
    403: 'Ação não permitida',
    404: 'Não encontrado',
    500: 'Erro no servidor',
    ...prefixosDaTela
  };
  const prefixo = prefixos[erro.status] ?? (erro.status >= 500 ? prefixos[500] : '');
  return `${prefixo ? `<strong>${prefixo}:</strong> ` : ''}${escapar(erro.message)}${detalhes}`;
};

const ehNaoAutorizado = erro => erro instanceof ErroApi && erro.status === 401;

// 401 em rota protegida → encerra a sessão e volta para o login
const tratarNaoAutorizado = erro => {
  if (!ehNaoAutorizado(erro)) return false;
  encerrarSessao();
  abrirLogin('Sua sessão expirou ou é inválida. Entre novamente para continuar.');
  return true;
};

/* =========================================================
   Avisos (toasts do Bootstrap)
   ========================================================= */

const mostrarToast = (mensagem, tipo = 'success') => {
  const icones = { success: 'check-circle-fill', danger: 'exclamation-triangle-fill', info: 'info-circle-fill' };
  const elemento = document.createElement('div');
  elemento.className = `toast align-items-center text-bg-${tipo} border-0`;
  elemento.setAttribute('role', tipo === 'danger' ? 'alert' : 'status');
  elemento.innerHTML = `
    <div class="d-flex">
      <div class="toast-body"><i class="bi bi-${icones[tipo]} me-2" aria-hidden="true"></i>${mensagem}</div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Fechar aviso"></button>
    </div>`;
  $('#area-toasts').appendChild(elemento);
  elemento.addEventListener('hidden.bs.toast', () => elemento.remove());
  bootstrap.Toast.getOrCreateInstance(elemento, { delay: 5000 }).show();
};

/* =========================================================
   Sessão (login, cadastro, sair)
   ========================================================= */

// Mostra/oculta os elementos conforme o usuário esteja logado
const atualizarInterfaceSessao = () => {
  const logado = Boolean(usuario);
  document.querySelectorAll('.so-logado').forEach(el => el.classList.toggle('d-none', !logado));
  document.querySelectorAll('.so-visitante').forEach(el => el.classList.toggle('d-none', logado));
  if (logado) {
    $('#usuario-nome').textContent = usuario.nome;
    $('#usuario-email').textContent = usuario.email;
    $('#usuario-avatar').textContent = usuario.nome.trim().charAt(0).toUpperCase();
  }
  renderizarCards(); // os botões de editar/excluir dependem do usuário
};

const iniciarSessao = (novoToken, dadosUsuario) => {
  token = novoToken;
  usuario = dadosUsuario;
  localStorage.setItem(CHAVE_TOKEN, token);
  atualizarInterfaceSessao();
};

const encerrarSessao = () => {
  token = null;
  usuario = null;
  localStorage.removeItem(CHAVE_TOKEN);
  atualizarInterfaceSessao();
};

// Ao abrir a página, confere se o token salvo ainda é válido
const restaurarSessao = async () => {
  if (!token) return atualizarInterfaceSessao();
  try {
    usuario = await api('/auth/me');
  } catch (erro) {
    // Só descarta o token se a API disser que ele não vale mais (401).
    // Se a API estiver fora do ar, o token fica guardado para a próxima tentativa.
    if (ehNaoAutorizado(erro)) {
      token = null;
      localStorage.removeItem(CHAVE_TOKEN);
    }
  }
  atualizarInterfaceSessao();
};

const abrirLogin = (mensagem = '') => {
  loginAlerta.innerHTML = mensagem ? htmlAlerta(escapar(mensagem), 'warning') : '';
  bootstrap.Tab.getOrCreateInstance($('#aba-entrar')).show();
  modalLogin.show();
};

// O "required" e o "minlength" do HTML aceitam "   ", mas o valor é enviado com trim()
// e a API recusaria. Aqui o campo só vale se tiver o mínimo de caracteres sem contar os espaços.
const CAMPOS_DE_TEXTO = 'input[type="text"][required], textarea[required]';
const conferirEspacos = campo => {
  const minimo = Math.max(campo.minLength, 1);
  const soEspacos = campo.value !== '' && campo.value.trim().length < minimo;
  campo.setCustomValidity(soEspacos ? 'Preencha com texto, não apenas espaços.' : '');
};
document.addEventListener('input', evento => {
  if (evento.target.matches(CAMPOS_DE_TEXTO)) conferirEspacos(evento.target);
});

// Valida o formulário com as regras do HTML (required, minlength...) e mostra os erros
const formularioValido = form => {
  form.querySelectorAll(CAMPOS_DE_TEXTO).forEach(conferirEspacos);
  form.classList.add('was-validated');
  return form.checkValidity();
};

const limparFormulario = form => {
  form.reset();
  form.classList.remove('was-validated');
};

const enviarAutenticacao = async (form, caminho, corpo, mensagemSucesso) => {
  if (!formularioValido(form)) return;
  const botao = form.querySelector('[type=submit]');
  botao.disabled = true;
  try {
    const resposta = await api(caminho, { metodo: 'POST', corpo });
    iniciarSessao(resposta.token, resposta.usuario);
    limparFormulario(form);
    modalLogin.hide();
    mostrarToast(mensagemSucesso(resposta.usuario));
  } catch (erro) {
    loginAlerta.innerHTML = htmlAlerta(mensagemDeErro(erro, { 401: 'Não foi possível entrar' }));
  } finally {
    botao.disabled = false;
  }
};

formLogin.addEventListener('submit', evento => {
  evento.preventDefault();
  enviarAutenticacao(formLogin, '/auth/login', {
    email: $('#login-email').value.trim(),
    senha: $('#login-senha').value
  }, u => `Bem-vinda(o), ${escapar(u.nome)}!`);
});

formRegistro.addEventListener('submit', evento => {
  evento.preventDefault();
  enviarAutenticacao(formRegistro, '/auth/registro', {
    nome: $('#registro-nome').value.trim(),
    email: $('#registro-email').value.trim(),
    senha: $('#registro-senha').value
  }, u => `Conta criada! Bem-vinda(o), ${escapar(u.nome)}.`);
});

$('#btn-abrir-login').addEventListener('click', () => abrirLogin());
$('#btn-sair').addEventListener('click', () => {
  encerrarSessao();
  mostrarToast('Você saiu da sua conta.', 'info');
});

/* =========================================================
   Listagem (GET /itens com busca, categoria e ordem)
   ========================================================= */

const htmlCarregando = mensagem => `
  <div class="estado d-flex flex-column align-items-center justify-content-center text-center" role="status">
    <div class="spinner-border text-danger mb-3" aria-hidden="true"></div>
    <p class="mb-0">${escapar(mensagem)}</p>
  </div>`;

// Monta a query string a partir dos campos de busca/filtro/ordem
const montarQuery = () => {
  const parametros = new URLSearchParams({ ordem: filtroOrdem.value });
  const busca = campoBusca.value.trim();
  if (busca) parametros.set('busca', busca);
  if (filtroCategoria.value) parametros.set('categoria', filtroCategoria.value);
  return parametros.toString();
};

const carregarItens = async () => {
  const estaBusca = ++ultimaBusca;
  listaItens.innerHTML = '';
  contador.textContent = '';
  estadoLista.innerHTML = htmlCarregando('Carregando catálogo...');
  try {
    const resultado = await api(`/itens?${montarQuery()}`);
    // Se outra busca começou enquanto esta esperava, a resposta está desatualizada
    if (estaBusca !== ultimaBusca) return;
    itens = resultado;
    estadoLista.innerHTML = '';
    renderizarCards();
    atualizarSugestoesImagem();
  } catch (erro) {
    if (estaBusca !== ultimaBusca) return;
    itens = [];
    estadoLista.innerHTML = `
      <div class="alert alert-danger text-center py-4" role="alert">
        <i class="bi bi-wifi-off fs-1 d-block mb-2" aria-hidden="true"></i>
        <p class="mb-3">${mensagemDeErro(erro)}</p>
        <button type="button" class="btn btn-light" id="btn-tentar-novamente">
          <i class="bi bi-arrow-clockwise" aria-hidden="true"></i> Tentar novamente
        </button>
      </div>`;
    $('#btn-tentar-novamente').addEventListener('click', () => {
      if (token && !usuario) restaurarSessao(); // a API pode ter voltado: tenta recuperar a sessão também
      carregarItens();
    });
  }
};

const ehDono = item => Boolean(usuario) && item.usuario_id === usuario.id;

const htmlImagem = (item, classe) => item.imagem
  ? `<img src="${escapar(item.imagem)}" class="${classe}" alt="Imagem de ${escapar(item.titulo)} (${escapar(item.categoria)})" loading="lazy">`
  : `<div class="${classe} imagem-vazia" role="img" aria-label="Item sem imagem"><i class="bi bi-image" aria-hidden="true"></i></div>`;

const htmlCard = item => `
  <div class="col-12 col-sm-6 col-lg-4 col-xl-3">
    <article class="card card-item h-100 shadow-sm">
      ${htmlImagem(item, 'card-img-top')}
      <div class="card-body d-flex flex-column">
        <div class="d-flex flex-wrap gap-1 mb-2">
          <span class="badge badge-categoria ${classeCategoria(item.categoria)}">${escapar(item.categoria)}</span>
          ${ehDono(item) ? '<span class="badge text-bg-light">Seu item</span>' : ''}
        </div>
        <h3 class="card-title h5">${escapar(item.titulo)}</h3>
        <p class="card-text text-body-secondary small flex-grow-1">${escapar(item.resumo)}</p>
        <div class="d-flex gap-2 mt-2">
          <button type="button" class="btn btn-neon btn-sm flex-grow-1" data-acao="detalhes" data-id="${item.id}">
            <i class="bi bi-eye" aria-hidden="true"></i> Detalhes<span class="visually-hidden"> de ${escapar(item.titulo)}</span>
          </button>
          ${ehDono(item) ? `
          <button type="button" class="btn btn-outline-light btn-sm" data-acao="editar" data-id="${item.id}">
            <i class="bi bi-pencil" aria-hidden="true"></i><span class="visually-hidden">Editar ${escapar(item.titulo)}</span>
          </button>
          <button type="button" class="btn btn-outline-danger btn-sm" data-acao="excluir" data-id="${item.id}">
            <i class="bi bi-trash" aria-hidden="true"></i><span class="visually-hidden">Excluir ${escapar(item.titulo)}</span>
          </button>` : ''}
        </div>
      </div>
    </article>
  </div>`;

const renderizarCards = () => {
  listaItens.innerHTML = itens.map(htmlCard).join('');
  if (estadoLista.querySelector('.alert-danger, .spinner-border')) return; // erro ou carregando
  contador.textContent = `${itens.length} ${itens.length === 1 ? 'item encontrado' : 'itens encontrados'}.`;
  estadoLista.innerHTML = itens.length ? '' : `
    <div class="alert alert-secondary text-center py-5" role="status">
      <i class="bi bi-emoji-frown fs-1 d-block mb-2" aria-hidden="true"></i>
      Nenhum item encontrado. Tente outro termo ou categoria.
    </div>`;
};

// Sugestões de imagens do projeto para o formulário (sem repetir)
const atualizarSugestoesImagem = () => {
  const imagens = [...new Set(itens.map(item => item.imagem).filter(Boolean))].sort();
  $('#imagens-sugeridas').innerHTML = imagens.map(src => `<option value="${escapar(src)}">`).join('');
};

// Busca enquanto digita (com atraso) e ao trocar categoria/ordem
campoBusca.addEventListener('input', debounce(carregarItens));
filtroCategoria.addEventListener('change', carregarItens);
filtroOrdem.addEventListener('change', carregarItens);
formFiltros.addEventListener('submit', evento => evento.preventDefault());
formFiltros.addEventListener('reset', () => setTimeout(carregarItens, 0));

// Imagem quebrada → mostra o bloco "sem imagem"
document.addEventListener('error', evento => {
  const img = evento.target;
  if (img.tagName === 'IMG') {
    img.replaceWith(Object.assign(document.createElement('div'), {
      className: `${img.className} imagem-vazia`,
      innerHTML: '<i class="bi bi-image" aria-hidden="true"></i>'
    }));
  }
}, true);

/* =========================================================
   Detalhes (GET /itens/:id)
   ========================================================= */

const abrirDetalhes = async id => {
  detalhesTitulo.textContent = 'Carregando...';
  detalhesCorpo.innerHTML = htmlCarregando('Buscando detalhes do item...');
  modalDetalhes.show();
  try {
    const item = await api(`/itens/${id}`);
    detalhesTitulo.textContent = item.titulo;
    const paragrafos = (item.descricao || item.resumo)
      .split(/\n+/).filter(Boolean).map(p => `<p>${escapar(p)}</p>`).join('');
    detalhesCorpo.innerHTML = `
      <article>
        <figure class="mb-3">${htmlImagem(item, 'detalhe-imagem rounded')}</figure>
        <span class="badge badge-categoria ${classeCategoria(item.categoria)} mb-3">${escapar(item.categoria)}</span>
        ${paragrafos}
        <p class="small text-body-secondary mb-0">
          Cadastrado por <strong>${escapar(item.autor)}</strong> em ${formatarData(item.criado_em)}
          ${item.atualizado_em !== item.criado_em ? `· atualizado em ${formatarData(item.atualizado_em)}` : ''}
        </p>
      </article>`;
  } catch (erro) {
    detalhesTitulo.textContent = 'Não foi possível abrir';
    detalhesCorpo.innerHTML = htmlAlerta(mensagemDeErro(erro));
  }
};

/* =========================================================
   Cadastro e edição (POST / PUT) — mesmo formulário
   ========================================================= */

const camposItem = {
  titulo: $('#item-titulo'),
  categoria: $('#item-categoria'),
  resumo: $('#item-resumo'),
  descricao: $('#item-descricao'),
  imagem: $('#item-imagem')
};

const abrirFormulario = (item = null) => {
  itemEmEdicao = item;
  limparFormulario(formItem);
  itemAlerta.innerHTML = '';
  itemTitulo.textContent = item ? `Editar: ${item.titulo}` : 'Novo item';
  Object.entries(camposItem).forEach(([campo, input]) => { input.value = item?.[campo] ?? ''; });
  modalItem.show();
};

formItem.addEventListener('submit', async evento => {
  evento.preventDefault();
  if (!formularioValido(formItem)) {
    itemAlerta.innerHTML = htmlAlerta('Corrija os campos destacados antes de salvar.', 'warning');
    return;
  }
  const corpo = Object.fromEntries(Object.entries(camposItem).map(([campo, input]) => [campo, input.value.trim()]));
  btnSalvarItem.disabled = true;
  try {
    const salvo = itemEmEdicao
      ? await api(`/itens/${itemEmEdicao.id}`, { metodo: 'PUT', corpo })
      : await api('/itens', { metodo: 'POST', corpo });
    modalItem.hide();
    mostrarToast(`"${escapar(salvo.titulo)}" ${itemEmEdicao ? 'atualizado' : 'cadastrado'} com sucesso!`);
    await carregarItens();
  } catch (erro) {
    if (ehNaoAutorizado(erro)) return depoisDeFechar('modalItem', () => tratarNaoAutorizado(erro));
    itemAlerta.innerHTML = htmlAlerta(mensagemDeErro(erro));
  } finally {
    btnSalvarItem.disabled = false;
  }
});

$('#btn-novo-item').addEventListener('click', () => abrirFormulario());

/* =========================================================
   Exclusão (DELETE) com confirmação
   ========================================================= */

const abrirConfirmacao = item => {
  itemParaExcluir = item;
  $('#excluir-nome').textContent = item.titulo;
  modalExcluir.show();
};

$('#btn-confirmar-exclusao').addEventListener('click', async evento => {
  const botao = evento.currentTarget;
  botao.disabled = true;
  try {
    await api(`/itens/${itemParaExcluir.id}`, { metodo: 'DELETE' });
    modalExcluir.hide();
    mostrarToast(`"${escapar(itemParaExcluir.titulo)}" foi excluído.`);
    await carregarItens();
  } catch (erro) {
    depoisDeFechar('modalExcluir', () => {
      if (!tratarNaoAutorizado(erro)) mostrarToast(mensagemDeErro(erro), 'danger');
    });
  } finally {
    botao.disabled = false;
  }
});

/* =========================================================
   Cliques nos botões dos cards (delegação de eventos)
   ========================================================= */

listaItens.addEventListener('click', evento => {
  const botao = evento.target.closest('[data-acao]');
  if (!botao) return;
  const item = itens.find(i => i.id === Number(botao.dataset.id));
  const acoes = {
    detalhes: () => abrirDetalhes(item.id),
    editar: () => abrirFormulario(item),
    excluir: () => abrirConfirmacao(item)
  };
  acoes[botao.dataset.acao]?.();
});

// No celular, fecha o menu ao clicar em um link ou botão dele
const menuPrincipal = $('#menuPrincipal');
menuPrincipal.querySelectorAll('.nav-link, .btn').forEach(link => {
  link.addEventListener('click', () => {
    if (menuPrincipal.classList.contains('show')) bootstrap.Collapse.getOrCreateInstance(menuPrincipal).hide();
  });
});

/* =========================================================
   Início
   ========================================================= */
restaurarSessao();
carregarItens();
