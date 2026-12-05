import { useState } from "react";

export default function Cabecalho({ usuario, notificacoes, aoAbrirNotificacao, aoSair }) {
  const [aberto, setAberto] = useState(false);
  const naoLidas = notificacoes.filter((n) => !n.lida).length;

  const escolher = (notificacao) => {
    setAberto(false);
    aoAbrirNotificacao(notificacao);
  };

  return (
    <header>
      <img src="/logo.png" alt="Logo do projeto" height="48" style={{ borderRadius: 4 }} />
      <div className="logo f">
        <b>JURÍDICA</b> NA COLÔNIA PENAL <i>AGRÍCOLA</i>
        <br />
        <small style={{ fontSize: 13, color: "var(--mu)" }}>JurisBoard · UFCG</small>
      </div>
      <div className="sp" />
      <span>
        {usuario.nome} <span className="log">({usuario.perfil})</span>
      </span>
      <div className="wrap">
        <button className="bell" aria-label="Notificações" onClick={() => setAberto(!aberto)}>
          🔔{naoLidas > 0 && <em>{naoLidas}</em>}
        </button>
        {aberto && (
          <div className="np">
            {notificacoes.length === 0 && <div className="nt">Nenhuma notificação.</div>}
            {notificacoes.map((n) => (
              <div key={n.id} className={"nt " + (n.lida ? "" : "u")} onClick={() => escolher(n)}>
                {n.mensagem}
              </div>
            ))}
          </div>
        )}
      </div>
      <button onClick={aoSair}>Sair</button>
    </header>
  );
}
