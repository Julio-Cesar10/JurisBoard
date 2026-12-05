// Cliente da API REST do backend (ver docs/API.md). Mesmos métodos do mockApi.
// Sessão por cookie httpOnly: o navegador envia o cookie automaticamente.
async function chamar(metodo, url, corpo) {
  const ehForm = corpo instanceof FormData;
  const r = await fetch("/api" + url, {
    method: metodo,
    credentials: "include",
    headers: corpo && !ehForm ? { "Content-Type": "application/json" } : undefined,
    body: corpo ? (ehForm ? corpo : JSON.stringify(corpo)) : undefined,
  });
  const dados = r.status === 204 ? null : await r.json().catch(() => ({}));
  if (!r.ok) {
    const erro = new Error(dados?.erro || "Erro ao comunicar com o servidor.");
    erro.status = r.status;
    throw erro;
  }
  return dados;
}
export const httpApi = {
  modo: "http",
  usuariosDemo: async () => [],
  entrar: ({ login, senha }) => chamar("POST", "/sessao", { login, senha }),
  sessao: () => chamar("GET", "/sessao"),
  sair: () => chamar("DELETE", "/sessao"),
  carregar: () => chamar("GET", "/carga"),
  criarCartao: (d) => chamar("POST", "/cartoes", d),
  moverCartao: (id, coluna) => chamar("PATCH", `/cartoes/${id}/mover`, { coluna }),
  excluirCartao: (id) => chamar("DELETE", `/cartoes/${id}`),
  enviarEntrega: (id, { link, texto, arquivo }) => {
    const f = new FormData();
    f.append("link", link ?? "");
    f.append("texto", texto ?? "");
    if (arquivo) f.append("arquivo", arquivo);
    return chamar("POST", `/cartoes/${id}/entrega`, f);
  },
  revisarEntrega: (id, d) => chamar("POST", `/cartoes/${id}/entrega/revisao`, d),
  abrirSolicitacao: (id, d) => chamar("POST", `/cartoes/${id}/solicitacoes`, d),
  responderSolicitacao: (id, sid, d) => chamar("POST", `/cartoes/${id}/solicitacoes/${sid}/resposta`, d),
  comentar: (id, texto) => chamar("POST", `/cartoes/${id}/comentarios`, { texto }),
  marcarLida: (id) => chamar("POST", `/notificacoes/${id}/lida`),
  criarQuadro: (d) => chamar("POST", "/quadros", d),
  renomearQuadro: (id, nome) => chamar("PATCH", `/quadros/${id}`, { nome }),
  arquivarQuadro: (id, arquivado) => chamar("PATCH", `/quadros/${id}`, { arquivado }),
  criarUsuario: (d) => chamar("POST", "/usuarios", d),
  alternarAtivo: (id) => chamar("POST", `/usuarios/${id}/alternar-ativo`),
  salvarItem: (d) => (d.id ? chamar("PUT", `/biblioteca/${d.id}`, d) : chamar("POST", "/biblioteca", d)),
  alternarFavorito: (id) => chamar("POST", `/biblioteca/${id}/favorito`),
  adicionarNota: (id, texto) => chamar("POST", `/biblioteca/${id}/notas`, { texto }),
  salvarDossie: (cid, d) => chamar("PUT", `/cartoes/${cid}/dossie`, d),
  vincularItem: (cid, itemId, secao) => chamar("POST", `/cartoes/${cid}/dossie/itens`, { itemId, secao }),
  desvincularItem: (cid, itemId, secao) => chamar("DELETE", `/cartoes/${cid}/dossie/itens/${itemId}?secao=${secao}`),
  exportar: async () => {
    const r = await fetch("/api/backup", { credentials: "include" });
    if (!r.ok) throw new Error("Não foi possível gerar o backup.");
    return r.text();
  },
  importar: (texto) => chamar("POST", "/backup", JSON.parse(texto)),
  cadastrar: (d) => chamar("POST", "/cadastro", d),
  finalizarCartao: (id) => chamar("POST", `/cartoes/${id}/finalizar`),
  alternarItem: (id, itemId) => chamar("POST", `/cartoes/${id}/checklist/${itemId}/alternar`),
  aprovarCadastro: (id) => chamar("POST", `/usuarios/${id}/aprovar`),
  recusarCadastro: (id) => chamar("DELETE", `/usuarios/${id}/cadastro`),
  redefinirSenha: (id, senha) => chamar("POST", `/usuarios/${id}/senha`, { senha }),
  reiniciar: async () => {},
};
