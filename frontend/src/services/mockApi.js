// Implementação simulada (localStorage). Reproduz as regras RN01–RN08 que, no
// sistema final, o BACKEND deve aplicar. Mesmos nomes de métodos do httpApi.
import { COL_CONCLUIDO, COLUNAS } from "../constants.js";
const KEY = "jurisboard-mock-v3";
const agora = () => new Date().toISOString();
const dia = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const falha = (m) => { throw new Error(m); };
const CORES = ["#5b9a3a", "#7fb7d9", "#d98fb0", "#e0aa3e", "#b79be0", "#e08a5b"];
// Hash simples SÓ para a demonstração (cyrb53). O backend deve usar bcrypt.
const hash = (str, seed = 0) => { let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed; for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36); };
const semHash = ({ senhaHash, ...u }) => u;
let ator = null;

const cartaoBase = (id, titulo, descricao, coluna, prazo, responsaveis, exigencias, entrega = null, acao = "criou o cartão") => ({
  id, titulo, descricao, coluna, prazo, responsaveis, exigencias, entrega, solicitacoes: [], comentarios: [],
  historico: [{ quem: "Julio", em: agora(), acao }],
});
const semente0 = () => ({
  prox: 100,
  usuarios: [
    { id: 1, nome: "Julio (bolsista)", perfil: "bolsista", cor: "#e0aa3e" },
    { id: 2, nome: "Ana", perfil: "projetista", cor: "#5b9a3a" },
    { id: 3, nome: "Bruno", perfil: "projetista", cor: "#7fb7d9" },
    { id: 4, nome: "Carla", perfil: "projetista", cor: "#d98fb0" },
    { id: 5, nome: "Profa. Coordenadora", perfil: "leitor", cor: "#bbbbbb" },
  ],
  cartoes: [
    cartaoBase(1, "Resumo sobre progressão de regime", "Resumo de 2 páginas com base na Lei de Execução Penal.", 1, dia(4), [2], [{ tipo: "arquivo", obrigatoria: true }, { tipo: "link", obrigatoria: false }]),
    cartaoBase(2, "Modelo de petição de remição de pena", "Revisar o modelo e anexar a versão final.", 0, dia(0), [3, 4], [{ tipo: "arquivo", obrigatoria: true }]),
    cartaoBase(3, "Pesquisar súmulas do STJ sobre execução penal", "Listar as súmulas e escrever uma síntese.", 2, dia(-3), [4], [{ tipo: "texto", obrigatoria: true }, { tipo: "link", obrigatoria: true }],
      { status: "enviada", usuarioId: 4, link: "https://www.stj.jus.br/", texto: "Síntese das súmulas 439, 471 e 520.", arquivoNome: "", enviadaEm: agora() }),
    cartaoBase(4, "Organizar a pasta de modelos do projeto", "Tarefa simples, sem entrega.", 0, null, [2], []),
  ],
  notificacoes: [{ id: 1, usuarioId: 2, cartaoId: 1, mensagem: "Você foi marcado(a) na tarefa “Resumo sobre progressão de regime”", lida: false }],
});
const semente = () => {
  const s = semente0();
  s.usuarios.forEach((u) => { u.login = { 5: "profa" }[u.id] ?? u.nome.split(" ")[0].toLowerCase(); u.ativo = true; u.pendente = false; u.senhaHash = hash("123456"); });
  s.cartoes.forEach((c) => { c.quadroId = 1; c.dossie = null; c.prioridade = "media"; c.checklist = []; });
  s.cartoes[0].prioridade = "alta";
  s.cartoes[0].checklist = ["Ler os arts. 112 a 114 da LEP", "Redigir o resumo (2 páginas)", "Anexar o arquivo final"].map((texto, i) => ({ id: i + 1, texto, feito: i === 0 }));
  s.quadros = [{ id: 1, nome: "2026.2 — Atendimento", arquivado: false, participantes: [1, 2, 3, 4, 5] }];
  s.disciplinas = ["Direito Penal", "Execução Penal", "Processo Penal", "Direito Constitucional"];
  const it = (id, tipo, titulo, orgao, numero, ementa, link, disciplina, assunto) => ({ id, tipo, titulo, orgao, numero, dataDecisao: "", ementa, link, disciplina, assunto, criadoPor: 1, favoritos: [], notas: [] });
  s.biblioteca = [
    it(901, "legislacao", "Lei de Execução Penal — remição (art. 126)", "Lei 7.210/1984", "art. 126", "Trata da remição de parte da pena pelo trabalho ou pelo estudo.", "https://www.planalto.gov.br/ccivil_03/leis/l7210.htm", "Execução Penal", "Remição"),
    it(902, "sumula", "Súmula Vinculante 56", "STF", "SV 56", "Sobre a falta de vaga em estabelecimento adequado e a manutenção em regime mais gravoso.", "", "Execução Penal", "Regime prisional"),
    it(903, "sumula", "Súmula 471", "STJ", "S. 471", "Progressão de regime para crimes hediondos cometidos antes da Lei 11.464/2007.", "", "Execução Penal", "Progressão de regime"),
  ];
  return s;
};
const ler = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.cartoes) return s; } catch {} return semente(); };
const gravar = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
const mutar = async (fn) => { const s = ler(); const r = fn(s); gravar(s); return r; };
const adm = () => ator?.perfil === "bolsista";
const cartao = (s, id) => s.cartoes.find((c) => c.id === id) ?? falha("Cartão não encontrado.");
const hist = (c, acao) => c.historico.unshift({ quem: ator.nome.split(" ")[0], em: agora(), acao });
const avisar = (s, uid, cartaoId, mensagem) => { if (uid !== ator.id) s.notificacoes.unshift({ id: s.prox++, usuarioId: uid, cartaoId, mensagem, lida: false }); };
const avisarAdms = (s, c, m) => s.usuarios.filter((u) => u.perfil === "bolsista").forEach((u) => avisar(s, u.id, c.id, m));
const soBolsista = () => adm() || falha("Somente o bolsista pode fazer isso.");
// Regra de conclusão (RN03 revisada): para finalizar, a entrega obrigatória precisa ter sido ENVIADA.
// Se estiver "enviada", o ato de finalizar do bolsista aprova a entrega automaticamente.
const concluir = (s, c) => {
  const obrig = c.exigencias.filter((e) => e.obrigatoria);
  if (obrig.length) {
    const nomes = obrig.map((e) => ({ arquivo: "arquivo", link: "link", texto: "resposta escrita" })[e.tipo]).join(", ");
    if (!c.entrega) falha(`Não é possível finalizar: o projetista ainda não enviou a entrega obrigatória (${nomes}).`);
    if (c.entrega.status === "devolvida") falha("Não é possível finalizar: a entrega foi devolvida e ainda não foi reenviada.");
    if (c.entrega.status === "enviada") { c.entrega.status = "aprovada"; hist(c, "aprovou a entrega"); avisar(s, c.entrega.usuarioId, c.id, `Sua entrega em “${c.titulo}” foi aprovada`); }
  }
  c.concluidoEm = agora();
};

