const um = (linhas) => linhas[0] ?? null;
const CAMPOS = `b.id, b.tipo, b.titulo, b.orgao, b.numero, b.data_decisao AS dataDecisao, b.ementa, b.link, d.nome AS disciplina, b.assunto, b.criado_por AS criadoPor`;

export const bibliotecaRepo = (db) => ({
  async disciplinas() {
    return (await db.query("SELECT nome FROM disciplinas ORDER BY nome")).map((l) => l.nome);
  },
  async garantirDisciplina(nome) {
    await db.query("INSERT IGNORE INTO disciplinas (nome) VALUES (?)", [nome]);
    return (await db.query("SELECT id FROM disciplinas WHERE nome = ?", [nome]))[0].id;
  },
  itens: () =>
    db.query(
      `SELECT ${CAMPOS} FROM biblioteca_itens b LEFT JOIN disciplinas d ON d.id = b.disciplina_id ORDER BY b.id DESC`,
    ),
  itemPorId: async (id) =>
    um(
      await db.query(
        `SELECT ${CAMPOS} FROM biblioteca_itens b LEFT JOIN disciplinas d ON d.id = b.disciplina_id WHERE b.id = ?`,
        [id],
      ),
    ),
  favoritos: () => db.query("SELECT item_id, usuario_id FROM biblioteca_favoritos"),
  notas: () => db.query("SELECT item_id, usuario_id, texto, criada_em FROM biblioteca_notas ORDER BY id"),
  async criarItem(d) {
    return (
      await db.query(
        "INSERT INTO biblioteca_itens (tipo, titulo, orgao, numero, data_decisao, ementa, link, disciplina_id, assunto, criado_por) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [d.tipo, d.titulo, d.orgao, d.numero, d.dataDecisao, d.ementa, d.link, d.disciplinaId, d.assunto, d.criadoPor],
      )
    ).insertId;
  },
  atualizarItem: (id, d) =>
    db.query(
      "UPDATE biblioteca_itens SET tipo = ?, titulo = ?, orgao = ?, numero = ?, data_decisao = ?, ementa = ?, link = ?, disciplina_id = ?, assunto = ? WHERE id = ?",
      [d.tipo, d.titulo, d.orgao, d.numero, d.dataDecisao, d.ementa, d.link, d.disciplinaId, d.assunto, id],
    ),
  async alternarFavorito(itemId, usuarioId) {
    const r = await db.query("DELETE FROM biblioteca_favoritos WHERE item_id = ? AND usuario_id = ?", [
      itemId,
      usuarioId,
    ]);
    if (r.affectedRows === 0)
      await db.query("INSERT INTO biblioteca_favoritos (item_id, usuario_id) VALUES (?, ?)", [itemId, usuarioId]);
  },
  adicionarNota: (itemId, usuarioId, texto) =>
    db.query("INSERT INTO biblioteca_notas (item_id, usuario_id, texto) VALUES (?, ?, ?)", [itemId, usuarioId, texto]),
});
