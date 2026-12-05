const um = (linhas) => linhas[0] ?? null;
const BASE = `SELECT c.id, c.quadro_id AS quadroId, c.titulo, c.descricao, c.prazo, c.prioridade, c.concluido_em AS concluidoEm,
  col.posicao AS coluna, col.e_conclusao AS eConclusao FROM cartoes c JOIN colunas col ON col.id = c.coluna_id`;
const vazio = (ids) => ids.length === 0;

export const cartoesRepo = (db) => ({
  // ----- cartão
  porQuadros: (ids) => (vazio(ids) ? [] : db.query(`${BASE} WHERE c.quadro_id IN (?) ORDER BY c.id`, [ids])),
  porId: async (id) => um(await db.query(`${BASE} WHERE c.id = ?`, [id])),
  async criar({ quadroId, colunaId, titulo, descricao, prazo, prioridade, criadoPor }) {
    const r = await db.query(
      "INSERT INTO cartoes (quadro_id, coluna_id, titulo, descricao, prazo, prioridade, criado_por) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [quadroId, colunaId, titulo, descricao, prazo, prioridade, criadoPor],
    );
    return r.insertId;
  },
  mover: (id, colunaId, concluidoEm) =>
    db.query("UPDATE cartoes SET coluna_id = ?, concluido_em = ? WHERE id = ?", [colunaId, concluidoEm, id]),
  atualizarPrazo: (id, prazo) => db.query("UPDATE cartoes SET prazo = ? WHERE id = ?", [prazo, id]),
  excluir: (id) => db.query("DELETE FROM cartoes WHERE id = ?", [id]),
  // ----- responsáveis, exigências, checklist
  responsaveisDe: (ids) =>
    vazio(ids) ? [] : db.query("SELECT cartao_id, usuario_id FROM cartao_responsaveis WHERE cartao_id IN (?)", [ids]),
  adicionarResponsaveis: (cartaoId, usuarios) =>
    db.query("INSERT INTO cartao_responsaveis (cartao_id, usuario_id) VALUES ?", [usuarios.map((u) => [cartaoId, u])]),
  exigenciasDe: (ids) =>
    vazio(ids)
      ? []
      : db.query("SELECT cartao_id, tipo, obrigatoria FROM exigencias_entrega WHERE cartao_id IN (?)", [ids]),
  adicionarExigencias: (cartaoId, lista) =>
    lista.length &&
    db.query("INSERT INTO exigencias_entrega (cartao_id, tipo, obrigatoria) VALUES ?", [
      lista.map((e) => [cartaoId, e.tipo, e.obrigatoria ? 1 : 0]),
    ]),
  checklistDe: (ids) =>
    vazio(ids)
      ? []
      : db.query(
          "SELECT id, cartao_id, texto, feito FROM checklist_itens WHERE cartao_id IN (?) ORDER BY posicao, id",
          [ids],
        ),
  adicionarChecklist: (cartaoId, textos) =>
    textos.length &&
    db.query("INSERT INTO checklist_itens (cartao_id, texto, posicao) VALUES ?", [
      textos.map((t, i) => [cartaoId, t, i]),
    ]),
  itemChecklist: async (cartaoId, itemId) =>
    um(await db.query("SELECT id, feito FROM checklist_itens WHERE id = ? AND cartao_id = ?", [itemId, cartaoId])),
  definirItem: (itemId, feito) =>
    db.query("UPDATE checklist_itens SET feito = ? WHERE id = ?", [feito ? 1 : 0, itemId]),
  // ----- entregas e anexos
  ultimasEntregas: (ids) =>
    vazio(ids)
      ? []
      : db.query(
          `SELECT e.* FROM entregas e JOIN (SELECT MAX(id) AS mid FROM entregas WHERE cartao_id IN (?) GROUP BY cartao_id) m ON m.mid = e.id`,
          [ids],
        ),
  async criarEntrega({ cartaoId, usuarioId, link, texto }) {
    return (
      await db.query("INSERT INTO entregas (cartao_id, usuario_id, link, texto) VALUES (?, ?, ?, ?)", [
        cartaoId,
        usuarioId,
        link,
        texto,
      ])
    ).insertId;
  },
  atualizarEntrega: (id, { status, comentario }) =>
    db.query("UPDATE entregas SET status = ?, comentario_revisao = ?, revisada_em = UTC_TIMESTAMP() WHERE id = ?", [
      status,
      comentario,
      id,
    ]),
  async criarAnexo(a) {
    return (
      await db.query(
        "INSERT INTO anexos (cartao_id, entrega_id, nome, tipo, tamanho, caminho, enviado_por) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [a.cartaoId, a.entregaId, a.nome, a.tipo, a.tamanho, a.caminho, a.enviadoPor],
      )
    ).insertId;
  },
  ultimosAnexos: (ids) =>
    vazio(ids)
      ? []
      : db.query(
          `SELECT a.id, a.cartao_id, a.nome FROM anexos a JOIN (SELECT MAX(id) AS mid FROM anexos WHERE entrega_id IS NOT NULL AND cartao_id IN (?) GROUP BY cartao_id) m ON m.mid = a.id`,
          [ids],
        ),
  anexoPorId: async (id) =>
    um(
      await db.query("SELECT a.*, c.quadro_id FROM anexos a JOIN cartoes c ON c.id = a.cartao_id WHERE a.id = ?", [id]),
    ),
  caminhosDosAnexos: async (cartaoId) =>
    (await db.query("SELECT caminho FROM anexos WHERE cartao_id = ?", [cartaoId])).map((l) => l.caminho),
  // ----- solicitações, comentários, histórico
  solicitacoesDe: (ids) =>
    vazio(ids) ? [] : db.query("SELECT * FROM solicitacoes WHERE cartao_id IN (?) ORDER BY id", [ids]),
  solicitacaoPorId: async (id, cartaoId) =>
    um(await db.query("SELECT * FROM solicitacoes WHERE id = ? AND cartao_id = ?", [id, cartaoId])),
  async criarSolicitacao({ cartaoId, solicitanteId, tipo, descricao }) {
    return (
      await db.query("INSERT INTO solicitacoes (cartao_id, solicitante_id, tipo, descricao) VALUES (?, ?, ?, ?)", [
        cartaoId,
        solicitanteId,
        tipo,
        descricao,
      ])
    ).insertId;
  },
  responderSolicitacao: (id, { status, resposta, novoPrazo }) =>
    db.query(
      "UPDATE solicitacoes SET status = ?, resposta = ?, novo_prazo = ?, respondida_em = UTC_TIMESTAMP() WHERE id = ?",
      [status, resposta, novoPrazo, id],
    ),
  comentariosDe: (ids) =>
    vazio(ids)
      ? []
      : db.query("SELECT cartao_id, usuario_id, texto, criado_em FROM comentarios WHERE cartao_id IN (?) ORDER BY id", [
          ids,
        ]),
  criarComentario: (cartaoId, usuarioId, texto) =>
    db.query("INSERT INTO comentarios (cartao_id, usuario_id, texto) VALUES (?, ?, ?)", [cartaoId, usuarioId, texto]),
  historicoDe: (ids) =>
    vazio(ids)
      ? []
      : db.query(
          "SELECT h.cartao_id, h.acao, h.data_hora, u.nome FROM historico h JOIN usuarios u ON u.id = h.usuario_id WHERE h.cartao_id IN (?) ORDER BY h.id DESC",
          [ids],
        ),
  registrarHistorico: (cartaoId, usuarioId, acao) =>
    db.query("INSERT INTO historico (cartao_id, usuario_id, acao) VALUES (?, ?, ?)", [
      cartaoId,
      usuarioId,
      acao.slice(0, 300),
    ]),
});
