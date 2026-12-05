import mysql from "mysql2/promise";

// Camada de acesso: expõe query() e transaction(). Só os repositórios executam SQL.
export function criarDb(cfg) {
  const pool = mysql.createPool({
    host: cfg.host,
    port: cfg.porta,
    user: cfg.usuario,
    password: cfg.senha,
    database: cfg.nome,
    waitForConnections: true,
    connectionLimit: 10,
    charset: "utf8mb4",
    dateStrings: true,
  });
  pool.pool.on("connection", (c) => c.query("SET time_zone = '+00:00'")); // datas sempre em UTC
  const envolver = (executor) => ({ query: async (sql, params) => (await executor.query(sql, params))[0] });
  return {
    ...envolver(pool),
    async transaction(fn) {
      const c = await pool.getConnection();
      try {
        await c.beginTransaction();
        const resultado = await fn(envolver(c));
        await c.commit();
        return resultado;
      } catch (erro) {
        await c.rollback();
        throw erro;
      } finally {
        c.release();
      }
    },
    encerrar: () => pool.end(),
  };
}
