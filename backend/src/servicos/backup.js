import { repositorios } from "../repositorios/index.js";
import { TABELAS_BACKUP } from "../repositorios/backup.js";
import { exigirBolsista } from "../../../compartilhado/regras.js";
import { invalido } from "../utils/erros.js";

const VERSAO = 1;

// RNF08: cópia do banco em JSON. Os arquivos anexados (pasta storage/anexos) são copiados à parte (ver docs/INSTALACAO.md).
export function servicoBackup({ db }) {
  return {
    async exportar(u) {
      exigirBolsista(u);
      return JSON.stringify({
        versao: VERSAO,
        geradoEm: new Date().toISOString(),
        tabelas: await repositorios(db).backup.exportar(),
      });
    },
    async importar(u, corpo) {
      exigirBolsista(u);
      const tabelas = corpo?.tabelas;
      if (corpo?.versao !== VERSAO || !tabelas || typeof tabelas !== "object")
        throw invalido("Arquivo de backup inválido.");
      if (!Array.isArray(tabelas.usuarios) || !tabelas.usuarios.some((x) => x.perfil === "bolsista" && x.ativo))
        throw invalido("O backup precisa conter ao menos um bolsista ativo.");
      await db.transaction(async (tx) => {
        const r = repositorios(tx),
          validas = {};
        for (const t of TABELAS_BACKUP) {
          const linhas = tabelas[t] ?? [];
          if (!Array.isArray(linhas)) throw invalido(`Tabela inválida no backup: ${t}.`);
          if (!linhas.length) continue;
          const reais = await r.backup.colunasDe(t);
          const nomes = Object.keys(linhas[0]);
          if (!nomes.every((n) => reais.includes(n))) throw invalido(`Colunas desconhecidas na tabela ${t}.`); // evita injeção por nome de coluna
          validas[t] = nomes;
        }
        await r.backup.substituirTudo(tabelas, validas);
      });
    },
  };
}
