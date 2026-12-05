import { STATUS_ENTREGA } from "../constants.js";
import { estaAtrasado } from "../utils/filtros.js";
import { formatarPrazo, primeiroNome } from "../utils/formatacao.js";
import { ehBolsista, ehResponsavel, estaFinalizado } from "@compartilhado/regras.js";

const SEM_PRAZO = "9999-12-31";

const aguardaBolsista = (c) =>
  c.entrega?.status === STATUS_ENTREGA.ENVIADA || c.solicitacoes.some((s) => s.status === "pendente");
const faltaEntregar = (c) =>
  c.exigencias.length > 0 && ![STATUS_ENTREGA.APROVADA, STATUS_ENTREGA.ENVIADA].includes(c.entrega?.status);

// Projetista: os seus cartões em aberto. Bolsista: o que aguarda a ação dele (revisões e solicitações).
export default function MinhasTarefas({ cartoes, eu, usuarios, onAbrir }) {
  const bolsista = ehBolsista(eu);
  const lista = cartoes
    .filter((c) => !estaFinalizado(c) && (bolsista ? aguardaBolsista(c) : ehResponsavel(eu, c)))
    .sort((a, b) => (a.prazo ?? SEM_PRAZO).localeCompare(b.prazo ?? SEM_PRAZO));

  return (
    <div style={{ padding: "0 20px 24px", maxWidth: 820 }}>
      <h2 className="f" style={{ margin: "12px 0" }}>
        {bolsista ? "Aguardando você" : "Minhas tarefas"}
      </h2>
      {lista.length === 0 && <p className="log">Nada pendente por aqui.</p>}
      {lista.map((c) => (
        <div key={c.id} className="card" onClick={() => onAbrir(c.id)}>
          <b>{c.titulo}</b>
          <div className="meta">
            <span className={estaAtrasado(c) ? "late" : ""}>
              {estaAtrasado(c) ? "⚠ " : ""}Prazo: {formatarPrazo(c.prazo)}
            </span>
            {!bolsista && faltaEntregar(c) && (
              <span className="late">
                📎 {c.entrega?.status === STATUS_ENTREGA.DEVOLVIDA ? "Entrega devolvida: ajustar" : "Falta entregar"}
              </span>
            )}
            {c.entrega?.status === STATUS_ENTREGA.ENVIADA && (
              <span>
                📎 Entrega enviada por {primeiroNome(usuarios.find((u) => u.id === c.entrega.usuarioId))}
                {bolsista ? " — revisar" : ""}
              </span>
            )}
            {c.solicitacoes.some((s) => s.status === "pendente") && (
              <span className="late">❓ solicitação pendente</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
