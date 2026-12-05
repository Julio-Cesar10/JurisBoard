import { repositorios } from "../repositorios/index.js";
import { COLUNA, STATUS_ENTREGA } from "../../../compartilhado/constantes.js";
import {
  ehResponsavel,
  estaFinalizado,
  exigirBolsista,
  validarEnvioEntrega,
  validarRevisao,
} from "../../../compartilhado/regras.js";
import * as v from "../utils/validacao.js";
import { invalido, proibido } from "../utils/erros.js";
import { avisar, avisarBolsistas, registrar } from "./comum.js";
import { carregarCartao } from "./cartoes.js";

// multer devolve o nome em latin1; recupera o UTF-8 e remove caracteres perigosos.
export const nomeSeguro = (nome) =>
  Buffer.from(String(nome ?? "arquivo"), "latin1")
    .toString("utf8")
    .replace(/[\\/]/g, "_")
    .replace(/\p{Cc}/gu, "_")
    .trim()
    .slice(0, 200) || "arquivo";

export function servicoEntregas({ db }) {
  return {
    async enviar(u, id, { link, texto, arquivo }) {
      const l = v.link(link),
        t = v.texto(texto, "resposta escrita", { max: 5000 });
      return db.transaction(async (tx) => {
        const r = repositorios(tx),
          c = await carregarCartao(r, id);
        if (u.perfil !== "projetista" || !ehResponsavel(u, c))
          throw proibido("Somente os responsáveis enviam a entrega.");
        if (estaFinalizado(c)) throw invalido("A tarefa já foi finalizada.");
        validarEnvioEntrega(c, { link: l, texto: t, temArquivo: !!arquivo || !!c.entrega?.arquivoNome });
        const entregaId = await r.cartoes.criarEntrega({ cartaoId: c.id, usuarioId: u.id, link: l, texto: t });
        if (arquivo)
          await r.cartoes.criarAnexo({
            cartaoId: c.id,
            entregaId,
            nome: nomeSeguro(arquivo.originalname),
            tipo: arquivo.mimetype ?? "",
            tamanho: arquivo.size,
            caminho: arquivo.filename,
            enviadoPor: u.id,
          });
        if (c.coluna < COLUNA.EM_REVISAO) {
          const revisao = await r.quadros.colunaPorPosicao(c.quadroId, COLUNA.EM_REVISAO);
          await r.cartoes.mover(c.id, revisao.id, null);
        }
        await registrar(r, c.id, u, "enviou a entrega");
        await avisarBolsistas(r, u, c.id, `${u.nome} enviou a entrega de “${c.titulo}”`);
      });
    },

    async revisar(u, id, { aprovar, comentario }) {
      exigirBolsista(u);
      const cm = v.texto(comentario, "comentário", { max: 1000 });
      return db.transaction(async (tx) => {
        const r = repositorios(tx),
          c = await carregarCartao(r, id);
        validarRevisao(c);
        const ok = aprovar === true;
        const comentarioFinal = ok ? cm : cm || "Ajustes necessários.";
        await r.cartoes.atualizarEntrega(c.entrega.id, {
          status: ok ? STATUS_ENTREGA.APROVADA : STATUS_ENTREGA.DEVOLVIDA,
          comentario: comentarioFinal,
        });
        if (!ok) {
          // RF09: ao devolver, o cartão volta para "Em andamento"
          const andamento = await r.quadros.colunaPorPosicao(c.quadroId, COLUNA.EM_ANDAMENTO);
          await r.cartoes.mover(c.id, andamento.id, null);
        }
        await registrar(r, c.id, u, ok ? "aprovou a entrega" : "devolveu a entrega");
        await avisar(
          r,
          u,
          c.entrega.usuarioId,
          c.id,
          ok ? `Sua entrega em “${c.titulo}” foi aprovada` : `Entrega devolvida em “${c.titulo}”: ${comentarioFinal}`,
        );
      });
    },
  };
}
