export const notificacoesRepo = (db) => ({
  criar: ({ usuarioId, cartaoId, mensagem }) =>
    db.query("INSERT INTO notificacoes (usuario_id, cartao_id, mensagem) VALUES (?, ?, ?)", [
      usuarioId,
      cartaoId ?? null,
      mensagem.slice(0, 400),
    ]),
  listar: (usuarioId) =>
    db.query(
      "SELECT id, usuario_id AS usuarioId, cartao_id AS cartaoId, mensagem, (lida_em IS NOT NULL) AS lida FROM notificacoes WHERE usuario_id = ? ORDER BY id DESC LIMIT 100",
      [usuarioId],
    ),
  marcarLida: (id, usuarioId) =>
    db.query("UPDATE notificacoes SET lida_em = COALESCE(lida_em, UTC_TIMESTAMP()) WHERE id = ? AND usuario_id = ?", [
      id,
      usuarioId,
    ]),
  // RN08: um aviso por usuário/cartão/prazo, para os responsáveis e para os bolsistas, enquanto o cartão não está concluído.
  gerarAvisosDePrazo: (hoje) =>
    db.query(
      `INSERT IGNORE INTO notificacoes (usuario_id, cartao_id, mensagem, chave)
     SELECT u.id, c.id, CONCAT('Prazo ', IF(c.prazo < ?, 'vencido', 'é hoje'), ': “', c.titulo, '”'), CONCAT('prazo-', c.id, '-', c.prazo)
       FROM cartoes c JOIN colunas col ON col.id = c.coluna_id AND col.e_conclusao = 0
       JOIN usuarios u ON u.ativo = 1 AND (u.perfil = 'bolsista' OR u.id IN (SELECT usuario_id FROM cartao_responsaveis WHERE cartao_id = c.id))
      WHERE c.prazo IS NOT NULL AND c.prazo <= ?`,
      [hoje, hoje],
    ),
});
