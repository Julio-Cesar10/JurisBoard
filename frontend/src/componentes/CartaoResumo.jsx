import Tag from "./Tag.jsx";
import { ROTULO_ENTREGA, STATUS_ENTREGA } from "../constants.js";
import { estaAtrasado } from "../utils/filtros.js";
import { formatarPrazo } from "../utils/formatacao.js";

// Cartão exibido dentro de uma coluna do quadro.
export default function CartaoResumo({ cartao: c, usuarios, arrastavel, aoAbrir }) {
  const atrasado = estaAtrasado(c);
  const feitos = c.checklist.filter((i) => i.feito).length;
  const solicitacaoPendente = c.solicitacoes.some((s) => s.status === "pendente");

  return (
    <article
      className="card"
      draggable={arrastavel}
      onClick={() => aoAbrir(c.id)}
      onDragStart={(e) => e.dataTransfer.setData("text/plain", String(c.id))}
    >
      <div>
        {c.responsaveis.map((id) => (
          <Tag key={id} usuario={usuarios.find((u) => u.id === id)} />
        ))}
      </div>
      <p>{c.titulo}</p>
      <div className="meta">
        <span className={atrasado ? "late" : ""}>
          {atrasado ? "⚠ " : ""}
          {formatarPrazo(c.prazo)}
        </span>
        {c.prioridade === "alta" && <span className="late">▲ alta</span>}
        {c.checklist.length > 0 && (
          <span>
            ☑ {feitos}/{c.checklist.length}
          </span>
        )}
        {c.exigencias.length > 0 && (
          <span className={c.entrega?.status === STATUS_ENTREGA.APROVADA ? "ok" : ""}>
            📎 {c.entrega ? ROTULO_ENTREGA[c.entrega.status] : "Falta entregar"}
          </span>
        )}
        {solicitacaoPendente && <span className="late">❓ solicitação</span>}
      </div>
    </article>
  );
}
