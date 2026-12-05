import { Router } from "express";
import { COOKIE_SESSAO, opcoesCookie } from "../middleware/autenticar.js";
import { usuarioPublico } from "../servicos/auth.js";

export function rotasPublicas({ auth }, config) {
  const r = Router();
  r.get("/saude", (_req, res) => res.json({ ok: true }));
  r.get("/sessao", async (req, res) => {
    // null quando não há sessão (evita erro 401 no console ao abrir o site)
    const u = await auth.autenticar(req.cookies?.[COOKIE_SESSAO]);
    res.json(u ? usuarioPublico(u) : null);
  });
  r.post("/sessao", async (req, res) => {
    const { usuario, token } = await auth.entrar({ login: req.body?.login, senha: req.body?.senha, ip: req.ip });
    res.cookie(COOKIE_SESSAO, token, opcoesCookie(config));
    res.json(usuario);
  });
  r.delete("/sessao", async (req, res) => {
    const token = req.cookies?.[COOKIE_SESSAO];
    if (token) await auth.sair(token);
    res.clearCookie(COOKIE_SESSAO, { path: "/" });
    res.status(204).end();
  });
  r.post("/cadastro", async (req, res) => res.status(201).json(await auth.cadastrar(req.body ?? {})));
  return r;
}
