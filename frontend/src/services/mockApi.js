// Implementação de demonstração da API (dados no navegador). Mesma interface do httpApi.
// As regras de negócio vêm de @compartilhado, as mesmas usadas pelo backend; aqui só há persistência simulada.
import {
  COLUNA,
  NOMES_COLUNAS,
  PERFIL,
  PRIORIDADES,
  SECOES_DOSSIE,
  STATUS_ENTREGA,
  TIPOS_ENTREGA,
  TIPO_PRORROGACAO,
  TIPOS_SOLICITACAO,
} from "@compartilhado/constantes.js";
import {
  ehBolsista,
  ehProjetista,
  ehResponsavel,
  estaFinalizado,
  exigirAtuar,
  exigirBolsista,
  exigirNaoLeitor,
  planejarConclusao,
  validarEnvioEntrega,
  validarMovimento,
  validarRevisao,
} from "@compartilhado/regras.js";
import { formatarPrazo, hoje, primeiroNome } from "../utils/formatacao.js";
import { gravarEstado, lerEstado, limparEstado } from "./mock/estado.js";
import { hashSenha } from "./mock/senha.js";
import { criarSemente } from "./mock/semente.js";

const CORES = ["#5b9a3a", "#7fb7d9", "#d98fb0", "#e0aa3e", "#b79be0", "#e08a5b"];
let ator = null;

const agora = () => new Date().toISOString();
const falha = (mensagem) => {
  throw new Error(mensagem);
};
const semSenha = ({ senhaHash: _descartado, ...usuario }) => usuario;
const ler = () => lerEstado(criarSemente);

// Executa uma alteração sobre uma cópia do estado e grava o resultado.
async function mutar(alteracao) {
  const estado = ler();
  const resultado = alteracao(estado);
  gravarEstado(estado);
  return resultado;
}

const cartaoDe = (estado, id) => estado.cartoes.find((c) => c.id === id) ?? falha("Cartão não encontrado.");
const usuarioDe = (estado, id) => estado.usuarios.find((u) => u.id === id) ?? falha("Usuário não encontrado.");
const itemDe = (estado, id) => estado.biblioteca.find((i) => i.id === id) ?? falha("Item não encontrado.");
const idsBolsistas = (estado) => estado.usuarios.filter((u) => ehBolsista(u) && u.ativo).map((u) => u.id);
const registrar = (cartao, acao) => cartao.historico.unshift({ quem: primeiroNome(ator), em: agora(), acao });

function avisar(estado, destinos, cartaoId, mensagem) {
  for (const usuarioId of new Set([].concat(destinos))) {
    if (usuarioId !== ator?.id)
      estado.notificacoes.unshift({ id: estado.proximoId++, usuarioId, cartaoId, mensagem, lida: false });
  }
}

// RN08: um aviso por usuário, cartão e prazo, enquanto o cartão não estiver concluído.
function gerarAvisosDePrazo(estado) {
  const dia = hoje();
  for (const c of estado.cartoes) {
    if (estaFinalizado(c) || !c.prazo || c.prazo > dia) continue;
    const chave = `prazo-${c.id}-${c.prazo}`;
    for (const usuarioId of new Set([...c.responsaveis, ...idsBolsistas(estado)])) {
      if (estado.notificacoes.some((n) => n.chave === chave && n.usuarioId === usuarioId)) continue;
      const mensagem = `Prazo ${c.prazo < dia ? "vencido" : "é hoje"}: “${c.titulo}”`;
      estado.notificacoes.unshift({ id: estado.proximoId++, usuarioId, cartaoId: c.id, mensagem, lida: false, chave });
    }
  }
}

// RN03: valida a conclusão e aprova a entrega enviada.
function concluir(estado, cartao) {
  const { aprovarEntrega } = planejarConclusao(cartao);
  if (aprovarEntrega) {
    cartao.entrega.status = STATUS_ENTREGA.APROVADA;
    registrar(cartao, "aprovou a entrega");
    avisar(estado, cartao.entrega.usuarioId, cartao.id, `Sua entrega em “${cartao.titulo}” foi aprovada`);
  }
  cartao.concluidoEm = agora();
}

const exigirSenhaValida = (senha) => (senha ?? "").length >= 6 || falha("A senha precisa ter ao menos 6 caracteres.");

