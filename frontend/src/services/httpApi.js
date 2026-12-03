// Cliente da API REST do backend (ver docs/API.md). Mesmos métodos do mockApi.
// Sessão por cookie httpOnly: o navegador envia o cookie automaticamente.
async function chamar(metodo, url, corpo) {
  const ehForm = corpo instanceof FormData;
  const r = await fetch("/api" + url, {
    method: metodo, credentials: "include",
    headers: corpo && !ehForm ? { "Content-Type": "application/json" } : undefined,
    body: corpo ? (ehForm ? corpo : JSON.stringify(corpo)) : undefined,
  });
  const dados = r.status === 204 ? null : await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(dados?.erro || "Erro ao comunicar com o servidor.");
  return dados;
}
export const httpApi = {
  modo: "http",
  usuariosDemo: async () => [],
  entrar: ({ login, senha }) => chamar("POST", "/sessao", { login, senha }),
  sair: () => chamar("DELETE", "/sessao"),
  carregar: () => chamar("GET", "/carga"),
  criarCartao: (d) => chamar("POST", "/cartoes", d),
  moverCartao: (id, coluna) => chamar("PATCH", `/cartoes/${id}/mover`, { coluna }),
  excluirCartao: (id) => chamar("DELETE", `/cartoes/${id}`),
  enviarEntrega: (id, { link, texto, arquivo }) => {
    const f = new FormData(); f.append("link", link ?? ""); f.append("texto", texto ?? ""); if (arquivo) f.append("arquivo", arquivo);
    return chamar("POST", `/cartoes/${id}/entrega`, f);
  },
  revisarEntrega: (id, d) => chamar("POST", `/cartoes/${id}/entrega/revisao`, d),
  abrirSolicitacao: (id, d) => chamar("POST", `/cartoes/${id}/solicitacoes`, d),
  responderSolicitacao: (id, sid, d) => chamar("POST", `/cartoes/${id}/solicitacoes/${sid}/resposta`, d),
  comentar: (id, texto) => chamar("POST", `/cartoes/${id}/comentarios`, { texto }),
  marcarLida: (id) => chamar("POST", `/notificacoes/${id}/lida`),
  reiniciar: async () => {},
};
