import { repositorios } from "../repositorios/index.js";
import { COLUNA, PRIORIDADES, STATUS_ENTREGA, TIPOS_ENTREGA } from "../../../compartilhado/constantes.js";
import {
  estaFinalizado,
  exigirAtuar,
  exigirBolsista,
  planejarConclusao,
  validarMovimento,
} from "../../../compartilhado/regras.js";
import { paraSql } from "../utils/datas.js";
import * as v from "../utils/validacao.js";
import { invalido, naoEncontrado } from "../utils/erros.js";
import { avisar, avisarBolsistas, registrar } from "./comum.js";
import { montarCartoes } from "./montagem.js";

export async function carregarCartao(r, id) {
  const linha = await r.cartoes.porId(v.inteiro(id, "cartão"));
  if (!linha) throw naoEncontrado("Cartão não encontrado.");
  return (await montarCartoes(r, [linha]))[0];
}

// Concluir (pelo botão ou arrastando): valida a regra RN03 e aprova a entrega enviada.
async function concluir(r, u, c) {
  const plano = planejarConclusao(c);
  if (plano.aprovarEntrega) {
    await r.cartoes.atualizarEntrega(c.entrega.id, {
      status: STATUS_ENTREGA.APROVADA,
      comentario: c.entrega.comentarioRevisao ?? "",
    });
    await registrar(r, c.id, u, "aprovou a entrega");
    await avisar(r, u, c.entrega.usuarioId, c.id, `Sua entrega em “${c.titulo}” foi aprovada`);
  }
}

export function servicoCartoes({ db, armazenamento }) {
  return {
    async criar(u, d) {
      exigirBolsista(u);
      const titulo = v.texto(d.titulo, "o título da tarefa", { obrigatorio: true, max: 200 });
      const descricao = v.texto(d.descricao, "descrição", { max: 5000 });
      const prazo = v.dataISO(d.prazo, "prazo");
      const prioridade = v.enumerado(d.prioridade ?? "media", PRIORIDADES, "prioridade");
      const quadroId = v.inteiro(d.quadroId, "quadro");
      const responsaveis = [...new Set((d.responsaveis ?? []).map(Number))];
      if (!responsaveis.length) throw invalido("Marque ao menos um responsável.");
      const exigencias = new Map();
      for (const e of d.exigencias ?? [])
        exigencias.set(v.enumerado(e.tipo, TIPOS_ENTREGA, "tipo de entrega"), e.obrigatoria !== false);
      const checklist = (d.checklist ?? []).map((t) => v.texto(t, "passo", { max: 200 })).filter(Boolean);
      if (checklist.length > 30) throw invalido("O checklist pode ter no máximo 30 passos.");

      return db.transaction(async (tx) => {
        const r = repositorios(tx);
        const quadro = await r.quadros.porId(quadroId);
        if (!quadro) throw naoEncontrado("Quadro não encontrado.");
        if (quadro.arquivado) throw invalido("O quadro está arquivado.");
        for (const rid of responsaveis) {
          const alvo = await r.usuarios.porId(rid);
          if (
            !alvo ||
            alvo.perfil !== "projetista" ||
            !alvo.ativo ||
            alvo.pendente ||
            !(await r.quadros.participa(rid, quadroId))
          )
            throw invalido("Responsável inválido: escolha projetistas ativos do quadro.");
        }
        const coluna = await r.quadros.colunaPorPosicao(quadroId, COLUNA.A_FAZER);
        const id = await r.cartoes.criar({
          quadroId,
          colunaId: coluna.id,
          titulo,
          descricao,
          prazo,
          prioridade,
          criadoPor: u.id,
        });
        await r.cartoes.adicionarResponsaveis(id, responsaveis);
        await r.cartoes.adicionarExigencias(
          id,
          [...exigencias].map(([tipo, obrigatoria]) => ({ tipo, obrigatoria })),
        );
        await r.cartoes.adicionarChecklist(id, checklist);
        await registrar(r, id, u, "criou o cartão");
        await avisar(r, u, responsaveis, id, `Você foi marcado(a) na tarefa “${titulo}”`);
        return { id };
      });
    },

    async mover(u, id, posicao) {
      const pos = Number(posicao);
      if (!Number.isInteger(pos) || pos < 0) throw invalido("Coluna inválida.");
      return db.transaction(async (tx) => {
        const r = repositorios(tx),
          c = await carregarCartao(r, id);
        const destino = await r.quadros.colunaPorPosicao(c.quadroId, pos);
        if (!destino) throw invalido("Coluna inválida.");
        validarMovimento(u, c, !!destino.e_conclusao);
        if (destino.e_conclusao) await concluir(r, u, c);
        await r.cartoes.mover(c.id, destino.id, destino.e_conclusao ? paraSql(new Date()) : null);
        await registrar(r, c.id, u, `moveu para “${destino.nome}”`);
        await avisar(r, u, c.responsaveis, c.id, `Cartão “${c.titulo}” movido para ${destino.nome}`);
      });
    },

    async finalizar(u, id) {
      exigirBolsista(u);
      return db.transaction(async (tx) => {
        const r = repositorios(tx),
          c = await carregarCartao(r, id);
        const destino = await r.quadros.colunaPorPosicao(c.quadroId, COLUNA.CONCLUIDO);
        if (estaFinalizado(c)) throw invalido("A tarefa já está finalizada.");
        await concluir(r, u, c);
        await r.cartoes.mover(c.id, destino.id, paraSql(new Date()));
        await registrar(r, c.id, u, "finalizou a tarefa");
        await avisar(r, u, c.responsaveis, c.id, `Tarefa “${c.titulo}” finalizada`);
      });
    },

    async excluir(u, id) {
      exigirBolsista(u);
      const arquivos = await db.transaction(async (tx) => {
        const r = repositorios(tx),
          c = await carregarCartao(r, id);
        const caminhos = await r.cartoes.caminhosDosAnexos(c.id);
        await r.cartoes.excluir(c.id);
        return caminhos;
      });
      await armazenamento.remover(arquivos); // só apaga os arquivos depois que o banco confirmou
    },

    async alternarItem(u, id, itemId) {
      return db.transaction(async (tx) => {
        const r = repositorios(tx),
          c = await carregarCartao(r, id);
        exigirAtuar(u, c, "Somente o bolsista e os responsáveis marcam itens.");
        if (estaFinalizado(c)) throw invalido("A tarefa já foi finalizada.");
        const item = await r.cartoes.itemChecklist(c.id, v.inteiro(itemId, "item"));
        if (!item) throw naoEncontrado("Item não encontrado.");
        await r.cartoes.definirItem(item.id, !item.feito);
        const texto = c.checklist.find((i) => i.id === item.id)?.texto ?? "";
        await registrar(r, c.id, u, `${item.feito ? "desmarcou" : "marcou"} o item “${texto}”`);
      });
    },

    async comentar(u, id, texto) {
      const t = v.texto(texto, "o comentário", { obrigatorio: true, max: 2000 });
      return db.transaction(async (tx) => {
        const r = repositorios(tx),
          c = await carregarCartao(r, id);
        exigirAtuar(u, c, "Somente o bolsista e os responsáveis comentam neste cartão.");
        await r.cartoes.criarComentario(c.id, u.id, t);
        await registrar(r, c.id, u, "comentou");
        await avisar(r, u, c.responsaveis, c.id, `${u.nome} comentou em “${c.titulo}”`);
        await avisarBolsistas(r, u, c.id, `${u.nome} comentou em “${c.titulo}”`);
      });
    },
  };
}
