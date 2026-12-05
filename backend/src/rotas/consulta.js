import { Router } from "express";
import { ErroApp } from "../utils/erros.js";

// Carga da interface, notificações, biblioteca e download de anexos.
export function rotasConsulta(s) {
  const r = Router();
  const u = (req) => req.usuario,
    corpo = (req) => req.body ?? {};
  r.get("/carga", async (req, res) => res.json(await s.carga.carregar(u(req))));
  r.post("/notificacoes/:id/lida", async (req, res) => {
    await s.carga.marcarLida(u(req), req.params.id);
    res.status(204).end();
  });

  r.post("/biblioteca", async (req, res) => res.status(201).json(await s.biblioteca.salvarItem(u(req), corpo(req))));
  r.put("/biblioteca/:id", async (req, res) =>
    res.json(await s.biblioteca.salvarItem(u(req), corpo(req), req.params.id)),
  );
  r.post("/biblioteca/:id/favorito", async (req, res) => {
    await s.biblioteca.alternarFavorito(u(req), req.params.id);
    res.status(204).end();
  });
  r.post("/biblioteca/:id/notas", async (req, res) => {
    await s.biblioteca.adicionarNota(u(req), req.params.id, corpo(req).texto);
    res.status(204).end();
  });

  // RNF10: sempre como download (nunca abre HTML/SVG no navegador) e só para usuários autenticados com acesso ao quadro.
  r.get("/anexos/:id", async (req, res, next) => {
    const a = await s.anexos.obter(u(req), req.params.id);
    res.attachment(a.nome);
    res.type("application/octet-stream");
    res.sendFile(a.caminho, (erro) => {
      if (erro) next(new ErroApp(404, "Arquivo não encontrado no servidor."));
    });
  });
  return r;
}
