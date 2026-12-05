import { proibido } from "../utils/erros.js";

// Defesa extra contra CSRF: requisições que alteram dados só valem se vierem do próprio site ou de uma origem permitida.
export const verificarOrigem = (config) => {
  const permitidas = new Set(config.origensPermitidas);
  return (req, _res, next) => {
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
    const origem = req.get("origin");
    if (!origem || origem === `${req.protocol}://${req.get("host")}` || permitidas.has(origem)) return next();
    throw proibido("Origem não permitida.");
  };
};
