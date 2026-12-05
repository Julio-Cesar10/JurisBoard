const um = (linhas) => linhas[0] ?? null;

export const usuariosRepo = (db) => ({
  porId: async (id) => um(await db.query("SELECT * FROM usuarios WHERE id = ?", [id])),
  porLogin: async (login) => um(await db.query("SELECT * FROM usuarios WHERE login = ?", [login])),
  listar: () => db.query("SELECT id, nome, login, perfil, cor, ativo, pendente FROM usuarios ORDER BY id"),
  idsBolsistasAtivos: async () =>
    (await db.query("SELECT id FROM usuarios WHERE perfil = 'bolsista' AND ativo = 1")).map((l) => l.id),
  async criar(u) {
    const r = await db.query(
      "INSERT INTO usuarios (nome, login, senha_hash, perfil, cor, ativo, pendente) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [u.nome, u.login, u.senhaHash, u.perfil, u.cor, u.ativo ? 1 : 0, u.pendente ? 1 : 0],
    );
    return r.insertId;
  },
  definirSituacao: (id, { ativo, pendente }) =>
    db.query("UPDATE usuarios SET ativo = ?, pendente = ? WHERE id = ?", [ativo ? 1 : 0, pendente ? 1 : 0, id]),
  definirSenha: (id, senhaHash) => db.query("UPDATE usuarios SET senha_hash = ? WHERE id = ?", [senhaHash, id]),
  async contarPendentes() {
    return Number((await db.query("SELECT COUNT(*) AS n FROM usuarios WHERE pendente = 1"))[0].n);
  },
  async excluirPendente(id) {
    return (await db.query("DELETE FROM usuarios WHERE id = ? AND pendente = 1", [id])).affectedRows;
  },
});
