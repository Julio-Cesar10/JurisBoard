// Datas: o banco guarda UTC; "hoje" é calculado no fuso do projeto (padrão America/Fortaleza).
export const hojeLocal = (fuso, agora = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: fuso }).format(agora);
export const paraSql = (d) => d.toISOString().slice(0, 19).replace("T", " ");
export const paraIso = (s) => (s ? `${String(s).replace(" ", "T")}Z` : null);
export const somarMinutos = (d, min) => new Date(d.getTime() + min * 60_000);
export const somarDias = (d, dias) => new Date(d.getTime() + dias * 86_400_000);
