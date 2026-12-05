import crypto from "node:crypto";
import multer from "multer";

// Um arquivo por envio, gravado com nome aleatório na pasta de dados; limite configurável (padrão 100 MB, RNF10).
export function criarUpload(config, armazenamento) {
  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, armazenamento.diretorio),
    filename: (_req, _file, cb) => cb(null, crypto.randomBytes(16).toString("hex")),
  });
  return multer({ storage, limits: { fileSize: config.limiteUploadMb * 1024 * 1024, files: 1, fields: 10 } }).single(
    "arquivo",
  );
}
