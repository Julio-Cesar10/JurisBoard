import { repositorios } from "../repositorios/index.js";
import { TIPO_PRORROGACAO, TIPOS_SOLICITACAO } from "../../../compartilhado/constantes.js";
import { ehResponsavel, estaFinalizado, exigirBolsista } from "../../../compartilhado/regras.js";
import * as v from "../utils/validacao.js";
import { invalido, naoEncontrado, proibido } from "../utils/erros.js";
import { avisar, avisarBolsistas, fmtData, registrar } from "./comum.js";
import { carregarCartao } from "./cartoes.js";

export function servicoSolicitacoes({ db }) {
  return {
    async abrir(u, id, d) {
      const tipo = v.enumerado(d.tipo, TIPOS_SOLICITACAO, "tipo da solicitação");
      const descricao = v.texto(d.descricao, "o pedido", { obrigatorio: true, max: 2000 });
      return db.transaction(async (tx) => {
        const r = repositorios(tx),
          c = await carregarCartao(r, id);
        if (u.perfil !== "projetista" || !ehResponsavel(u, c))
          throw proibido("Somente os responsáveis abrem solicitações.");
        if (estaFinalizado(c)) throw invalido("A tarefa já foi finalizada.");
        const sid = await r.cartoes.criarSolicitacao({ cartaoId: c.id, solicitanteId: u.id, tipo, descricao });
        await registrar(r, c.id, u, "abriu uma solicitação");
        await avisarBolsistas(r, u, c.id, `${u.nome} abriu uma solicitação em “${c.titulo}”`);
        return { id: sid };
      });
    },

    async responder(u, id, sid, d) {
      exigirBolsista(u);
      const resposta = v.texto(d.resposta, "resposta", { max: 2000 });
      const novoPrazo = v.dataISO(d.novoPrazo, "novo prazo");
      return db.transaction(async (tx) => {
        const r = repositorios(tx),
          c = await carregarCartao(r, id);
        const s = await r.cartoes.solicitacaoPorId(v.inteiro(sid, "solicitação"), c.id);
        if (!s) throw naoEncontrado("Solicitação não encontrada.");
        if (s.status !== "pendente") throw invalido("Esta solicitação já foi respondida.");
        const atender = d.atender === true;
        const prorroga = atender && s.tipo === TIPO_PRORROGACAO && novoPrazo;
        await r.cartoes.responderSolicitacao(s.id, {
          status: atender ? "atendida" : "recusada",
          resposta,
          novoPrazo: prorroga ? novoPrazo : null,
        });
        if (prorroga) {
          // RN06: só atendida altera o prazo; o histórico guarda o anterior
          await r.cartoes.atualizarPrazo(c.id, novoPrazo);
          await registrar(r, c.id, u, `alterou o prazo de ${fmtData(c.prazo)} para ${fmtData(novoPrazo)}`);
        }
        await registrar(r, c.id, u, `respondeu a solicitação (${atender ? "atendida" : "recusada"})`);
        await avisar(
          r,
          u,
          s.solicitante_id,
          c.id,
          `Sua solicitação em “${c.titulo}” foi ${atender ? "atendida" : "recusada"}`,
        );
      });
    },
  };
}
