import { repositorios } from "../repositorios/index.js";
import { exigirBolsista } from "../../../compartilhado/regras.js";
import * as v from "../utils/validacao.js";
import { invalido, naoEncontrado } from "../utils/erros.js";

export function servicoQuadros({ db }) {
  return {
    async criar(u, d) {
      exigirBolsista(u);
      const nome = v.texto(d.nome, "o nome do quadro", { obrigatorio: true, max: 120 });
      return db.transaction(async (tx) => {
        const r = repositorios(tx);
        const id = await r.quadros.criar({
          nome,
          descricao: v.texto(d.descricao, "descrição", { max: 500 }),
          criadoPor: u.id,
        });
        const ids = [...new Set((d.participantes ?? []).map(Number))];
        const validos = [];
        for (const uid of ids) {
          const alvo = await r.usuarios.porId(uid);
          if (alvo && alvo.ativo && !alvo.pendente) validos.push(uid);
        }
        await r.quadros.definirParticipantes(id, validos);
        return { id };
      });
    },
    async atualizar(u, id, d) {
      exigirBolsista(u);
      const r = repositorios(db),
        quadroId = v.inteiro(id, "quadro");
      if (!(await r.quadros.porId(quadroId))) throw naoEncontrado("Quadro não encontrado.");
      const campos = {};
      if (d.nome !== undefined) campos.nome = v.texto(d.nome, "o nome do quadro", { obrigatorio: true, max: 120 });
      if (d.arquivado !== undefined) campos.arquivado = !!d.arquivado;
      if (!Object.keys(campos).length) throw invalido("Nada para atualizar.");
      await r.quadros.atualizar(quadroId, campos);
    },
  };
}
