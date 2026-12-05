import { useState } from "react";
import { TIPOS_SOLICITACAO } from "../../constants.js";
import { api } from "../../services";
import { formatarPrazo, primeiroNome } from "../../utils/formatacao.js";

function Solicitacao({ solicitacao: s, usuarios, podeResponder, aoResponder }) {
  const [resposta, setResposta] = useState("");
  const [novoPrazo, setNovoPrazo] = useState("");

  return (
    <div className="box">
      <b>{s.tipo}</b> — {primeiroNome(usuarios.find((u) => u.id === s.solicitanteId))}: {s.descricao}
      <br />
      Status: <b>{s.status}</b>
      {s.resposta && <> · Resposta: {s.resposta}</>}
      {s.novoPrazo && <> · Novo prazo: {formatarPrazo(s.novoPrazo)}</>}
      {podeResponder && s.status === "pendente" && (
        <div className="row">
          <input placeholder="Resposta" value={resposta} onChange={(e) => setResposta(e.target.value)} />
          <input
            type="date"
            title="Novo prazo (prorrogação)"
            value={novoPrazo}
            onChange={(e) => setNovoPrazo(e.target.value)}
          />
          <button className="p" onClick={() => aoResponder({ atender: true, resposta, novoPrazo })}>
            Atender
          </button>
          <button onClick={() => aoResponder({ atender: false, resposta })}>Recusar</button>
        </div>
      )}
    </div>
  );
}

export default function Solicitacoes({ cartao, usuarios, podeResponder, podeAbrir, executar }) {
  const [tipo, setTipo] = useState(TIPOS_SOLICITACAO[0]);
  const [descricao, setDescricao] = useState("");

  const abrir = async () => {
    const ok = await executar(() => api.abrirSolicitacao(cartao.id, { tipo, descricao }));
    if (ok) setDescricao("");
  };

  return (
    <div className="sec">
      <h3>Solicitações ao bolsista</h3>
      {cartao.solicitacoes.length === 0 && <span className="log">Nenhuma solicitação.</span>}
      {cartao.solicitacoes.map((s) => (
        <Solicitacao
          key={s.id}
          solicitacao={s}
          usuarios={usuarios}
          podeResponder={podeResponder}
          aoResponder={(resposta) => executar(() => api.responderSolicitacao(cartao.id, s.id, resposta))}
        />
      ))}
      {podeAbrir && (
        <div className="row">
          <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
            {TIPOS_SOLICITACAO.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <input placeholder="Descreva o pedido" value={descricao} onChange={(e) => setDescricao(e.target.value)} />
          <button onClick={abrir}>Abrir solicitação</button>
        </div>
      )}
    </div>
  );
}
