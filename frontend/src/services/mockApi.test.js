import { beforeEach, describe, expect, it, vi } from "vitest";
import { SENHA_DEMO } from "../constants.js";
import { mockApi as api } from "./mockApi.js";

const entrarComo = (login) => api.entrar({ login, senha: SENHA_DEMO });
const cartao = async (id) => (await api.carregar()).cartoes.find((c) => c.id === id);

describe("demonstração: autenticação e cadastro", () => {
  it("recusa senha errada e não vaza o hash", async () => {
    await expect(api.entrar({ login: "ana", senha: "x" })).rejects.toThrow("incorretos");
    expect(await entrarComo("ana")).not.toHaveProperty("senhaHash");
  });

  it("cadastro fica pendente até o bolsista aprovar", async () => {
    await api.cadastrar({ nome: "Dani Souza", login: "dani", senha: "abc123" });
    await expect(api.entrar({ login: "dani", senha: "abc123" })).rejects.toThrow("aprovação");
    await expect(api.cadastrar({ nome: "Outra", login: "DANI", senha: "abc123" })).rejects.toThrow("já existe");

    await entrarComo("julio");
    const { usuarios } = await api.carregar();
    await api.aprovarCadastro(usuarios.find((u) => u.login === "dani").id);
    expect((await api.entrar({ login: "dani", senha: "abc123" })).perfil).toBe("projetista");
  });
});

describe("demonstração: regras de permissão e conclusão", () => {
  beforeEach(async () => entrarComo("bruno")); // Bruno não é responsável pelos cartões 1 e 4

  it("projetista não comenta nem move cartão de outro", async () => {
    await expect(api.comentar(1, "oi")).rejects.toThrow("responsáveis comentam");
    await expect(api.moverCartao(1, 2)).rejects.toThrow("atribuídos a você");
  });

  it("só o bolsista finaliza; sem entrega obrigatória a finalização é recusada", async () => {
    await expect(api.finalizarCartao(2)).rejects.toThrow("Somente o bolsista");
    await entrarComo("julio");
    await expect(api.finalizarCartao(2)).rejects.toThrow("não enviou a entrega");
  });

  it("com anexo enviado, finalizar aprova a entrega e conclui", async () => {
    await expect(api.enviarEntrega(2, {})).rejects.toThrow("Falta enviar: arquivo");
    await api.enviarEntrega(2, { arquivo: { name: "peticao.pdf" } });
    expect((await cartao(2)).entrega.status).toBe("enviada");

    await entrarComo("julio");
    await api.moverCartao(2, 3);
    const concluido = await cartao(2);
    expect(concluido.coluna).toBe(3);
    expect(concluido.entrega.status).toBe("aprovada");
  });

  it("entrega devolvida volta ao andamento e bloqueia a finalização", async () => {
    await api.enviarEntrega(2, { arquivo: { name: "v1.pdf" } });
    await entrarComo("julio");
    await api.revisarEntrega(2, { aprovar: false, comentario: "Cite a lei" });
    expect((await cartao(2)).coluna).toBe(1);
    await expect(api.finalizarCartao(2)).rejects.toThrow("devolvida");
  });
});

describe("demonstração: persistência", () => {
  it("segue funcionando se o localStorage falhar (usa a memória)", async () => {
    const avisos = vi.spyOn(console, "warn").mockImplementation(() => {});
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw new Error("bloqueado");
    };
    try {
      await entrarComo("julio");
      await api.criarQuadro({ nome: "2027.1", participantes: [] });
      expect((await api.carregar()).quadros.some((q) => q.nome === "2027.1")).toBe(true);
    } finally {
      Storage.prototype.setItem = original;
      avisos.mockRestore();
      await api.reiniciar(); // volta a usar o localStorage nos próximos testes
    }
  });
});
