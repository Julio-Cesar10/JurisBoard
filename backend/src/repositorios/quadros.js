const um = (linhas) => linhas[0] ?? null;
import { COLUNA, NOMES_COLUNAS } from "../../../compartilhado/constantes.js";

const COLUNAS_PADRAO = NOMES_COLUNAS.map((nome, posicao) => [nome, posicao, posicao === COLUNA.CONCLUIDO ? 1 : 0]);

export const quadrosRepo = (db) => ({
  visiveis: (u) =>
    u.perfil === "bolsista"
      ? db.query("SELECT * FROM quadros ORDER BY id")
      : db.query(
          "SELECT q.* FROM quadros q JOIN quadro_participantes p ON p.quadro_id = q.id WHERE p.usuario_id = ? ORDER BY q.id",
          [u.id],
        ),
  porId: async (id) => um(await db.query("SELECT * FROM quadros WHERE id = ?", [id])),
  participantes: (ids) =>
    ids.length ? db.query("SELECT quadro_id, usuario_id FROM quadro_participantes WHERE quadro_id IN (?)", [ids]) : [],
  async participa(usuarioId, quadroId) {
    return (
      (
        await db.query("SELECT 1 AS ok FROM quadro_participantes WHERE quadro_id = ? AND usuario_id = ?", [
          quadroId,
          usuarioId,
        ])
      ).length > 0
    );
  },
  async criar({ nome, descricao = "", criadoPor }) {
    const r = await db.query("INSERT INTO quadros (nome, descricao, criado_por) VALUES (?, ?, ?)", [
      nome,
      descricao,
      criadoPor,
    ]);
    await db.query("INSERT INTO colunas (nome, posicao, e_conclusao, quadro_id) VALUES ?", [
      COLUNAS_PADRAO.map((c) => [...c, r.insertId]),
    ]);
    return r.insertId;
  },
  async atualizar(id, { nome, arquivado }) {
    if (nome !== undefined) await db.query("UPDATE quadros SET nome = ? WHERE id = ?", [nome, id]);
    if (arquivado !== undefined)
      await db.query("UPDATE quadros SET arquivado = ? WHERE id = ?", [arquivado ? 1 : 0, id]);
  },
  async definirParticipantes(quadroId, ids) {
    await db.query("DELETE FROM quadro_participantes WHERE quadro_id = ?", [quadroId]);
    if (ids.length)
      await db.query("INSERT INTO quadro_participantes (quadro_id, usuario_id) VALUES ?", [
        ids.map((i) => [quadroId, i]),
      ]);
  },
  adicionarUsuarioATodos: (usuarioId) =>
    db.query("INSERT IGNORE INTO quadro_participantes (quadro_id, usuario_id) SELECT id, ? FROM quadros", [usuarioId]),
  colunaPorPosicao: async (quadroId, posicao) =>
    um(await db.query("SELECT * FROM colunas WHERE quadro_id = ? AND posicao = ?", [quadroId, posicao])),
});
