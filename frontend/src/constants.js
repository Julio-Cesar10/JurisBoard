// Constantes do domínio vêm do módulo compartilhado com o backend; aqui ficam só os textos da interface.
export {
  COLUNA,
  NOMES_COLUNAS,
  NOME_ENTREGA,
  PERFIL,
  STATUS_ENTREGA,
  TIPOS_ENTREGA,
  TIPOS_SOLICITACAO,
  TIPO_PRORROGACAO,
} from "@compartilhado/constantes.js";

export const SENHA_DEMO = "123456";
export const ROTULO_PRIORIDADE = { baixa: "baixa", media: "média", alta: "alta" };
export const ROTULO_ENTREGA = { enviada: "Entrega enviada", aprovada: "Entrega aprovada", devolvida: "Devolvida" };
