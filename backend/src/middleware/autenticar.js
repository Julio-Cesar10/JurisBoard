import { naoAutenticado } from "../utils/erros.js";

export const COOKIE_SESSAO = "jb_sessao";
export const opcoesCookie = (config) => ({
  httpOnly: true,
  sameSite: "lax",
  secure: config.cookieSeguro,
  path: "/",
  maxAge: config.sessaoDias * 86_400_000,
});

// Exige sessão válida; coloca o usuário em req.usuario. A autorização por perfil fica nas regras de negócio (servicos/).
export const autenticar = (auth) => async (req, _res, next) => {
  const usuario = await auth.autenticar(req.cookies?.[COOKIE_SESSAO]);
  if (!usuario) throw naoAutenticado();
  req.usuario = usuario;
  next();
};
