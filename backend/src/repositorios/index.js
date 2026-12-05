import { usuariosRepo } from "./usuarios.js";
import { sessoesRepo } from "./sessoes.js";
import { quadrosRepo } from "./quadros.js";
import { cartoesRepo } from "./cartoes.js";
import { notificacoesRepo } from "./notificacoes.js";
import { bibliotecaRepo } from "./biblioteca.js";
import { dossiesRepo } from "./dossies.js";
import { backupRepo } from "./backup.js";

// Agrupa os repositórios sobre um executor (pool ou transação).
export const repositorios = (executor) => ({
  usuarios: usuariosRepo(executor),
  sessoes: sessoesRepo(executor),
  quadros: quadrosRepo(executor),
  cartoes: cartoesRepo(executor),
  notificacoes: notificacoesRepo(executor),
  biblioteca: bibliotecaRepo(executor),
  dossies: dossiesRepo(executor),
  backup: backupRepo(executor),
});