const autenticacao = {
  async usuariosDemo() {
    return ler()
      .usuarios.filter((u) => u.ativo && !u.pendente)
      .map(({ nome, login, perfil }) => ({ nome, login, perfil }));
  },
  async entrar({ login, senha }) {
    const usuario = ler().usuarios.find((u) => u.login.toLowerCase() === (login ?? "").trim().toLowerCase());
    if (!usuario || usuario.senhaHash !== hashSenha(senha ?? "")) falha("Usuário ou senha incorretos.");
    if (usuario.pendente) falha("Seu cadastro ainda aguarda a aprovação do bolsista.");
    if (!usuario.ativo) falha("Usuário desativado.");
    ator = usuario;
    return semSenha(usuario);
  },
  async sessao() {
    return null; // a demonstração não mantém sessão entre recarregamentos
  },
  async sair() {
    ator = null;
  },
  // Autocadastro: sempre projetista e pendente de aprovação do bolsista.
  async cadastrar({ nome, login, senha }) {
    const estado = ler();
    login = (login ?? "").trim();
    if (!nome?.trim()) falha("Informe seu nome.");
    if (!/^[a-zA-Z0-9._-]{3,}$/.test(login))
      falha("Usuário: mínimo de 3 caracteres, só letras, números, ponto, hífen ou sublinhado.");
    exigirSenhaValida(senha);
    if (estado.usuarios.some((u) => u.login.toLowerCase() === login.toLowerCase())) falha("Esse usuário já existe.");
    estado.usuarios.push({
      id: estado.proximoId++,
      nome: nome.trim(),
      login,
      perfil: PERFIL.PROJETISTA,
      cor: CORES[estado.usuarios.length % CORES.length],
      ativo: false,
      pendente: true,
      senhaHash: hashSenha(senha),
    });
    avisar(estado, idsBolsistas(estado), null, `Novo cadastro aguardando aprovação: ${nome.trim()}`);
    gravarEstado(estado);
  },
};

const cartoes = {
  async carregar() {
    const estado = ler();
    gerarAvisosDePrazo(estado);
    gravarEstado(estado);
    const quadros = estado.quadros.filter((q) => ehBolsista(ator) || q.participantes.includes(ator.id));
    const idsQuadros = quadros.map((q) => q.id);
    return {
      usuarios: estado.usuarios.filter((u) => ehBolsista(ator) || (u.ativo && !u.pendente)).map(semSenha),
      quadros,
      cartoes: estado.cartoes.filter((c) => idsQuadros.includes(c.quadroId)),
      notificacoes: estado.notificacoes.filter((n) => n.usuarioId === ator.id),
      biblioteca: estado.biblioteca,
      disciplinas: estado.disciplinas,
    };
  },

  criarCartao: (dados) =>
    mutar((estado) => {
      exigirBolsista(ator);
      if (!dados.titulo?.trim()) falha("Informe o título da tarefa.");
      if (!dados.responsaveis?.length) falha("Marque ao menos um responsável.");
      const cartao = {
        id: estado.proximoId++,
        quadroId: dados.quadroId ?? 1,
        titulo: dados.titulo.trim(),
        descricao: dados.descricao ?? "",
        coluna: COLUNA.A_FAZER,
        prazo: dados.prazo || null,
        prioridade: PRIORIDADES.includes(dados.prioridade) ? dados.prioridade : "media",
        responsaveis: dados.responsaveis,
        exigencias: (dados.exigencias ?? []).filter((e) => TIPOS_ENTREGA.includes(e.tipo)),
        checklist: (dados.checklist ?? [])
          .filter((t) => t?.trim())
          .map((t, i) => ({ id: i + 1, texto: t.trim(), feito: false })),
        entrega: null,
        solicitacoes: [],
        comentarios: [],
        dossie: null,
        historico: [],
      };
      registrar(cartao, "criou o cartão");
      estado.cartoes.push(cartao);
      avisar(estado, cartao.responsaveis, cartao.id, `Você foi marcado(a) na tarefa “${cartao.titulo}”`);
    }),

  moverCartao: (id, coluna) =>
    mutar((estado) => {
      const cartao = cartaoDe(estado, id);
      const destinoConclui = coluna === COLUNA.CONCLUIDO;
      validarMovimento(ator, cartao, destinoConclui);
      if (destinoConclui) concluir(estado, cartao);
      cartao.coluna = coluna;
      registrar(cartao, `moveu para “${NOMES_COLUNAS[coluna]}”`);
      avisar(estado, cartao.responsaveis, cartao.id, `Cartão “${cartao.titulo}” movido para ${NOMES_COLUNAS[coluna]}`);
    }),

  finalizarCartao: (id) =>
    mutar((estado) => {
      exigirBolsista(ator);
      const cartao = cartaoDe(estado, id);
      if (estaFinalizado(cartao)) falha("A tarefa já está finalizada.");
      concluir(estado, cartao);
      cartao.coluna = COLUNA.CONCLUIDO;
      registrar(cartao, "finalizou a tarefa");
      avisar(estado, cartao.responsaveis, cartao.id, `Tarefa “${cartao.titulo}” finalizada`);
    }),

  excluirCartao: (id) =>
    mutar((estado) => {
      exigirBolsista(ator);
      estado.cartoes = estado.cartoes.filter((c) => c.id !== id);
    }),

  alternarItem: (id, itemId) =>
    mutar((estado) => {
      const cartao = cartaoDe(estado, id);
      exigirAtuar(ator, cartao, "Somente o bolsista e os responsáveis marcam itens.");
      if (estaFinalizado(cartao)) falha("A tarefa já foi finalizada.");
      const item = cartao.checklist.find((i) => i.id === itemId) ?? falha("Item não encontrado.");
      item.feito = !item.feito;
      registrar(cartao, `${item.feito ? "marcou" : "desmarcou"} o item “${item.texto}”`);
    }),

  comentar: (id, texto) =>
    mutar((estado) => {
      const cartao = cartaoDe(estado, id);
      exigirAtuar(ator, cartao, "Somente o bolsista e os responsáveis comentam neste cartão.");
      cartao.comentarios.push({ usuarioId: ator.id, texto, em: agora() });
      registrar(cartao, "comentou");
      avisar(
        estado,
        [...cartao.responsaveis, ...idsBolsistas(estado)],
        cartao.id,
        `${ator.nome} comentou em “${cartao.titulo}”`,
      );
    }),

  marcarLida: (id) =>
    mutar((estado) => {
      const notificacao = estado.notificacoes.find((n) => n.id === id && n.usuarioId === ator.id);
      if (notificacao) notificacao.lida = true;
    }),
};

