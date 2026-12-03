// Ponto único de acesso aos dados. As telas só importam `api` daqui.
// Para ligar o backend: VITE_API=http no arquivo .env
import { mockApi } from "./mockApi.js";
import { httpApi } from "./httpApi.js";
export const MODO = import.meta.env.VITE_API === "http" ? "http" : "mock";
export const api = MODO === "http" ? httpApi : mockApi;
