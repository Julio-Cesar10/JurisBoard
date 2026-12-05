import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  planejarConclusao,
  podeAtuar,
  validarEnvioEntrega,
  validarMovimento,
  validarRevisao,
} from "../../compartilhado/regras.js";
import * as v from "../src/utils/validacao.js";
import { hojeLocal, paraIso } from "../src/utils/datas.js";

const bolsista = { id: 1, perfil: "bolsista" },
  ana = { id: 2, perfil: "projetista" },
  bruno = { id: 3, perfil: "projetista" },
  leitor = { id: 4, perfil: "leitor" };
const cartao = (extra = {}) => ({ id: 10, responsaveis: [2], exigencias: [], entrega: null, ...extra });
const obrig = [{ tipo: "arquivo", obrigatoria: true }];

describe("RN01 · permissões por perfil", () => {
  it("bolsista atua em tudo; projetista só no que é seu; leitor em nada", () => {
    assert.equal(podeAtuar(bolsista, cartao()), true);
    assert.equal(podeAtuar(ana, cartao()), true);
    assert.equal(podeAtuar(bruno, cartao()), false);
    assert.equal(podeAtuar(leitor, cartao()), false);
  });
  it("projetista move o próprio cartão, mas não o dos outros nem para Concluído", () => {
    assert.doesNotThrow(() => validarMovimento(ana, cartao(), false));
    assert.throws(() => validarMovimento(bruno, cartao(), false), /atribuídos a você/);
    assert.throws(() => validarMovimento(ana, cartao(), true), /Somente o bolsista/);
    assert.doesNotThrow(() => validarMovimento(bolsista, cartao(), true));
    assert.throws(() => validarMovimento(leitor, cartao(), false), /apenas consulta/);
  });
});

describe("RN03 · conclusão da tarefa", () => {
  it("sem exigência obrigatória, finaliza direto", () =>
    assert.deepEqual(planejarConclusao(cartao()), { aprovarEntrega: false }));
  it("exigência opcional não bloqueia", () =>
    assert.doesNotThrow(() => planejarConclusao(cartao({ exigencias: [{ tipo: "link", obrigatoria: false }] }))));
  it("exigência obrigatória sem entrega bloqueia e explica", () =>
    assert.throws(
      () => planejarConclusao(cartao({ exigencias: obrig })),
      /não enviou a entrega obrigatória \(arquivo\)/,
    ));
  it("entrega devolvida bloqueia", () =>
    assert.throws(
      () => planejarConclusao(cartao({ exigencias: obrig, entrega: { status: "devolvida" } })),
      /devolvida/,
    ));
  it("entrega enviada permite finalizar e pede aprovação automática", () =>
    assert.deepEqual(planejarConclusao(cartao({ exigencias: obrig, entrega: { status: "enviada" } })), {
      aprovarEntrega: true,
    }));
  it("entrega já aprovada permite finalizar sem reaprovar", () =>
    assert.deepEqual(planejarConclusao(cartao({ exigencias: obrig, entrega: { status: "aprovada" } })), {
      aprovarEntrega: false,
    }));
});

describe("RF08/RF09 · entrega e revisão", () => {
  it("exige o que é obrigatório", () => {
    const c = cartao({
      exigencias: [
        { tipo: "arquivo", obrigatoria: true },
        { tipo: "link", obrigatoria: false },
      ],
    });
    assert.throws(() => validarEnvioEntrega(c, { link: "", texto: "", temArquivo: false }), /Falta enviar: arquivo/);
    assert.doesNotThrow(() => validarEnvioEntrega(c, { link: "", texto: "", temArquivo: true }));
  });
  it("cartão sem exigência não recebe entrega; entrega aprovada não é reenviada", () => {
    assert.throws(
      () => validarEnvioEntrega(cartao(), { link: "", texto: "x", temArquivo: false }),
      /não exige entrega/,
    );
    assert.throws(
      () => validarEnvioEntrega(cartao({ exigencias: obrig, entrega: { status: "aprovada" } }), { temArquivo: true }),
      /já foi aprovada/,
    );
  });
  it("só revisa entrega enviada", () => {
    assert.throws(() => validarRevisao(cartao()), /Não há entrega/);
    assert.doesNotThrow(() => validarRevisao(cartao({ entrega: { status: "enviada" } })));
  });
});

describe("validações e datas", () => {
  it("login, senha e datas", () => {
    assert.equal(v.login("ana.silva"), "ana.silva");
    assert.throws(() => v.login("a b"), /Usuário/);
    assert.throws(() => v.senha("123"), /6 caracteres/);
    assert.throws(() => v.senha("x".repeat(80)), /72/);
    assert.equal(v.dataISO("2026-12-05"), "2026-12-05");
    assert.equal(v.dataISO(""), null);
    assert.throws(() => v.dataISO("2026-02-31"), /inválida/);
  });
  it("links precisam ser https", () => {
    assert.equal(v.link("https://stj.jus.br"), "https://stj.jus.br");
    assert.throws(() => v.link("javascript:alert(1)"), /https/);
    assert.throws(() => v.link("http://exemplo.com"), /https/);
  });
  it("hoje no fuso do projeto e conversão para ISO", () => {
    assert.equal(hojeLocal("America/Fortaleza", new Date("2026-12-05T01:30:00Z")), "2026-12-04"); // 22h30 do dia 4 em Fortaleza
    assert.equal(paraIso("2026-12-05 10:00:00"), "2026-12-05T10:00:00Z");
  });
});
