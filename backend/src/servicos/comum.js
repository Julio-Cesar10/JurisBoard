export const primeiroNome = (nome) => String(nome ?? "").split(" ")[0];
export const fmtData = (s) => (s ? s.split("-").reverse().join("/") : "sem prazo");

export const registrar = (r, cartaoId, usuario, acao) => r.cartoes.registrarHistorico(cartaoId, usuario.id, acao);

// Notificação para outro usuário (quem faz a ação não se auto-notifica).
export async function avisar(r, ator, usuarioIds, cartaoId, mensagem) {
  for (const id of new Set([].concat(usuarioIds))) {
    if (id !== ator.id) await r.notificacoes.criar({ usuarioId: id, cartaoId, mensagem });
  }
}
export async function avisarBolsistas(r, ator, cartaoId, mensagem) {
  await avisar(r, ator, await r.usuarios.idsBolsistasAtivos(), cartaoId, mensagem);
}
