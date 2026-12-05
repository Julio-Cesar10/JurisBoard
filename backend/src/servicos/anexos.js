import { repositorios } from "../repositorios/index.js";
import { inteiro } from "../utils/validacao.js";
import { naoEncontrado, proibido } from "../utils/erros.js";

export function servicoAnexos({ db, armazenamento }) {
  return {
    async obter(u, id) {
      const r = repositorios(db),
        a = await r.cartoes.anexoPorId(inteiro(id, "anexo"));
      if (!a) throw naoEncontrado("Arquivo não encontrado.");
      if (u.perfil !== "bolsista" && !(await r.quadros.participa(u.id, a.quadro_id)))
        throw proibido("Você não participa deste quadro.");
      return { nome: a.nome, caminho: armazenamento.caminhoAbsoluto(a.caminho) };
    },
  };
}
