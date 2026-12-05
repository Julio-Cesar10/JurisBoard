// Erro de regra de negócio, independente de HTTP. O backend converte o tipo em status; o mock usa só a mensagem.
export const TIPO_ERRO = Object.freeze({ INVALIDO: "invalido", PROIBIDO: "proibido" });

export class ErroRegra extends Error {
  constructor(tipo, mensagem) {
    super(mensagem);
    this.tipo = tipo;
  }
}
export const invalido = (mensagem) => new ErroRegra(TIPO_ERRO.INVALIDO, mensagem);
export const proibido = (mensagem) => new ErroRegra(TIPO_ERRO.PROIBIDO, mensagem);
