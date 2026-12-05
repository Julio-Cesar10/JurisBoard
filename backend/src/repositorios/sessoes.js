import { paraSql } from "../utils/datas.js";
const um = (linhas) => linhas[0] ?? null;

export const sessoesRepo = (db) => ({
  criar: (tokenHash, usuarioId, expiraEm) =>
    db.query("INSERT INTO sessoes (token_hash, usuario_id, expira_em) VALUES (?, ?, ?)", [
      tokenHash,
      usuarioId,
      paraSql(expiraEm),
    ]),
  async usuarioDaSessao(tokenHash) {
    return um(
      await db.query(
        `SELECT u.* FROM sessoes s JOIN usuarios u ON u.id = s.usuario_id
        WHERE s.token_hash = ? AND s.expira_em > ?`,
        [tokenHash, paraSql(new Date())],
      ),
    );
  },
  excluir: (tokenHash) => db.query("DELETE FROM sessoes WHERE token_hash = ?", [tokenHash]),
  excluirDoUsuario: (usuarioId) => db.query("DELETE FROM sessoes WHERE usuario_id = ?", [usuarioId]),
  limparExpiradas: () => db.query("DELETE FROM sessoes WHERE expira_em <= ?", [paraSql(new Date())]),
  registrarAcesso: ({ usuarioId, login, ip, sucesso }) =>
    db.query("INSERT INTO acessos (usuario_id, login, ip, sucesso) VALUES (?, ?, ?, ?)", [
      usuarioId ?? null,
      login.slice(0, 40),
      ip.slice(0, 64),
      sucesso ? 1 : 0,
    ]),
  async falhasRecentes(login, ip, desde) {
    // { porLogin, porIp } na janela de tempo
    const [l, i] = await Promise.all([
      db.query("SELECT COUNT(*) AS n FROM acessos WHERE sucesso = 0 AND data_hora > ? AND login = ?", [
        paraSql(desde),
        login.slice(0, 40),
      ]),
      db.query("SELECT COUNT(*) AS n FROM acessos WHERE sucesso = 0 AND data_hora > ? AND ip = ?", [
        paraSql(desde),
        ip.slice(0, 64),
      ]),
    ]);
    return { porLogin: Number(l[0].n), porIp: Number(i[0].n) };
  },
  limparFalhas: (login) => db.query("DELETE FROM acessos WHERE sucesso = 0 AND login = ?", [login.slice(0, 40)]),
});
