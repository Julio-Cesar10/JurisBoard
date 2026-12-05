import { ErroRegra, TIPO_ERRO } from "../../../compartilhado/erros.js";
import { ErroApp } from "../utils/erros.js";

const STATUS_DA_REGRA = { [TIPO_ERRO.INVALIDO]: 400, [TIPO_ERRO.PROIBIDO]: 403 };

export function naoEncontradaApi(_req, res) {
  res.status(404).json({ erro: "Rota não encontrada." });
}

export function tratarErros(err, _req, res, _next) {
  if (err instanceof ErroRegra) return res.status(STATUS_DA_REGRA[err.tipo] ?? 400).json({ erro: err.message });
  if (err instanceof ErroApp) return res.status(err.status).json({ erro: err.message });
  if (err?.code === "LIMIT_FILE_SIZE") return res.status(413).json({ erro: "Arquivo maior que o limite permitido." });
  if (err?.name === "MulterError") return res.status(400).json({ erro: "Falha no envio do arquivo." });
  if (err?.type === "entity.too.large") return res.status(413).json({ erro: "Requisição grande demais." });
  if (err?.type === "entity.parse.failed") return res.status(400).json({ erro: "JSON inválido." });
  if (err?.code === "ER_DUP_ENTRY") return res.status(409).json({ erro: "Registro duplicado." });
  console.error(err);
  return res.status(500).json({ erro: "Erro interno do servidor." });
}
