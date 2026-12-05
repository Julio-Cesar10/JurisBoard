import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";

// Aplica banco/NN_*.sql em ordem, registrando o que já foi aplicado (tabela migracoes).
export async function aplicarBanco(
  cfg,
  { recriar = false, pasta = fileURLToPath(new URL("../../../banco", import.meta.url)) } = {},
) {
  if (!/^\w+$/.test(cfg.nome)) throw new Error("Nome de banco inválido (use letras, números e sublinhado).");
  if (recriar && !cfg.nome.endsWith("_teste"))
    throw new Error("Por segurança, só é possível recriar bancos cujo nome termina em _teste.");
  const c = await mysql.createConnection({
    host: cfg.host,
    port: cfg.porta,
    user: cfg.usuario,
    password: cfg.senha,
    multipleStatements: true,
    charset: "utf8mb4",
  });
  try {
    if (recriar) await c.query(`DROP DATABASE IF EXISTS \`${cfg.nome}\``);
    await c.query(`CREATE DATABASE IF NOT EXISTS \`${cfg.nome}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await c.query(`USE \`${cfg.nome}\``);
    await c.query(
      "CREATE TABLE IF NOT EXISTS migracoes (arquivo VARCHAR(120) PRIMARY KEY, aplicada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)",
    );
    const [feitas] = await c.query("SELECT arquivo FROM migracoes");
    const aplicadas = new Set(feitas.map((l) => l.arquivo));
    const arquivos = fs
      .readdirSync(pasta)
      .filter((f) => /^\d+_.+\.sql$/.test(f))
      .sort();
    const novos = [];
    for (const arq of arquivos) {
      if (aplicadas.has(arq)) continue;
      await c.query(fs.readFileSync(path.join(pasta, arq), "utf8"));
      await c.query("INSERT INTO migracoes (arquivo) VALUES (?)", [arq]);
      novos.push(arq);
    }
    return novos;
  } finally {
    await c.end();
  }
}