export const mockApi = {
  modo: "mock",
  async usuariosDemo() { return ler().usuarios.filter((u) => u.ativo && !u.pendente).map((u) => ({ nome: u.nome, login: u.login, perfil: u.perfil })); },
  async entrar({ login, senha }) {
    const u = ler().usuarios.find((x) => x.login.toLowerCase() === (login ?? "").trim().toLowerCase());
    if (!u || u.senhaHash !== hash(senha ?? "")) falha("Usuário ou senha incorretos.");
    if (u.pendente) falha("Seu cadastro ainda aguarda a aprovação do bolsista.");
    if (!u.ativo) falha("Usuário desativado.");
    ator = u; return semHash(u);
  },
  async cadastrar({ nome, login, senha }) { // autocadastro: sempre projetista e pendente de aprovação
    const s = ler(); login = (login ?? "").trim();
    if (!nome?.trim()) falha("Informe seu nome.");
    if (!/^[a-zA-Z0-9._-]{3,}$/.test(login)) falha("Usuário: mínimo de 3 caracteres, só letras, números, ponto, hífen ou sublinhado.");
    if ((senha ?? "").length < 6) falha("A senha precisa ter ao menos 6 caracteres.");
    if (s.usuarios.some((u) => u.login.toLowerCase() === login.toLowerCase())) falha("Esse usuário já existe.");
    s.usuarios.push({ id: s.prox++, nome: nome.trim(), login, perfil: "projetista", cor: CORES[s.usuarios.length % CORES.length], ativo: false, pendente: true, senhaHash: hash(senha) });
    s.usuarios.filter((u) => u.perfil === "bolsista").forEach((b) => s.notificacoes.unshift({ id: s.prox++, usuarioId: b.id, cartaoId: null, mensagem: `Novo cadastro aguardando aprovação: ${nome.trim()}`, lida: false }));
    gravar(s);
  },
  async sair() { ator = null; },
  async carregar() {
    const s = ler(), h = new Date().toISOString().slice(0, 10), bolsistas = s.usuarios.filter((u) => u.perfil === "bolsista").map((u) => u.id);
    s.cartoes.forEach((c) => { // RN08: aviso de prazo hoje ou vencido
      if (c.coluna === 3 || !c.prazo || c.prazo > h) return;
      const chave = `prazo-${c.id}-${c.prazo}`;
      [...new Set([...c.responsaveis, ...bolsistas])].forEach((uid) => {
        if (!s.notificacoes.some((n) => n.chave === chave && n.usuarioId === uid)) s.notificacoes.unshift({ id: s.prox++, usuarioId: uid, cartaoId: c.id, mensagem: `Prazo ${c.prazo < h ? "vencido" : "é hoje"}: “${c.titulo}”`, lida: false, chave });
      });
    });
    gravar(s);
    const quadros = s.quadros.filter((q) => adm() || q.participantes.includes(ator.id));
    const ids = quadros.map((q) => q.id);
    return { usuarios: s.usuarios.map(semHash), quadros, cartoes: s.cartoes.filter((c) => ids.includes(c.quadroId)), notificacoes: s.notificacoes.filter((n) => n.usuarioId === ator.id), biblioteca: s.biblioteca, disciplinas: s.disciplinas };
  },
  criarCartao: (d) => mutar((s) => {
    soBolsista(); if (!d.titulo?.trim()) falha("Informe o título da tarefa."); if (!d.responsaveis?.length) falha("Marque ao menos um responsável.");
    const c = { id: s.prox++, titulo: d.titulo.trim(), descricao: d.descricao ?? "", quadroId: d.quadroId ?? 1, dossie: null, prioridade: d.prioridade ?? "media", checklist: (d.checklist ?? []).filter((t) => t?.trim()).map((t, i) => ({ id: i + 1, texto: t.trim(), feito: false })), coluna: 0, prazo: d.prazo || null, responsaveis: d.responsaveis, exigencias: d.exigencias ?? [], entrega: null, solicitacoes: [], comentarios: [], historico: [] };
    hist(c, "criou o cartão"); s.cartoes.push(c); c.responsaveis.forEach((u) => avisar(s, u, c.id, `Você foi marcado(a) na tarefa “${c.titulo}”`));
  }),
  moverCartao: (id, coluna) => mutar((s) => {
    const c = cartao(s, id);
    if (ator.perfil === "leitor") falha("O leitor apenas consulta.");
    if (!adm() && !c.responsaveis.includes(ator.id)) falha("Você só pode mover cartões atribuídos a você.");
    if (coluna === COL_CONCLUIDO) { soBolsista(); concluir(s, c); }
    c.coluna = coluna; hist(c, `moveu para “${COLUNAS[coluna]}”`);
    c.responsaveis.forEach((u) => avisar(s, u, c.id, `Cartão “${c.titulo}” movido para ${COLUNAS[coluna]}`));
  }),
  excluirCartao: (id) => mutar((s) => { soBolsista(); s.cartoes = s.cartoes.filter((c) => c.id !== id); }),
  enviarEntrega: (id, { link = "", texto = "", arquivo = null }) => mutar((s) => {
    const c = cartao(s, id);
    if (!c.responsaveis.includes(ator.id)) falha("Somente os responsáveis enviam a entrega.");
    if (link && !/^https:\/\//.test(link)) falha("O link deve começar com https://");
    const arq = arquivo?.name ?? c.entrega?.arquivoNome ?? "";
    const falta = c.exigencias.filter((e) => e.obrigatoria && ((e.tipo === "arquivo" && !arq) || (e.tipo === "link" && !link) || (e.tipo === "texto" && !texto)));
    if (falta.length) falha("Falta enviar: " + falta.map((e) => e.tipo).join(", ") + ".");
    c.entrega = { status: "enviada", usuarioId: ator.id, link, texto, arquivoNome: arq, enviadaEm: agora() };
    if (c.coluna < 2) c.coluna = 2;
    hist(c, "enviou a entrega"); avisarAdms(s, c, `${ator.nome} enviou a entrega de “${c.titulo}”`);
  }),
  revisarEntrega: (id, { aprovar, comentario = "" }) => mutar((s) => {
    soBolsista(); const c = cartao(s, id); if (c.entrega?.status !== "enviada") falha("Não há entrega para revisar.");
    c.entrega.status = aprovar ? "aprovada" : "devolvida"; c.entrega.comentarioRevisao = comentario || (aprovar ? "" : "Ajustes necessários.");
    if (!aprovar) c.coluna = 1;
    hist(c, aprovar ? "aprovou a entrega" : "devolveu a entrega");
    avisar(s, c.entrega.usuarioId, c.id, aprovar ? `Sua entrega em “${c.titulo}” foi aprovada` : `Entrega devolvida em “${c.titulo}”: ${c.entrega.comentarioRevisao}`);
  }),
  abrirSolicitacao: (id, { tipo, descricao }) => mutar((s) => {
    const c = cartao(s, id); if (!c.responsaveis.includes(ator.id)) falha("Somente os responsáveis abrem solicitações."); if (!descricao?.trim()) falha("Descreva o pedido.");
    c.solicitacoes.push({ id: s.prox++, tipo, descricao: descricao.trim(), solicitanteId: ator.id, status: "pendente" });
    hist(c, "abriu uma solicitação"); avisarAdms(s, c, `${ator.nome} abriu uma solicitação em “${c.titulo}”`);
  }),
  responderSolicitacao: (id, sid, { atender, resposta = "", novoPrazo = "" }) => mutar((s) => {
    soBolsista(); const c = cartao(s, id); const q = c.solicitacoes.find((x) => x.id === sid) ?? falha("Solicitação não encontrada.");
    q.status = atender ? "atendida" : "recusada"; q.resposta = resposta;
    if (atender && q.tipo === "Prorrogação de prazo" && novoPrazo) { hist(c, `alterou o prazo de ${c.prazo ?? "sem prazo"} para ${novoPrazo}`); c.prazo = novoPrazo; q.novoPrazo = novoPrazo; }
    hist(c, `respondeu a solicitação (${q.status})`); avisar(s, q.solicitanteId, c.id, `Sua solicitação em “${c.titulo}” foi ${q.status}`);
  }),
  comentar: (id, texto) => mutar((s) => {
    const c = cartao(s, id); if (!adm() && !c.responsaveis.includes(ator.id)) falha("Somente o bolsista e os responsáveis comentam neste cartão.");
    c.comentarios.push({ usuarioId: ator.id, texto, em: agora() }); hist(c, "comentou");
    c.responsaveis.forEach((u) => avisar(s, u, c.id, `${ator.nome} comentou em “${c.titulo}”`));
  }),
  marcarLida: (id) => mutar((s) => { const n = s.notificacoes.find((x) => x.id === id); if (n) n.lida = true; }),
  criarQuadro: (d) => mutar((s) => { soBolsista(); if (!d.nome?.trim()) falha("Informe o nome do quadro."); s.quadros.push({ id: s.prox++, nome: d.nome.trim(), arquivado: false, participantes: d.participantes ?? [] }); }),
  renomearQuadro: (id, nome) => mutar((s) => { soBolsista(); if (!nome?.trim()) falha("Informe o nome."); (s.quadros.find((q) => q.id === id) ?? falha("Quadro não encontrado.")).nome = nome.trim(); }),
  arquivarQuadro: (id, arquivado) => mutar((s) => { soBolsista(); (s.quadros.find((q) => q.id === id) ?? falha("Quadro não encontrado.")).arquivado = arquivado; }),
  criarUsuario: (d) => mutar((s) => {
    soBolsista(); if (!d.nome?.trim() || !d.login?.trim()) falha("Informe nome e usuário."); if (s.usuarios.some((u) => u.login === d.login.trim())) falha("Esse usuário já existe."); if ((d.senha ?? "").length < 6) falha("A senha inicial precisa ter ao menos 6 caracteres.");
    const u = { id: s.prox++, nome: d.nome.trim(), login: d.login.trim(), perfil: d.perfil, cor: d.cor || "#9aa58a", ativo: true, pendente: false, senhaHash: hash(d.senha) };
    s.usuarios.push(u); s.quadros.forEach((q) => q.participantes.push(u.id));
  }),
  alternarAtivo: (id) => mutar((s) => { soBolsista(); if (id === ator.id) falha("Você não pode desativar a si mesmo."); const u = s.usuarios.find((x) => x.id === id) ?? falha("Usuário não encontrado."); u.ativo = !u.ativo; }),
  salvarItem: (d) => mutar((s) => {
    if (ator.perfil === "leitor") falha("O leitor apenas consulta."); if (!d.titulo?.trim()) falha("Informe o título do item.");
    if (d.link && !/^https:\/\//.test(d.link)) falha("O link deve começar com https://");
    const campos = { tipo: d.tipo, titulo: d.titulo.trim(), orgao: d.orgao ?? "", numero: d.numero ?? "", dataDecisao: d.dataDecisao ?? "", ementa: d.ementa ?? "", link: d.link ?? "", disciplina: d.disciplina, assunto: d.assunto ?? "" };
    if (d.id) { const it = s.biblioteca.find((x) => x.id === d.id) ?? falha("Item não encontrado."); if (!adm() && it.criadoPor !== ator.id) falha("Somente quem criou o item ou o bolsista pode editar."); Object.assign(it, campos); }
    else s.biblioteca.unshift({ id: s.prox++, ...campos, criadoPor: ator.id, favoritos: [], notas: [] });
  }),
  alternarFavorito: (id) => mutar((s) => { const it = s.biblioteca.find((x) => x.id === id) ?? falha("Item não encontrado."); it.favoritos = it.favoritos.includes(ator.id) ? it.favoritos.filter((x) => x !== ator.id) : [...it.favoritos, ator.id]; }),
  adicionarNota: (id, texto) => mutar((s) => { if (ator.perfil === "leitor") falha("O leitor apenas consulta."); if (!texto?.trim()) return; (s.biblioteca.find((x) => x.id === id) ?? falha("Item não encontrado.")).notas.push({ usuarioId: ator.id, texto: texto.trim(), em: agora() }); }),
  salvarDossie: (cid, d) => mutar((s) => {
    const c = cartao(s, cid); if (!adm() && !c.responsaveis.includes(ator.id)) falha("Somente o bolsista e os responsáveis editam o dossiê.");
    c.dossie = { itens: [], ...(c.dossie ?? {}), resumo: d.resumo ?? "", doutrina: d.doutrina ?? "", anotacoes: d.anotacoes ?? "" }; hist(c, "atualizou o dossiê");
  }),
  vincularItem: (cid, itemId, secao) => mutar((s) => {
    const c = cartao(s, cid); if (!adm() && !c.responsaveis.includes(ator.id)) falha("Somente o bolsista e os responsáveis editam o dossiê.");
    c.dossie = c.dossie ?? { resumo: "", doutrina: "", anotacoes: "", itens: [] };
    if (!c.dossie.itens.some((x) => x.itemId === itemId && x.secao === secao)) c.dossie.itens.push({ itemId, secao }); hist(c, "vinculou um item ao dossiê");
  }),
  desvincularItem: (cid, itemId, secao) => mutar((s) => {
    const c = cartao(s, cid); if (!adm() && !c.responsaveis.includes(ator.id)) falha("Somente o bolsista e os responsáveis editam o dossiê.");
    if (c.dossie) c.dossie.itens = c.dossie.itens.filter((x) => !(x.itemId === itemId && x.secao === secao));
  }),
  exportar: async () => { soBolsista(); return JSON.stringify(ler(), null, 2); },
  async importar(texto) {
    soBolsista(); let n; try { n = JSON.parse(texto); } catch { falha("Arquivo de backup inválido."); }
    if (!n?.cartoes || !n?.usuarios || !n?.quadros) falha("Arquivo de backup inválido."); gravar(n);
  },
  finalizarCartao: (id) => mutar((s) => {
    soBolsista(); const c = cartao(s, id); if (c.coluna === COL_CONCLUIDO) falha("A tarefa já está finalizada.");
    concluir(s, c); c.coluna = COL_CONCLUIDO; hist(c, "finalizou a tarefa");
    c.responsaveis.forEach((u) => avisar(s, u, c.id, `Tarefa “${c.titulo}” finalizada`));
  }),
  alternarItem: (id, itemId) => mutar((s) => {
    const c = cartao(s, id); if (!adm() && !c.responsaveis.includes(ator.id)) falha("Somente o bolsista e os responsáveis marcam itens.");
    if (c.coluna === COL_CONCLUIDO) falha("A tarefa já foi finalizada.");
    const it = c.checklist.find((x) => x.id === itemId) ?? falha("Item não encontrado."); it.feito = !it.feito;
    hist(c, `${it.feito ? "marcou" : "desmarcou"} o item “${it.texto}”`);
  }),
  aprovarCadastro: (id) => mutar((s) => { soBolsista(); const u = s.usuarios.find((x) => x.id === id && x.pendente) ?? falha("Cadastro não encontrado."); u.pendente = false; u.ativo = true; s.quadros.forEach((q) => q.participantes.push(u.id)); }),
  recusarCadastro: (id) => mutar((s) => { soBolsista(); s.usuarios = s.usuarios.filter((x) => !(x.id === id && x.pendente)); }),
  redefinirSenha: (id, senha) => mutar((s) => { soBolsista(); if ((senha ?? "").length < 6) falha("A senha precisa ter ao menos 6 caracteres."); (s.usuarios.find((x) => x.id === id) ?? falha("Usuário não encontrado.")).senhaHash = hash(senha); }),
  reiniciar: async () => gravar(semente()),
};
