import { criarApp } from "./app.js";
import { config } from "./config.js";
import { criarDb } from "./db.js";

const db = criarDb(config.banco);
try {
  await db.query("SELECT 1");
} catch (erro) {
  console.error(
    `Não foi possível conectar ao MySQL (${config.banco.host}:${config.banco.porta}, banco "${config.banco.nome}"): ${erro.message}`,
  );
  console.error("Confira o arquivo .env e rode `npm run banco:criar` se o banco ainda não existe.");
  process.exit(1);
}
const servidor = criarApp({ db, config }).listen(config.porta, () =>
  console.log(`JurisBoard no ar: http://localhost:${config.porta}`),
);

const encerrar = async () => {
  servidor.close();
  await db.encerrar();
  process.exit(0);
};
process.on("SIGINT", encerrar);
process.on("SIGTERM", encerrar);
