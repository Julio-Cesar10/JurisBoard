import fs from "node:fs";
import path from "node:path";
import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { criarArmazenamento } from "./infra/armazenamento.js";
import { autenticar } from "./middleware/autenticar.js";
import { naoEncontradaApi, tratarErros } from "./middleware/erros.js";
import { verificarOrigem } from "./middleware/origem.js";
import { criarUpload } from "./middleware/upload.js";
import { servicoAnexos } from "./servicos/anexos.js";
import { servicoAuth } from "./servicos/auth.js";
import { servicoBackup } from "./servicos/backup.js";
import { servicoBiblioteca } from "./servicos/biblioteca.js";
import { servicoCarga } from "./servicos/carga.js";
import { servicoCartoes } from "./servicos/cartoes.js";
import { servicoDossies } from "./servicos/dossies.js";
import { servicoEntregas } from "./servicos/entregas.js";
import { servicoQuadros } from "./servicos/quadros.js";
import { servicoSolicitacoes } from "./servicos/solicitacoes.js";
import { servicoUsuarios } from "./servicos/usuarios.js";
import { rotasAdministracao } from "./rotas/administracao.js";
import { rotasBackup } from "./rotas/backup.js";
import { rotasCartoes } from "./rotas/cartoes.js";
import { rotasConsulta } from "./rotas/consulta.js";
import { rotasPublicas } from "./rotas/publicas.js";

// Composição: monta as camadas (rotas -> serviços -> repositórios) com as dependências injetadas.
export function criarApp({ db, config }) {
  const armazenamento = criarArmazenamento(config.armazenamento);
  const ctx = { db, config, armazenamento };
  const s = {
    auth: servicoAuth(ctx),
    usuarios: servicoUsuarios(ctx),
    quadros: servicoQuadros(ctx),
    cartoes: servicoCartoes(ctx),
    entregas: servicoEntregas(ctx),
    solicitacoes: servicoSolicitacoes(ctx),
    dossies: servicoDossies(ctx),
    biblioteca: servicoBiblioteca(ctx),
    carga: servicoCarga(ctx),
    anexos: servicoAnexos(ctx),
    backup: servicoBackup(ctx),
  };
  const exigirSessao = autenticar(s.auth);

  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", config.confiarProxy);
  app.use(
    helmet({
      contentSecurityPolicy: { useDefaults: true, directives: { "upgrade-insecure-requests": null } }, // permite uso em rede interna sem HTTPS
      strictTransportSecurity: config.cookieSeguro, // HSTS só quando houver HTTPS
    }),
  );
  app.use(cookieParser());
  app.use("/api", verificarOrigem(config));
  app.use("/api/backup", express.json({ limit: "60mb" }), exigirSessao, rotasBackup(s)); // corpo grande só aqui
  app.use("/api", express.json({ limit: "1mb" }));
  app.use("/api", rotasPublicas(s, config));
  app.use(
    "/api",
    exigirSessao,
    rotasConsulta(s),
    rotasCartoes(s, criarUpload(config, armazenamento), armazenamento),
    rotasAdministracao(s),
  );
  app.use("/api", naoEncontradaApi);

  if (fs.existsSync(path.join(config.frontendDist, "index.html"))) {
    // implantação em um único servidor
    app.use(express.static(config.frontendDist));
    app.use((req, res, next) =>
      req.method === "GET" ? res.sendFile(path.join(config.frontendDist, "index.html")) : next(),
    );
  }
  app.use(tratarErros);
  return app;
}
