import { useState } from "react";
import { NOME_ENTREGA, STATUS_ENTREGA } from "../../constants.js";
import { api } from "../../services";
import { primeiroNome } from "../../utils/formatacao.js";

const FORM_VAZIO = { link: "", texto: "", arquivo: null, comentario: "" };

// Entrega exigida pelo cartão: o que falta, o que foi enviado, revisão do bolsista e envio do projetista.
export default function Entrega({ cartao, usuarios, podeRevisar, podeEnviar, executar }) {
  const [form, setForm] = useState(FORM_VAZIO);
  const entrega = cartao.entrega;
  const exige = (tipo) => cartao.exigencias.some((e) => e.tipo === tipo);
  const campo = (nome) => (e) => setForm({ ...form, [nome]: e.target.files ? e.target.files[0] : e.target.value });
  const autor = usuarios.find((u) => u.id === entrega?.usuarioId);

  return (
    <div className="sec">
      <h3>Entrega exigida</h3>
      {cartao.exigencias.length === 0
        ? "Tarefa simples, sem entrega."
        : cartao.exigencias
            .map((e) => `${NOME_ENTREGA[e.tipo]} (${e.obrigatoria ? "obrigatório" : "opcional"})`)
            .join(" · ")}

      {entrega && (
        <div className="box">
          Status: <b>{entrega.status}</b> por {primeiroNome(autor)}
          {entrega.arquivoNome && (
            <>
              <br />
              Arquivo:{" "}
              {entrega.arquivoId ? (
                <a href={`/api/anexos/${entrega.arquivoId}`}>{entrega.arquivoNome}</a>
              ) : (
                entrega.arquivoNome
              )}
            </>
          )}
          {/^https:\/\//.test(entrega.link) && (
            <>
              <br />
              Link:{" "}
              <a href={entrega.link} target="_blank" rel="noopener noreferrer">
                {entrega.link}
              </a>
            </>
          )}
          {entrega.texto && (
            <>
              <br />
              Resposta: {entrega.texto}
            </>
          )}
          {entrega.comentarioRevisao && (
            <>
              <br />
              <i>Ajuste pedido: {entrega.comentarioRevisao}</i>
            </>
          )}
        </div>
      )}

      {podeRevisar && entrega?.status === STATUS_ENTREGA.ENVIADA && (
        <div className="row">
          <input
            placeholder="Comentário de ajuste (se devolver)"
            value={form.comentario}
            onChange={campo("comentario")}
          />
          <button className="p" onClick={() => executar(() => api.revisarEntrega(cartao.id, { aprovar: true }))}>
            Aprovar
          </button>
          <button
            onClick={() =>
              executar(() => api.revisarEntrega(cartao.id, { aprovar: false, comentario: form.comentario }))
            }
          >
            Devolver
          </button>
        </div>
      )}

      {podeEnviar && (
        <div className="row">
          {exige("arquivo") && <input type="file" onChange={campo("arquivo")} />}
          {exige("link") && <input placeholder="https://…" value={form.link} onChange={campo("link")} />}
          {exige("texto") && <textarea placeholder="Resposta escrita" value={form.texto} onChange={campo("texto")} />}
          <button className="p" onClick={() => executar(() => api.enviarEntrega(cartao.id, form))}>
            {entrega ? "Reenviar entrega" : "Enviar entrega"}
          </button>
        </div>
      )}
    </div>
  );
}
