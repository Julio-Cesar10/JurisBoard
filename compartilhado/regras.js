// Regras de negócio puras (sem banco, sem HTTP, sem tela). Usadas pelo backend e pelo modo demonstração do front-end.
// Trabalham sobre o cartão no formato da API: { coluna, responsaveis: [ids], exigencias: [{tipo, obrigatoria}], entrega | null }.
import { COLUNA, NOME_ENTREGA, PERFIL, STATUS_ENTREGA } from "./constantes.js";
import { invalido, proibido } from "./erros.js";

export const ehBolsista = (usuario) => usuario.perfil === PERFIL.BOLSISTA;
export const ehProjetista = (usuario) => usuario.perfil === PERFIL.PROJETISTA;
export const ehResponsavel = (usuario, cartao) => cartao.responsaveis.includes(usuario.id);
export const estaFinalizado = (cartao) => cartao.coluna === COLUNA.CONCLUIDO;

// RN01: o bolsista atua em tudo; o projetista só nos cartões atribuídos a ele; o leitor só consulta.
export const podeAtuar = (usuario, cartao) =>
  ehBolsista(usuario) || (ehProjetista(usuario) && ehResponsavel(usuario, cartao));

export function exigirBolsista(usuario) {
  if (!ehBolsista(usuario)) throw proibido("Somente o bolsista pode fazer isso.");
}

export function exigirNaoLeitor(usuario) {
  if (usuario.perfil === PERFIL.LEITOR) throw proibido("O leitor apenas consulta.");
}

export function exigirAtuar(usuario, cartao, mensagem = "Você só pode atuar nos cartões atribuídos a você.") {
  if (!podeAtuar(usuario, cartao)) throw proibido(mensagem);
}

// RN01/RN02: o projetista move os próprios cartões, exceto para Concluído; só o bolsista conclui.
export function validarMovimento(usuario, cartao, destinoEhConclusao) {
  exigirNaoLeitor(usuario);
  if (!ehBolsista(usuario) && !ehResponsavel(usuario, cartao)) {
    throw proibido("Você só pode mover cartões atribuídos a você.");
  }
  if (destinoEhConclusao) exigirBolsista(usuario);
}

// RN03 (revisada): concluir exige a entrega obrigatória ENVIADA; finalizar aprova a entrega enviada.
export function planejarConclusao(cartao) {
  const obrigatorias = cartao.exigencias.filter((e) => e.obrigatoria);
  if (obrigatorias.length === 0) return { aprovarEntrega: false };

  const nomes = obrigatorias.map((e) => NOME_ENTREGA[e.tipo]).join(", ");
  if (!cartao.entrega) {
    throw invalido(`Não é possível finalizar: o projetista ainda não enviou a entrega obrigatória (${nomes}).`);
  }
  if (cartao.entrega.status === STATUS_ENTREGA.DEVOLVIDA) {
    throw invalido("Não é possível finalizar: a entrega foi devolvida e ainda não foi reenviada.");
  }
  return { aprovarEntrega: cartao.entrega.status === STATUS_ENTREGA.ENVIADA };
}

// RF08: confere se o envio atende às exigências obrigatórias.
export function validarEnvioEntrega(cartao, { link, texto, temArquivo }) {
  if (cartao.entrega?.status === STATUS_ENTREGA.APROVADA) throw invalido("A entrega já foi aprovada.");
  if (cartao.exigencias.length === 0) throw invalido("Este cartão não exige entrega.");

  const faltando = cartao.exigencias.filter((e) => e.obrigatoria && !foiInformado(e.tipo, { link, texto, temArquivo }));
  if (faltando.length) throw invalido(`Falta enviar: ${faltando.map((e) => NOME_ENTREGA[e.tipo]).join(", ")}.`);
}

const foiInformado = (tipo, { link, texto, temArquivo }) =>
  ({ arquivo: temArquivo, link: !!link, texto: !!texto })[tipo];

export function validarRevisao(cartao) {
  if (cartao.entrega?.status !== STATUS_ENTREGA.ENVIADA) throw invalido("Não há entrega para revisar.");
}
