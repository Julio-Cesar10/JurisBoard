import { Router } from "express";

export function rotasCartoes(s, upload, armazenamento) {
  const r = Router();
  const u = (req) => req.usuario,
    corpo = (req) => req.body ?? {};
  r.post("/cartoes", async (req, res) => res.status(201).json(await s.cartoes.criar(u(req), corpo(req))));
  r.patch("/cartoes/:id/mover", async (req, res) => {
    await s.cartoes.mover(u(req), req.params.id, corpo(req).coluna);
    res.status(204).end();
  });
  r.post("/cartoes/:id/finalizar", async (req, res) => {
    await s.cartoes.finalizar(u(req), req.params.id);
    res.status(204).end();
  });
  r.delete("/cartoes/:id", async (req, res) => {
    await s.cartoes.excluir(u(req), req.params.id);
    res.status(204).end();
  });
  r.post("/cartoes/:id/checklist/:itemId/alternar", async (req, res) => {
    await s.cartoes.alternarItem(u(req), req.params.id, req.params.itemId);
    res.status(204).end();
  });
  r.post("/cartoes/:id/comentarios", async (req, res) => {
    await s.cartoes.comentar(u(req), req.params.id, corpo(req).texto);
    res.status(204).end();
  });

  r.post("/cartoes/:id/entrega", upload, async (req, res) => {
    try {
      await s.entregas.enviar(u(req), req.params.id, {
        link: corpo(req).link,
        texto: corpo(req).texto,
        arquivo: req.file,
      });
    } catch (erro) {
      if (req.file) await armazenamento.remover([req.file.filename]); // não deixa arquivo órfão se o envio foi recusado
      throw erro;
    }
    res.status(204).end();
  });
  r.post("/cartoes/:id/entrega/revisao", async (req, res) => {
    await s.entregas.revisar(u(req), req.params.id, corpo(req));
    res.status(204).end();
  });

  r.post("/cartoes/:id/solicitacoes", async (req, res) =>
    res.status(201).json(await s.solicitacoes.abrir(u(req), req.params.id, corpo(req))),
  );
  r.post("/cartoes/:id/solicitacoes/:sid/resposta", async (req, res) => {
    await s.solicitacoes.responder(u(req), req.params.id, req.params.sid, corpo(req));
    res.status(204).end();
  });

  r.put("/cartoes/:id/dossie", async (req, res) => {
    await s.dossies.salvar(u(req), req.params.id, corpo(req));
    res.status(204).end();
  });
  r.post("/cartoes/:id/dossie/itens", async (req, res) => {
    await s.dossies.vincular(u(req), req.params.id, corpo(req).itemId, corpo(req).secao);
    res.status(204).end();
  });
  r.delete("/cartoes/:id/dossie/itens/:itemId", async (req, res) => {
    await s.dossies.desvincular(u(req), req.params.id, req.params.itemId, req.query.secao);
    res.status(204).end();
  });
  return r;
}
