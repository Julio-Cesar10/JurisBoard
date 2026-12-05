import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Regras e constantes do domínio ficam em ../compartilhado (usadas também pelo backend).
const compartilhado = fileURLToPath(new URL("../compartilhado", import.meta.url));

// Porta fixa (strictPort avisa se estiver ocupada). As chamadas /api vão para o backend (porta 3001).
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@compartilhado": compartilhado } },
  server: { port: 5180, strictPort: true, fs: { allow: [".."] }, proxy: { "/api": "http://localhost:3001" } },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/testes/preparar.js"],
    coverage: { provider: "v8", include: ["src/**"], exclude: ["src/main.jsx", "src/testes/**", "**/*.test.*"] },
  },
});
