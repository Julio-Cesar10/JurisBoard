import { repositorios } from "../repositorios/index.js";
import { SECOES_DOSSIE } from "../../../compartilhado/constantes.js";
import { exigirAtuar } from "../../../compartilhado/regras.js";
import * as v from "../utils/validacao.js";
import { invalido, naoEncontrado } from "../utils/erros.js";
import { registrar } from "./comum.js";
import { carregarCartao } from "./cartoes.js";

const MSG = "Somente o bolsista e os responsáveis editam o dossiê.";
const SECAO_DO_TIPO = {
  legislacao: "legislacao",
  decisao: "jurisprudencia",
  sumula: "jurisprudencia",
  entendimento: "jurisprudencia",
};

export function servicoDossies({ db }) {
  return {
    async salvar(u, id, d) {
      const campos = {
        resumo: v.texto(d.resumo, "resumo", { max: 10000 }),
        doutrina: v.texto(d.doutrina, "doutrina", { max: 10000 }),
        anotacoes: v.texto(d.anotacoes, "anotações", { max: 10000 }),
      };
      return db.transaction(async (tx) => {
        const r = repositorios(tx),
          c = await carregarCartao(r, id);
        exigirAtuar(u, c, MSG);
        await r.dossies.salvar(await r.dossies.garantir(c.id), campos);
        await registrar(r, c.id, u, "atualizou o dossiê");
      });
    },
    async vincular(u, id, itemId, secao) {
      v.enumerado(secao, SECOES_DOSSIE, "seção");
      return db.transaction(async (tx) => {
        const r = repositorios(tx),
          c = await carregarCartao(r, id);
        exigirAtuar(u, c, MSG);
        const item = await r.biblioteca.itemPorId(v.inteiro(itemId, "item"));
        if (!item) throw naoEncontrado("Item não encontrado.");
        if (SECAO_DO_TIPO[item.tipo] !== secao) throw invalido("Este item não pertence à seção escolhida.");
        await r.dossies.vincular(await r.dossies.garantir(c.id), item.id, secao);
        await registrar(r, c.id, u, "vinculou um item ao dossiê");
      });
    },
    async desvincular(u, id, itemId, secao) {
      v.enumerado(secao, SECOES_DOSSIE, "seção");
      return db.transaction(async (tx) => {
        const r = repositorios(tx),
          c = await carregarCartao(r, id);
        exigirAtuar(u, c, MSG);
        await r.dossies.desvincular(await r.dossies.garantir(c.id), v.inteiro(itemId, "item"), secao);
      });
    },
  };
}
