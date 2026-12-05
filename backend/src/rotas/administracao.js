import { Router } from "express";

export function rotasAdministracao(s) {
  const r = Router();
  const u = (req) => req.usuario,
    corpo = (req) => req.body ?? {};
  r.post("/usuarios", async (req, res) => res.status(201).json(await s.usuarios.criar(u(req), corpo(req))));
  r.post("/usuarios/:id/alternar-ativo", async (req, res) => {
    await s.usuarios.alternarAtivo(u(req), req.params.id);
    res.status(204).end();
  });
  r.post("/usuarios/:id/aprovar", async (req, res) => {
    await s.usuarios.aprovar(u(req), req.params.id);
    res.status(204).end();
  });
  r.delete("/usuarios/:id/cadastro", async (req, res) => {
    await s.usuarios.recusar(u(req), req.params.id);
    res.status(204).end();
  });
  r.post("/usuarios/:id/senha", async (req, res) => {
    await s.usuarios.redefinirSenha(u(req), req.params.id, corpo(req).senha);
    res.status(204).end();
  });
  r.post("/quadros", async (req, res) => res.status(201).json(await s.quadros.criar(u(req), corpo(req))));
  r.patch("/quadros/:id", async (req, res) => {
    await s.quadros.atualizar(u(req), req.params.id, corpo(req));
    res.status(204).end();
  });
  return r;
}
