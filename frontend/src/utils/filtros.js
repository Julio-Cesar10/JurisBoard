import { estaFinalizado } from "@compartilhado/regras.js";
import { emDias, hoje } from "./formatacao.js";

export const FILTRO_MEUS_CARTOES = -1;
const DIAS_PROXIMOS = 7;

// Quadro exibido: o escolhido, se ainda existir e não estiver arquivado; senão o primeiro disponível.
export function escolherQuadro(quadros, quadroId) {
  const ativos = quadros.filter((q) => !q.arquivado);
  return ativos.some((q) => q.id === quadroId) ? quadroId : ativos[0]?.id;
}

export const estaAtrasado = (cartao) => Boolean(cartao.prazo) && cartao.prazo <= hoje() && !estaFinalizado(cartao);

const doResponsavel = (cartao, responsavel, usuarioId) =>
  !responsavel || cartao.responsaveis.includes(responsavel === FILTRO_MEUS_CARTOES ? usuarioId : responsavel);

const dentroDoPrazo = (cartao, filtro) => {
  if (!filtro) return true;
  if (!cartao.prazo || estaFinalizado(cartao)) return false;
  return cartao.prazo <= (filtro === "atrasados" ? hoje() : emDias(DIAS_PROXIMOS));
};

export function filtrarCartoes(cartoes, { quadroId, coluna, responsavel = 0, busca = "", prazo = "", usuarioId }) {
  const termo = busca.trim().toLowerCase();
  return cartoes.filter(
    (c) =>
      c.quadroId === quadroId &&
      c.coluna === coluna &&
      doResponsavel(c, responsavel, usuarioId) &&
      (!termo || c.titulo.toLowerCase().includes(termo)) &&
      dentroDoPrazo(c, prazo),
  );
}
