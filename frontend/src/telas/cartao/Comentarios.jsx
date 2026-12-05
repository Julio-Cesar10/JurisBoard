import { useState } from "react";
import { api } from "../../services";
import { formatarData } from "../../utils/formatacao.js";

export default function Comentarios({ cartao, usuarios, podeComentar, executar }) {
  const [texto, setTexto] = useState("");

  const comentar = async () => {
    if (!texto.trim()) return;
    const ok = await executar(() => api.comentar(cartao.id, texto));
    if (ok) setTexto("");
  };

  return (
    <div className="sec">
      <h3>Comentários</h3>
      {cartao.comentarios.map((c, i) => (
        <div className="box" key={i}>
          <b>{usuarios.find((u) => u.id === c.usuarioId)?.nome}</b> <span className="log">{formatarData(c.em)}</span>
          <br />
          {c.texto}
        </div>
      ))}
      {podeComentar && (
        <div className="row">
          <input placeholder="Escrever comentário" value={texto} onChange={(e) => setTexto(e.target.value)} />
          <button onClick={comentar}>Comentar</button>
        </div>
      )}
    </div>
  );
}
