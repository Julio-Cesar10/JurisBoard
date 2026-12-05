import { useState } from "react";
import { api } from "../services";

const CORES = ["#5b9a3a", "#7fb7d9", "#d98fb0", "#e0aa3e", "#b79be0", "#e08a5b"];

export default function Admin({ dados, eu, executar }) {
  const [u, setU] = useState({ nome: "", login: "", perfil: "projetista", cor: CORES[0], senha: "" });
  const [qn, setQn] = useState("");
  const [part, setPart] = useState([]);
  const baixar = () =>
    executar(async () => {
      const txt = await api.exportar();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([txt], { type: "application/json" }));
      a.download = `jurisboard-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
    });
  const importar = (e) => {
    const f = e.target.files[0];
    if (!f || !confirm("Importar substitui todos os dados atuais. Continuar?")) return;
    f.text().then((t) => executar(() => api.importar(t)));
    e.target.value = "";
  };
  return (
    <div style={{ padding: "0 20px 24px", maxWidth: 900 }}>
      <h2 className="f" style={{ margin: "12px 0" }}>
        Administração
      </h2>
      <div className="sec">
        <h3>Usuários</h3>
        {dados.usuarios.map((x) => (
          <div key={x.id} className="row box">
            <span className="tag" style={{ background: x.cor }}>
              {x.nome.split(" ")[0]}
            </span>
            <span className="sp">
              {x.nome}{" "}
              <span className="log">
                · {x.login} · {x.perfil} ·{" "}
                {x.pendente ? "aguardando aprovação" : x.ativo === false ? "desativado" : "ativo"}
              </span>
            </span>
            {x.pendente ? (
              <>
                <button className="p" onClick={() => executar(() => api.aprovarCadastro(x.id))}>
                  Aprovar
                </button>
                <button
                  className="d"
                  onClick={() =>
                    confirm("Recusar e excluir este cadastro?") && executar(() => api.recusarCadastro(x.id))
                  }
                >
                  Recusar
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    const n = prompt("Nova senha para " + x.nome + " (mínimo 6 caracteres)");
                    if (n) executar(() => api.redefinirSenha(x.id, n));
                  }}
                >
                  Redefinir senha
                </button>
                {x.id !== eu.id && (
                  <button onClick={() => executar(() => api.alternarAtivo(x.id))}>
                    {x.ativo === false ? "Ativar" : "Desativar"}
                  </button>
                )}
              </>
            )}
          </div>
        ))}
        <div className="row">
          <input placeholder="Nome" value={u.nome} onChange={(e) => setU({ ...u, nome: e.target.value })} />
          <input
            placeholder="Usuário (login)"
            value={u.login}
            onChange={(e) => setU({ ...u, login: e.target.value })}
          />
          <input
            type="password"
            placeholder="Senha inicial"
            value={u.senha}
            onChange={(e) => setU({ ...u, senha: e.target.value })}
          />
          <select value={u.perfil} onChange={(e) => setU({ ...u, perfil: e.target.value })}>
            <option value="projetista">projetista</option>
            <option value="bolsista">bolsista</option>
            <option value="leitor">leitor</option>
          </select>
          <select value={u.cor} onChange={(e) => setU({ ...u, cor: e.target.value })} style={{ color: u.cor }}>
            {CORES.map((c) => (
              <option key={c} value={c} style={{ color: c }}>
                ● cor
              </option>
            ))}
          </select>
          <button
            className="p"
            onClick={() =>
              executar(async () => {
                await api.criarUsuario(u);
                setU({ ...u, nome: "", login: "", senha: "" });
              })
            }
          >
            Cadastrar
          </button>
        </div>
      </div>
      <div className="sec">
        <h3>Quadros</h3>
        {dados.quadros.map((q) => (
          <div key={q.id} className="row box">
            <span className="sp">
              {q.nome} <span className="log">{q.arquivado ? "· arquivado" : ""}</span>
            </span>
            <button
              onClick={() => {
                const n = prompt("Novo nome do quadro", q.nome);
                if (n) executar(() => api.renomearQuadro(q.id, n));
              }}
            >
              Renomear
            </button>
            <button onClick={() => executar(() => api.arquivarQuadro(q.id, !q.arquivado))}>
              {q.arquivado ? "Desarquivar" : "Arquivar"}
            </button>
          </div>
        ))}
        <div className="row">
          <input placeholder="Nome do novo quadro (ex.: 2027.1)" value={qn} onChange={(e) => setQn(e.target.value)} />
        </div>
        <div className="row">
          {dados.usuarios
            .filter((x) => x.perfil !== "bolsista")
            .map((x) => (
              <label key={x.id}>
                <input
                  type="checkbox"
                  checked={part.includes(x.id)}
                  onChange={() => setPart(part.includes(x.id) ? part.filter((i) => i !== x.id) : [...part, x.id])}
                />{" "}
                {x.nome.split(" ")[0]}
              </label>
            ))}
          <button
            className="p"
            onClick={() =>
              executar(async () => {
                await api.criarQuadro({ nome: qn, participantes: part });
                setQn("");
                setPart([]);
              })
            }
          >
            Criar quadro
          </button>
        </div>
      </div>
      <div className="sec">
        <h3>Backup</h3>
        <div className="row">
          <button onClick={baixar}>Exportar cópia (JSON)</button>
          <label className="log">
            Importar: <input type="file" accept="application/json" onChange={importar} />
          </label>
        </div>
      </div>
    </div>
  );
}
