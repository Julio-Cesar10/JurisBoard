export class ErroApp extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}
export const invalido = (m) => new ErroApp(400, m);
export const naoAutenticado = (m = "Faça login para continuar.") => new ErroApp(401, m);
export const proibido = (m = "Você não tem permissão para fazer isso.") => new ErroApp(403, m);
export const naoEncontrado = (m = "Não encontrado.") => new ErroApp(404, m);
export const conflito = (m) => new ErroApp(409, m);
export const muitasTentativas = (m) => new ErroApp(429, m);
