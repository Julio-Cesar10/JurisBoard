import { config } from "../src/config.js";
import { aplicarBanco } from "../src/infra/migracao.js";

try {
  const novos = await aplicarBanco(config.banco);
  console.log(
    novos.length
      ? `Banco "${config.banco.nome}" atualizado: ${novos.join(", ")}`
      : `Banco "${config.banco.nome}" já está atualizado.`,
  );
} catch (erro) {
  console.error(`Falha ao preparar o banco: ${erro.message}`);
  process.exit(1);
}
