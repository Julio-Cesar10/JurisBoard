const hoje = () => new Date().toISOString().slice(0, 10);
const fmt = (d) => (d ? d.split("-").reverse().slice(0, 2).join("/") : "sem prazo");

// Projetista: seus cartões em aberto. Bolsista: o que aguarda a sua ação.
export default function MinhasTarefas({ cartoes, eu, U, onAbrir }) {
  const adm = eu.perfil === "bolsista";
  const lista = adm
    ? cartoes.filter((c) => c.coluna !== 3 && (c.entrega?.status === "enviada" || c.solicitacoes.some((s) => s.status === "pendente")))
    : cartoes.filter((c) => c.coluna !== 3 && c.responsaveis.includes(eu.id));
  lista.sort((a, b) => (a.prazo ?? "9999").localeCompare(b.prazo ?? "9999"));
  return (<div style={{ padding: "0 20px 24px", maxWidth: 820 }}>
    <h2 className="f" style={{ margin: "12px 0" }}>{adm ? "Aguardando você" : "Minhas tarefas"}</h2>
    {lista.length === 0 && <p className="log">Nada pendente por aqui.</p>}
    {lista.map((c) => {
      const atrasado = c.prazo && c.prazo <= hoje();
      const exige = c.exigencias.length > 0 && c.entrega?.status !== "aprovada" && c.entrega?.status !== "enviada";
      return (<div key={c.id} className="card" onClick={() => onAbrir(c.id)}>
        <b>{c.titulo}</b>
        <div className="meta">
          <span className={atrasado ? "late" : ""}>{atrasado ? "⚠ " : ""}Prazo: {fmt(c.prazo)}</span>
          {!adm && exige && <span className="late">📎 {c.entrega?.status === "devolvida" ? "Entrega devolvida: ajustar" : "Falta entregar"}</span>}
          {c.entrega?.status === "enviada" && <span>📎 Entrega enviada por {U(c.entrega.usuarioId)?.nome.split(" ")[0]}{adm ? " — revisar" : ""}</span>}
          {c.solicitacoes.some((s) => s.status === "pendente") && <span className="late">❓ solicitação pendente</span>}
        </div></div>);
    })}
  </div>);
}
