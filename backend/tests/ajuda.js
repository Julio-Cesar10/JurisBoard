import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import bcrypt from "bcryptjs";
import { criarApp } from "../src/app.js";
import { config as base } from "../src/config.js";
import { criarDb } from "../src/db.js";
import { aplicarBanco } from "../src/infra/migracao.js";
import { repositorios } from "../src/repositorios/index.js";

// Os testes de integração usam um banco MySQL/MariaDB só para testes: defina TEST_DB_NAME (deve terminar em _teste).
export const temBanco = Boolean(process.env.TEST_DB_NAME);
export const SENHA = "senha123";

export async function iniciar() {
  const config = {
    ...base,
    banco: { ...base.banco, nome: process.env.TEST_DB_NAME },
    bcryptCusto: 4,
    frontendDist: "/nao-existe",
    armazenamento: fs.mkdtempSync(path.join(os.tmpdir(), "jb-")),
  };
  await aplicarBanco(config.banco, { recriar: true });
  const db = criarDb(config.banco);
  const servidor = await new Promise((ok) => {
    const s = criarApp({ db, config }).listen(0, "127.0.0.1", () => ok(s));
  });
  const r = repositorios(db);
  return {
    base: `http://127.0.0.1:${servidor.address().port}`,
    db,
    config,
    criarUsuario: async (nome, login, perfil) =>
      r.usuarios.criar({
        nome,
        login,
        senhaHash: await bcrypt.hash(SENHA, 4),
        perfil,
        cor: "#5b9a3a",
        ativo: true,
        pendente: false,
      }),
    async fechar() {
      servidor.closeAllConnections?.();
      await new Promise((ok) => servidor.close(ok));
      await db.encerrar();
      fs.rmSync(config.armazenamento, { recursive: true, force: true });
    },
  };
}

// Cliente HTTP com "cookie jar" simples (guarda a sessão).
export function cliente(base) {
  let cookie = "";
  return {
    async chamar(metodo, caminho, corpo) {
      const opcoes = { method: metodo, headers: {} };
      if (cookie) opcoes.headers.cookie = cookie;
      if (corpo instanceof FormData) opcoes.body = corpo;
      else if (corpo !== undefined) {
        opcoes.headers["content-type"] = "application/json";
        opcoes.body = JSON.stringify(corpo);
      }
      const r = await fetch(`${base}/api${caminho}`, opcoes);
      for (const c of r.headers.getSetCookie()) {
        const [par] = c.split(";");
        if (par.startsWith("jb_sessao=")) cookie = par.endsWith("=") ? "" : par;
      }
      const texto = await r.text();
      let dados = texto;
      try {
        dados = JSON.parse(texto);
      } catch {
        /* resposta não JSON (download) */
      }
      return { status: r.status, dados, headers: r.headers };
    },
  };
}
