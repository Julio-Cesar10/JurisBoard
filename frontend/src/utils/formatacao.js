const ISO_DIA = 10; // "AAAA-MM-DD"
const MS_POR_DIA = 86_400_000;

export const hoje = () => new Date().toISOString().slice(0, ISO_DIA);
export const emDias = (dias) => new Date(Date.now() + dias * MS_POR_DIA).toISOString().slice(0, ISO_DIA);

// "2026-12-05" -> "05/12"
export const formatarPrazo = (iso) => (iso ? iso.split("-").reverse().slice(0, 2).join("/") : "sem prazo");
export const formatarData = (iso) => new Date(iso).toLocaleDateString("pt-BR");
export const primeiroNome = (usuario) => (usuario?.nome ?? "?").split(" ")[0];
