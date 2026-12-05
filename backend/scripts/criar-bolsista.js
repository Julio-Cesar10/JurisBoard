import bcrypt from "bcryptjs";
import { config } from "../src/config.js";
import { criarDb } from "../src/db.js";
import { repositorios } from "../src/repositorios/index.js";
import * as v from "../src/utils/validacao.js";

// Uso: npm run criar-bolsista -- "Nome Completo" login senha
const [nome, login, senha] = process.argv.slice(2);
const db = criarDb(config.banco);
try {
  if (!nome || !login || !senha) throw new Error('Uso: npm run criar-bolsista -- "Nome Completo" login senha');
  const r = repositorios(db);
  if (await r.usuarios.porLogin(v.login(login))) throw new Error("Esse usuário já existe.");
  const id = await r.usuarios.criar({
    nome: v.texto(nome, "o nome", { obrigatorio: true, max: 120 }),
    login,
    senhaHash: await bcrypt.hash(v.senha(senha), config.bcryptCusto),
    perfil: "bolsista",
    cor: "#e0aa3e",
    ativo: true,
    pendente: false,
  });
  console.log(`Bolsista criado (id ${id}). Entre no sistema com o usuário "${login}".`);
} catch (erro) {
  console.error(erro.message);
  process.exitCode = 1;
} finally {
  await db.encerrar();
}
