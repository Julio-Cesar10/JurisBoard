import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import App from "./App.jsx";

const entrarComo = async (nome) => {
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: new RegExp(`^${nome} ·`) }));
  await screen.findByText("Resumo sobre progressão de regime");
};
const abrirCartao = async (titulo) => {
  fireEvent.click(screen.getByText(titulo));
  return screen.findByRole("heading", { level: 2, name: titulo });
};

describe("interface: bolsista", () => {
  it("vê o botão de nova tarefa e pode finalizar um cartão", async () => {
    await entrarComo("Julio");
    expect(screen.getAllByRole("button", { name: /Nova tarefa/ }).length).toBeGreaterThan(0);
    await abrirCartao("Organizar a pasta de modelos do projeto");
    fireEvent.click(screen.getByRole("button", { name: /Finalizar tarefa/ }));
    expect(await screen.findByText("✔ Tarefa finalizada")).toBeTruthy();
  });

  it("recebe a explicação quando a entrega obrigatória ainda não foi enviada", async () => {
    await entrarComo("Julio");
    await abrirCartao("Modelo de petição de remição de pena");
    fireEvent.click(screen.getByRole("button", { name: /Finalizar tarefa/ }));
    await vi.waitFor(() => expect(alert).toHaveBeenCalledWith(expect.stringContaining("não enviou a entrega")));
  });
});

describe("interface: projetista", () => {
  it("não vê a criação de tarefas e só arrasta os cartões atribuídos a ele", async () => {
    await entrarComo("Ana");
    expect(screen.queryByRole("button", { name: /Nova tarefa/ })).toBeNull();
    const dela = screen.getByText("Resumo sobre progressão de regime").closest("article");
    const deOutro = screen.getByText("Modelo de petição de remição de pena").closest("article");
    expect(dela.getAttribute("draggable")).toBe("true");
    expect(deOutro.getAttribute("draggable")).toBe("false");
  });

  it("vê cartão alheio somente para leitura, sem comentar nem finalizar", async () => {
    await entrarComo("Ana");
    await abrirCartao("Modelo de petição de remição de pena");
    expect(screen.getByText(/somente leitura/)).toBeTruthy();
    expect(screen.queryByPlaceholderText("Escrever comentário")).toBeNull();
    expect(screen.queryByRole("button", { name: /Finalizar tarefa/ })).toBeNull();
  });

  it("no próprio cartão marca o checklist e comenta, mas não finaliza", async () => {
    await entrarComo("Ana");
    const janela = within(
      await abrirCartao("Resumo sobre progressão de regime").then(() => document.querySelector(".modal")),
    );
    fireEvent.click(janela.getByLabelText("Redigir o resumo (2 páginas)"));
    await vi.waitFor(() => expect(janela.getByText(/O que deve ser feito \(2\/3\)/)).toBeTruthy());
    expect(janela.getByPlaceholderText("Escrever comentário")).toBeTruthy();
    expect(janela.queryByRole("button", { name: /Finalizar tarefa/ })).toBeNull();
  });
});

describe("interface: login e cadastro", () => {
  it("recusa cadastro com senhas diferentes", async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: "Criar conta" }));
    fireEvent.change(screen.getByPlaceholderText("Nome completo"), { target: { value: "Dani" } });
    fireEvent.change(screen.getByPlaceholderText(/Usuário/), { target: { value: "dani" } });
    fireEvent.change(screen.getByPlaceholderText(/Senha \(mín/), { target: { value: "abc123" } });
    fireEvent.change(screen.getByPlaceholderText("Repita a senha"), { target: { value: "outra" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar cadastro" }));
    expect(alert).toHaveBeenCalledWith("As senhas não conferem.");
  });

  it("cadastro válido avisa que depende da aprovação do bolsista", async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: "Criar conta" }));
    fireEvent.change(screen.getByPlaceholderText("Nome completo"), { target: { value: "Dani Souza" } });
    fireEvent.change(screen.getByPlaceholderText(/Usuário/), { target: { value: "dani" } });
    fireEvent.change(screen.getByPlaceholderText(/Senha \(mín/), { target: { value: "abc123" } });
    fireEvent.change(screen.getByPlaceholderText("Repita a senha"), { target: { value: "abc123" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar cadastro" }));
    expect(await screen.findByText(/Aguarde a aprovação do bolsista/)).toBeTruthy();
  });
});
