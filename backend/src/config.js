import "dotenv/config";
import path from "node:path";

const num = (v, padrao) => (v === undefined || v === "" ? padrao : Number(v));
const bool = (v, padrao) =>
  v === undefined || v === "" ? padrao : ["1", "true", "sim"].includes(String(v).toLowerCase());
const e = process.env;

export const config = {
  porta: num(e.PORT, 3001),
  banco: {
    host: e.DB_HOST ?? "localhost",
    porta: num(e.DB_PORT, 3306),
    usuario: e.DB_USER ?? "root",
    senha: e.DB_PASSWORD ?? "",
    nome: e.DB_NAME ?? "jurisboard",
  },
  sessaoDias: num(e.SESSAO_DIAS, 7),
  cookieSeguro: bool(e.COOKIE_SECURE, false),
  confiarProxy: bool(e.CONFIAR_PROXY, false),
  origensPermitidas: (e.ORIGENS_PERMITIDAS ?? "http://localhost:5180,http://localhost:5173")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
  maxTentativasLogin: num(e.MAX_TENTATIVAS_LOGIN, 5),
  janelaLoginMin: num(e.JANELA_LOGIN_MIN, 15),
  armazenamento: path.resolve(e.STORAGE_DIR ?? "./storage"),
  limiteUploadMb: num(e.LIMITE_UPLOAD_MB, 100),
  frontendDist: path.resolve(e.FRONTEND_DIST ?? "../frontend/dist"),
  fusoHorario: e.TZ_APP ?? "America/Fortaleza",
  bcryptCusto: num(e.BCRYPT_CUSTO, 10),
};
