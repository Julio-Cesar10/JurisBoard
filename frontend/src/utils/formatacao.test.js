import { describe, expect, it } from "vitest";
import { emDias, formatarPrazo, hoje, primeiroNome } from "./formatacao.js";

describe("formatação", () => {
  it("formata o prazo como dia/mês e trata a ausência de prazo", () => {
    expect(formatarPrazo("2026-12-05")).toBe("05/12");
    expect(formatarPrazo(null)).toBe("sem prazo");
  });

  it("devolve o primeiro nome, com valor seguro para usuário desconhecido", () => {
    expect(primeiroNome({ nome: "Ana Souza" })).toBe("Ana");
    expect(primeiroNome(undefined)).toBe("?");
  });

  it("calcula datas relativas a hoje", () => {
    expect(emDias(0)).toBe(hoje());
    expect(emDias(1) > hoje()).toBe(true);
    expect(emDias(-1) < hoje()).toBe(true);
  });
});
