// Ordem respeita as chaves estrangeiras (pais antes dos filhos).
export const TABELAS_BACKUP = [
  "usuarios",
  "quadros",
  "quadro_participantes",
  "colunas",
  "cartoes",
  "cartao_responsaveis",
  "checklist_itens",
  "exigencias_entrega",
  "entregas",
  "anexos",
  "solicitacoes",
  "comentarios",
  "historico",
  "notificacoes",
  "disciplinas",
  "biblioteca_itens",
  "biblioteca_favoritos",
  "biblioteca_notas",
  "dossies",
  "dossie_itens",
];

export const backupRepo = (db) => ({
  async exportar() {
    const tabelas = {};
    for (const t of TABELAS_BACKUP) tabelas[t] = await db.query(`SELECT * FROM \`${t}\``);
    return tabelas;
  },
  async colunasDe(tabela) {
    return (await db.query(`SHOW COLUMNS FROM \`${tabela}\``)).map((c) => c.Field);
  },
  async substituirTudo(tabelas, colunasValidas) {
    // deve rodar dentro de uma transação
    await db.query("SET FOREIGN_KEY_CHECKS = 0");
    try {
      await db.query("DELETE FROM sessoes");
      for (const t of [...TABELAS_BACKUP].reverse()) await db.query(`DELETE FROM \`${t}\``);
      for (const t of TABELAS_BACKUP) {
        const linhas = tabelas[t] ?? [];
        if (!linhas.length) continue;
        const colunas = colunasValidas[t];
        await db.query(`INSERT INTO \`${t}\` (${colunas.map((c) => `\`${c}\``).join(", ")}) VALUES ?`, [
          linhas.map((l) => colunas.map((c) => l[c] ?? null)),
        ]);
      }
    } finally {
      await db.query("SET FOREIGN_KEY_CHECKS = 1"); // nunca deixar a conexão do pool com as chaves desligadas
    }
  },
});
