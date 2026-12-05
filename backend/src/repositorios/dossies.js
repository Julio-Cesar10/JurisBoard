export const dossiesRepo = (db) => ({
  porCartoes: (ids) =>
    ids.length
      ? db.query("SELECT id, cartao_id, resumo, doutrina, anotacoes FROM dossies WHERE cartao_id IN (?)", [ids])
      : [],
  itensDe: (dossieIds) =>
    dossieIds.length
      ? db.query("SELECT dossie_id, item_id, secao FROM dossie_itens WHERE dossie_id IN (?)", [dossieIds])
      : [],
  async garantir(cartaoId) {
    // RN13: um dossiê por cartão
    await db.query("INSERT IGNORE INTO dossies (cartao_id, resumo, doutrina, anotacoes) VALUES (?, '', '', '')", [
      cartaoId,
    ]);
    return (await db.query("SELECT id FROM dossies WHERE cartao_id = ?", [cartaoId]))[0].id;
  },
  salvar: (dossieId, { resumo, doutrina, anotacoes }) =>
    db.query("UPDATE dossies SET resumo = ?, doutrina = ?, anotacoes = ? WHERE id = ?", [
      resumo,
      doutrina,
      anotacoes,
      dossieId,
    ]),
  vincular: (dossieId, itemId, secao) =>
    db.query("INSERT IGNORE INTO dossie_itens (dossie_id, item_id, secao) VALUES (?, ?, ?)", [dossieId, itemId, secao]),
  desvincular: (dossieId, itemId, secao) =>
    db.query("DELETE FROM dossie_itens WHERE dossie_id = ? AND item_id = ? AND secao = ?", [dossieId, itemId, secao]),
});
