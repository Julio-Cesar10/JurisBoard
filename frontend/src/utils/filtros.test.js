import { describe, expect, it } from "vitest";
import { COLUNA } from "../constants.js";
import { FILTRO_MEUS_CARTOES, escolherQuadro, estaAtrasado, filtrarCartoes } from "./filtros.js";
import { emDias } from "./formatacao.js";

const cartao = (extra) => ({
  id: 1,
  quadroId: 1,
  titulo: "Resumo da LEP",
  coluna: COLUNA.A_FAZER,
  prazo: null,
  responsaveis: [2],
  ...extra,
});
const base = { quadroId: 1, coluna: COLUNA.A_FAZER, usuarioId: 2 };

describe("filtrarCartoes", () => {
  const cartoes = [
    cartao({ id: 1 }),
    cartao({ id: 2, titulo: "Petição", responsaveis: [3] }),
    cartao({ id: 3, quadroId: 2 }),
    cartao({ id: 4, coluna: COLUNA.CONCLUIDO, prazo: emDias(-5) }),
    cartao({ id: 5, titulo: "Atrasada", prazo: emDias(-1) }),
    cartao({ id: 6, titulo: "Daqui a dois dias", prazo: emDias(2) }),
  ];
  const ids = (filtros) => filtrarCartoes(cartoes, { ...base, ...filtros }).map((c) => c.id);

  it("separa por quadro e coluna", () => {
    expect(ids({})).toEqual([1, 2, 5, 6]);
    expect(ids({ coluna: COLUNA.CONCLUIDO })).toEqual([4]);
  });
  it("filtra por responsável e por 'meus cartões'", () => {
    expect(ids({ responsavel: 3 })).toEqual([2]);
    expect(ids({ responsavel: FILTRO_MEUS_CARTOES })).toEqual([1, 5, 6]);
  });
  it("busca no título sem diferenciar maiúsculas", () => {
    expect(ids({ busca: "  petição " })).toEqual([2]);
  });
  it("filtra por prazo e ignora cartões concluídos", () => {
    expect(ids({ prazo: "atrasados" })).toEqual([5]);
    expect(ids({ prazo: "semana" })).toEqual([5, 6]);
    expect(ids({ coluna: COLUNA.CONCLUIDO, prazo: "atrasados" })).toEqual([]);
  });
});

describe("quadro e atraso", () => {
  it("usa o quadro escolhido ou cai no primeiro ativo", () => {
    const quadros = [
      { id: 1, arquivado: true },
      { id: 2, arquivado: false },
      { id: 3, arquivado: false },
    ];
    expect(escolherQuadro(quadros, 3)).toBe(3);
    expect(escolherQuadro(quadros, 1)).toBe(2);
    expect(escolherQuadro([], null)).toBeUndefined();
  });
  it("marca como atrasado só o que venceu e não foi concluído", () => {
    expect(estaAtrasado(cartao({ prazo: emDias(-1) }))).toBe(true);
    expect(estaAtrasado(cartao({ prazo: emDias(1) }))).toBe(false);
    expect(estaAtrasado(cartao({ prazo: emDias(-1), coluna: COLUNA.CONCLUIDO }))).toBe(false);
  });
});
