// Implementação simulada (localStorage). Reproduz as regras RN01–RN08 que, no
// sistema final, o BACKEND deve aplicar. Mesmos nomes de métodos do httpApi.
import { COL_CONCLUIDO, COLUNAS } from "../constants.js";
const KEY = "jurisboard-mock-v1";
const agora = () => new Date().toISOString();
const dia = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const falha = (m) => { throw new Error(m); };
let ator = null;

const cartaoBase = (id, titulo, descricao, coluna, prazo, responsaveis, exigencias, entrega = null, acao = "criou o cartão") => ({
  id, titulo, descricao, coluna, prazo, responsaveis, exigencias, entrega, solicitacoes: [], comentarios: [],
  historico: [{ quem: "Julio", em: agora(), acao }],
});
const semente = () => ({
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
const ler = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.cartoes) return s; } catch {} return semente(); };
const gravar = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
const mutar = async (fn) => { const s = ler(); const r = fn(s); gravar(s); return r; };
const adm = () => ator?.perfil === "bolsista";
const cartao = (s, id) => s.cartoes.find((c) => c.id === id) ?? falha("Cartão não encontrado.");
const hist = (c, acao) => c.historico.unshift({ quem: ator.nome.split(" ")[0], em: agora(), acao });
const avisar = (s, uid, cartaoId, mensagem) => { if (uid !== ator.id) s.notificacoes.unshift({ id: s.prox++, usuarioId: uid, cartaoId, mensagem, lida: false }); };
const avisarAdms = (s, c, m) => s.usuarios.filter((u) => u.perfil === "bolsista").forEach((u) => avisar(s, u.id, c.id, m));
const soBolsista = () => adm() || falha("Somente o bolsista pode fazer isso.");
const entregaPendente = (c) => c.exigencias.some((e) => e.obrigatoria) && c.entrega?.status !== "aprovada";

export const mockApi = {
  modo: "mock",
  async usuariosDemo() { return ler().usuarios; },
  async entrar({ userId }) { ator = ler().usuarios.find((u) => u.id === userId) ?? falha("Usuário inválido."); return ator; },
  async sair() { ator = null; },
  async carregar() { const s = ler(); return { usuarios: s.usuarios, cartoes: s.cartoes, notificacoes: s.notificacoes.filter((n) => n.usuarioId === ator.id) }; },
  criarCartao: (d) => mutar((s) => {
    soBolsista(); if (!d.titulo?.trim()) falha("Informe o título da tarefa."); if (!d.responsaveis?.length) falha("Marque ao menos um responsável.");
    const c = { id: s.prox++, titulo: d.titulo.trim(), descricao: d.descricao ?? "", coluna: 0, prazo: d.prazo || null, responsaveis: d.responsaveis, exigencias: d.exigencias ?? [], entrega: null, solicitacoes: [], comentarios: [], historico: [] };
    hist(c, "criou o cartão"); s.cartoes.push(c); c.responsaveis.forEach((u) => avisar(s, u, c.id, `Você foi marcado(a) na tarefa “${c.titulo}”`));
  }),
  moverCartao: (id, coluna) => mutar((s) => {
    const c = cartao(s, id);
    if (ator.perfil === "leitor") falha("O leitor apenas consulta.");
    if (!adm() && !c.responsaveis.includes(ator.id)) falha("Você só pode mover cartões atribuídos a você.");
    if (coluna === COL_CONCLUIDO) {
      soBolsista();
      if (entregaPendente(c)) falha("Não é possível concluir: falta a entrega obrigatória ou ela ainda não foi aprovada.");
    }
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
    if (ator.perfil === "leitor") falha("O leitor apenas consulta."); const c = cartao(s, id);
    c.comentarios.push({ usuarioId: ator.id, texto, em: agora() }); hist(c, "comentou");
    c.responsaveis.forEach((u) => avisar(s, u, c.id, `${ator.nome} comentou em “${c.titulo}”`));
  }),
  marcarLida: (id) => mutar((s) => { const n = s.notificacoes.find((x) => x.id === id); if (n) n.lida = true; }),
  reiniciar: async () => gravar(semente()),
};
