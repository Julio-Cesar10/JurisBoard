import fs from "node:fs";
import path from "node:path";

// Pasta de dados dos anexos (RNF10). Os arquivos têm nome aleatório; o nome original fica no banco.
export function criarArmazenamento(raiz) {
  const diretorio = path.join(raiz, "anexos");
  fs.mkdirSync(diretorio, { recursive: true });
  return {
    diretorio,
    caminhoAbsoluto: (nome) => path.join(diretorio, path.basename(nome)),
    async remover(nomes) {
      await Promise.all(nomes.map((n) => fs.promises.rm(path.join(diretorio, path.basename(n)), { force: true })));
    },
  };
}