const entregas = {
  enviarEntrega: (id, { link = "", texto = "", arquivo = null }) =>
    mutar((estado) => {
      const cartao = cartaoDe(estado, id);
      if (!ehProjetista(ator) || !ehResponsavel(ator, cartao)) falha("Somente os responsáveis enviam a entrega.");
      if (estaFinalizado(cartao)) falha("A tarefa já foi finalizada.");
      if (link && !/^https:\/\//.test(link)) falha("O link deve começar com https://");
      const arquivoNome = arquivo?.name ?? cartao.entrega?.arquivoNome ?? "";
      validarEnvioEntrega(cartao, { link, texto, temArquivo: Boolean(arquivoNome) });
      cartao.entrega = {
        status: STATUS_ENTREGA.ENVIADA,
        usuarioId: ator.id,
        link,
        texto,
        arquivoNome,
        enviadaEm: agora(),
      };
      if (cartao.coluna < COLUNA.EM_REVISAO) cartao.coluna = COLUNA.EM_REVISAO;
      registrar(cartao, "enviou a entrega");
      avisar(estado, idsBolsistas(estado), cartao.id, `${ator.nome} enviou a entrega de “${cartao.titulo}”`);
    }),

  revisarEntrega: (id, { aprovar, comentario = "" }) =>
    mutar((estado) => {
      exigirBolsista(ator);
      const cartao = cartaoDe(estado, id);
      validarRevisao(cartao);
      cartao.entrega.status = aprovar ? STATUS_ENTREGA.APROVADA : STATUS_ENTREGA.DEVOLVIDA;
      cartao.entrega.comentarioRevisao = comentario || (aprovar ? "" : "Ajustes necessários.");
      if (!aprovar) cartao.coluna = COLUNA.EM_ANDAMENTO;
      registrar(cartao, aprovar ? "aprovou a entrega" : "devolveu a entrega");
      const aviso = aprovar
        ? `Sua entrega em “${cartao.titulo}” foi aprovada`
        : `Entrega devolvida em “${cartao.titulo}”: ${cartao.entrega.comentarioRevisao}`;
      avisar(estado, cartao.entrega.usuarioId, cartao.id, aviso);
    }),

  abrirSolicitacao: (id, { tipo, descricao }) =>
    mutar((estado) => {
      const cartao = cartaoDe(estado, id);
      if (!ehProjetista(ator) || !ehResponsavel(ator, cartao)) falha("Somente os responsáveis abrem solicitações.");
      if (estaFinalizado(cartao)) falha("A tarefa já foi finalizada.");
      if (!TIPOS_SOLICITACAO.includes(tipo)) falha("Tipo de solicitação inválido.");
      if (!descricao?.trim()) falha("Descreva o pedido.");
      cartao.solicitacoes.push({
        id: estado.proximoId++,
        tipo,
        descricao: descricao.trim(),
        solicitanteId: ator.id,
        status: "pendente",
      });
      registrar(cartao, "abriu uma solicitação");
      avisar(estado, idsBolsistas(estado), cartao.id, `${ator.nome} abriu uma solicitação em “${cartao.titulo}”`);
    }),

  responderSolicitacao: (id, solicitacaoId, { atender, resposta = "", novoPrazo = "" }) =>
    mutar((estado) => {
      exigirBolsista(ator);
      const cartao = cartaoDe(estado, id);
      const pedido = cartao.solicitacoes.find((s) => s.id === solicitacaoId) ?? falha("Solicitação não encontrada.");
      if (pedido.status !== "pendente") falha("Esta solicitação já foi respondida.");
      pedido.status = atender ? "atendida" : "recusada";
      pedido.resposta = resposta;
      if (atender && pedido.tipo === TIPO_PRORROGACAO && novoPrazo) {
        // RN06
        registrar(cartao, `alterou o prazo de ${formatarPrazo(cartao.prazo)} para ${formatarPrazo(novoPrazo)}`);
        cartao.prazo = novoPrazo;
        pedido.novoPrazo = novoPrazo;
      }
      registrar(cartao, `respondeu a solicitação (${pedido.status})`);
      avisar(estado, pedido.solicitanteId, cartao.id, `Sua solicitação em “${cartao.titulo}” foi ${pedido.status}`);
    }),
};

const administracao = {
  criarQuadro: (dados) =>
    mutar((estado) => {
      exigirBolsista(ator);
      if (!dados.nome?.trim()) falha("Informe o nome do quadro.");
      estado.quadros.push({
        id: estado.proximoId++,
        nome: dados.nome.trim(),
        descricao: "",
        arquivado: false,
        participantes: dados.participantes ?? [],
      });
    }),
  renomearQuadro: (id, nome) =>
    mutar((estado) => {
      exigirBolsista(ator);
      if (!nome?.trim()) falha("Informe o nome.");
      (estado.quadros.find((q) => q.id === id) ?? falha("Quadro não encontrado.")).nome = nome.trim();
    }),
  arquivarQuadro: (id, arquivado) =>
    mutar((estado) => {
      exigirBolsista(ator);
      (estado.quadros.find((q) => q.id === id) ?? falha("Quadro não encontrado.")).arquivado = arquivado;
    }),

  criarUsuario: (dados) =>
    mutar((estado) => {
      exigirBolsista(ator);
      if (!dados.nome?.trim() || !dados.login?.trim()) falha("Informe nome e usuário.");
      if (estado.usuarios.some((u) => u.login === dados.login.trim())) falha("Esse usuário já existe.");
      exigirSenhaValida(dados.senha);
      const usuario = {
        id: estado.proximoId++,
        nome: dados.nome.trim(),
        login: dados.login.trim(),
        perfil: dados.perfil,
        cor: dados.cor || "#9aa58a",
        ativo: true,
        pendente: false,
        senhaHash: hashSenha(dados.senha),
      };
      estado.usuarios.push(usuario);
      estado.quadros.forEach((q) => q.participantes.push(usuario.id));
    }),
  alternarAtivo: (id) =>
    mutar((estado) => {
      exigirBolsista(ator);
      if (id === ator.id) falha("Você não pode desativar a si mesmo.");
      const usuario = usuarioDe(estado, id);
      usuario.ativo = !usuario.ativo;
    }),
  aprovarCadastro: (id) =>
    mutar((estado) => {
      exigirBolsista(ator);
      const usuario = estado.usuarios.find((u) => u.id === id && u.pendente) ?? falha("Cadastro não encontrado.");
      usuario.pendente = false;
      usuario.ativo = true;
      estado.quadros.forEach((q) => q.participantes.push(usuario.id));
    }),
  recusarCadastro: (id) =>
    mutar((estado) => {
      exigirBolsista(ator);
      estado.usuarios = estado.usuarios.filter((u) => !(u.id === id && u.pendente));
    }),
  redefinirSenha: (id, senha) =>
    mutar((estado) => {
      exigirBolsista(ator);
      exigirSenhaValida(senha);
      usuarioDe(estado, id).senhaHash = hashSenha(senha);
    }),

  exportar: async () => {
    exigirBolsista(ator);
    return JSON.stringify(ler(), null, 2);
  },
  async importar(texto) {
    exigirBolsista(ator);
    let copia;
    try {
      copia = JSON.parse(texto);
    } catch {
      falha("Arquivo de backup inválido.");
    }
    if (!copia?.cartoes || !copia?.usuarios || !copia?.quadros) falha("Arquivo de backup inválido.");
    gravarEstado(copia);
  },
  reiniciar: async () => limparEstado(),
};

const estudo = {
  salvarItem: (dados) =>
    mutar((estado) => {
      exigirNaoLeitor(ator);
      if (!dados.titulo?.trim()) falha("Informe o título do item.");
      if (dados.link && !/^https:\/\//.test(dados.link)) falha("O link deve começar com https://");
      const campos = {
        tipo: dados.tipo,
        titulo: dados.titulo.trim(),
        orgao: dados.orgao ?? "",
        numero: dados.numero ?? "",
        dataDecisao: dados.dataDecisao ?? "",
        ementa: dados.ementa ?? "",
        link: dados.link ?? "",
        disciplina: dados.disciplina,
        assunto: dados.assunto ?? "",
      };
      if (!dados.id)
        return estado.biblioteca.unshift({
          id: estado.proximoId++,
          ...campos,
          criadoPor: ator.id,
          favoritos: [],
          notas: [],
        });
      const item = itemDe(estado, dados.id);
      if (!ehBolsista(ator) && item.criadoPor !== ator.id)
        falha("Somente quem criou o item ou o bolsista pode editar.");
      Object.assign(item, campos);
    }),
  alternarFavorito: (id) =>
    mutar((estado) => {
      const item = itemDe(estado, id);
      item.favoritos = item.favoritos.includes(ator.id)
        ? item.favoritos.filter((u) => u !== ator.id)
        : [...item.favoritos, ator.id];
    }),
  adicionarNota: (id, texto) =>
    mutar((estado) => {
      exigirNaoLeitor(ator);
      if (texto?.trim()) itemDe(estado, id).notas.push({ usuarioId: ator.id, texto: texto.trim(), em: agora() });
    }),

  salvarDossie: (id, dados) =>
    mutar((estado) => {
      const cartao = cartaoDe(estado, id);
      exigirAtuar(ator, cartao, "Somente o bolsista e os responsáveis editam o dossiê.");
      const atual = cartao.dossie ?? { itens: [] };
      cartao.dossie = {
        ...atual,
        resumo: dados.resumo ?? "",
        doutrina: dados.doutrina ?? "",
        anotacoes: dados.anotacoes ?? "",
      };
      registrar(cartao, "atualizou o dossiê");
    }),
  vincularItem: (id, itemId, secao) =>
    mutar((estado) => {
      const cartao = cartaoDe(estado, id);
      exigirAtuar(ator, cartao, "Somente o bolsista e os responsáveis editam o dossiê.");
      if (!SECOES_DOSSIE.includes(secao)) falha("Seção inválida.");
      cartao.dossie ??= { resumo: "", doutrina: "", anotacoes: "", itens: [] };
      if (!cartao.dossie.itens.some((i) => i.itemId === itemId && i.secao === secao))
        cartao.dossie.itens.push({ itemId, secao });
      registrar(cartao, "vinculou um item ao dossiê");
    }),
  desvincularItem: (id, itemId, secao) =>
    mutar((estado) => {
      const cartao = cartaoDe(estado, id);
      exigirAtuar(ator, cartao, "Somente o bolsista e os responsáveis editam o dossiê.");
      if (cartao.dossie)
        cartao.dossie.itens = cartao.dossie.itens.filter((i) => !(i.itemId === itemId && i.secao === secao));
    }),
};

export const mockApi = { modo: "mock", ...autenticacao, ...cartoes, ...entregas, ...administracao, ...estudo };
