import { paraIso } from "../utils/datas.js";
import { primeiroNome } from "./comum.js";

const agrupar = (linhas, chave) => {
  const m = new Map();
  for (const l of linhas) {
    if (!m.has(l[chave])) m.set(l[chave], []);
    m.get(l[chave]).push(l);
  }
  return m;
};

// Monta os cartões no formato da API (docs/API.md) com poucas consultas, sem N+1.
export async function montarCartoes(r, linhas) {
  const ids = linhas.map((l) => l.id);
  const [resp, exig, chk, ent, anx, sol, com, his, dos] = await Promise.all([
    r.cartoes.responsaveisDe(ids),
    r.cartoes.exigenciasDe(ids),
    r.cartoes.checklistDe(ids),
    r.cartoes.ultimasEntregas(ids),
    r.cartoes.ultimosAnexos(ids),
    r.cartoes.solicitacoesDe(ids),
    r.cartoes.comentariosDe(ids),
    r.cartoes.historicoDe(ids),
    r.dossies.porCartoes(ids),
  ]);
  const itens = await r.dossies.itensDe(dos.map((d) => d.id));
  const g = {
    resp: agrupar(resp, "cartao_id"),
    exig: agrupar(exig, "cartao_id"),
    chk: agrupar(chk, "cartao_id"),
    sol: agrupar(sol, "cartao_id"),
    com: agrupar(com, "cartao_id"),
    his: agrupar(his, "cartao_id"),
    itens: agrupar(itens, "dossie_id"),
  };
  const entregaPor = new Map(ent.map((e) => [e.cartao_id, e]));
  const anexoPor = new Map(anx.map((a) => [a.cartao_id, a]));
  const dossiePor = new Map(dos.map((d) => [d.cartao_id, d]));
  const lista = (m, id) => m.get(id) ?? [];

  return linhas.map((l) => {
    const e = entregaPor.get(l.id),
      a = anexoPor.get(l.id),
      d = dossiePor.get(l.id);
    return {
      id: l.id,
      quadroId: l.quadroId,
      titulo: l.titulo,
      descricao: l.descricao,
      prazo: l.prazo ?? null,
      prioridade: l.prioridade,
      coluna: l.coluna,
      responsaveis: lista(g.resp, l.id).map((x) => x.usuario_id),
      exigencias: lista(g.exig, l.id).map((x) => ({ tipo: x.tipo, obrigatoria: !!x.obrigatoria })),
      checklist: lista(g.chk, l.id).map((x) => ({ id: x.id, texto: x.texto, feito: !!x.feito })),
      entrega: e
        ? {
            id: e.id,
            status: e.status,
            usuarioId: e.usuario_id,
            link: e.link,
            texto: e.texto,
            arquivoNome: a?.nome ?? "",
            arquivoId: a?.id ?? null,
            enviadaEm: paraIso(e.enviada_em),
            comentarioRevisao: e.comentario_revisao,
          }
        : null,
      solicitacoes: lista(g.sol, l.id).map((s) => ({
        id: s.id,
        tipo: s.tipo,
        descricao: s.descricao,
        solicitanteId: s.solicitante_id,
        status: s.status,
        resposta: s.resposta,
        novoPrazo: s.novo_prazo ?? null,
      })),
      comentarios: lista(g.com, l.id).map((c) => ({
        usuarioId: c.usuario_id,
        texto: c.texto,
        em: paraIso(c.criado_em),
      })),
      historico: lista(g.his, l.id).map((h) => ({
        quem: primeiroNome(h.nome),
        em: paraIso(h.data_hora),
        acao: h.acao,
      })),
      dossie: d
        ? {
            resumo: d.resumo,
            doutrina: d.doutrina,
            anotacoes: d.anotacoes,
            itens: lista(g.itens, d.id).map((i) => ({ itemId: i.item_id, secao: i.secao })),
          }
        : null,
    };
  });
}
