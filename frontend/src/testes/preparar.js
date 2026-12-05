import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

// Cada teste começa com a demonstração limpa e com alert/confirm simulados (o jsdom não os implementa).
beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("alert", vi.fn());
  vi.stubGlobal(
    "confirm",
    vi.fn(() => true),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
