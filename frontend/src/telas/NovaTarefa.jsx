import { useState } from "react";
import { api } from "../services";
import { NOME_ENTREGA } from "../constants.js";

// Tela de criação de tarefa (somente bolsista).
export default function NovaTarefa({ dados, quadroInicial, executar, onCriado }) {
  const quadros = dados.quadros.filter((q) => !q.arquivado);
  const [d, setD] = useState({
    quadroId: quadroInicial ?? quadros[0]?.id,
    titulo: "",
    descricao: "",
    prazo: "",
    prioridade: "media",
    responsaveis: [],
    checklist: [""],
    exigencias: {},
  });
  const q = quadros.find((x) => x.id === d.quadroId);
  const projetistas = dados.usuarios.filter(
    (u) => u.perfil === "projetista" && u.ativo !== false && (!q || q.participantes.includes(u.id)),
  );
  const set = (k) => (e) => setD({ ...d, [k]: e.target.value });
  const alt = (v) =>
    setD({
      ...d,
      responsaveis: d.responsaveis.includes(v) ? d.responsaveis.filter((x) => x !== v) : [...d.responsaveis, v],
    });
  const item = (i, v) => setD({ ...d, checklist: d.checklist.map((t, j) => (j === i ? v : t)) });
  const criar = async () => {
    const ok = await executar(() =>
      api.criarCartao({
        ...d,
        checklist: d.checklist.filter((t) => t.trim()),
        exigencias: Object.entries(d.exigencias).map(([tipo, obrigatoria]) => ({ tipo, obrigatoria })),
      }),
    );
    if (ok) onCriado(d.quadroId);
  };
  if (!quadros.length)
    return <p style={{ padding: "0 20px" }}>Crie um quadro na aba Administração antes de criar tarefas.</p>;
  return (
    <div style={{ padding: "0 20px 32px", maxWidth: 760 }}>
      <h2 className="f" style={{ margin: "12px 0" }}>
        Nova tarefa
      </h2>
      <div className="row">
        {quadros.length > 1 && (
          <select
            aria-label="Quadro"
            value={d.quadroId}
            onChange={(e) => setD({ ...d, quadroId: +e.target.value, responsaveis: [] })}
          >
            {quadros.map((x) => (
              <option key={x.id} value={x.id}>
                {x.nome}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="row">
        <input placeholder="Título da tarefa" value={d.titulo} onChange={set("titulo")} />
      </div>
      <div className="row">
        <textarea
          placeholder="Descrição (contexto e orientações)"
          style={{ minHeight: 80 }}
          value={d.descricao}
          onChange={set("descricao")}
        />
      </div>
      <div className="row">
        <label>
          Prazo <input type="date" value={d.prazo} onChange={set("prazo")} />
        </label>
        <label>
          Prioridade{" "}
          <select value={d.prioridade} onChange={set("prioridade")}>
            <option value="baixa">baixa</option>
            <option value="media">média</option>
            <option value="alta">alta</option>
          </select>
        </label>
      </div>

      <div className="sec">
        <h3>Responsáveis (a etiqueta com o nome aparece no cartão)</h3>
        <div className="row">
          {projetistas.length === 0 && <span className="log">Nenhum projetista ativo neste quadro.</span>}
          {projetistas.map((u) => (
            <label key={u.id}>
              <input type="checkbox" checked={d.responsaveis.includes(u.id)} onChange={() => alt(u.id)} />
              <span className="tag" style={{ background: u.cor, margin: 0 }}>
                {u.nome.split(" ")[0]}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="sec">
        <h3>O que o aluno deve fazer (checklist)</h3>
        {d.checklist.map((t, i) => (
          <div className="row" key={i}>
            <input placeholder={`Passo ${i + 1}`} value={t} onChange={(e) => item(i, e.target.value)} />
            <button
              aria-label="Remover passo"
              onClick={() => setD({ ...d, checklist: d.checklist.filter((_, j) => j !== i) })}
            >
              ✕
            </button>
          </div>
        ))}
        <button onClick={() => setD({ ...d, checklist: [...d.checklist, ""] })}>+ Adicionar passo</button>
        <p className="log">O aluno marca os passos concluídos, mas somente o bolsista finaliza a tarefa.</p>
      </div>

      <div className="sec">
        <h3>Entrega exigida (opcional)</h3>
        {Object.entries(NOME_ENTREGA).map(([k, nome]) => (
          <div className="row" key={k}>
            <label>
              <input
                type="checkbox"
                checked={k in d.exigencias}
                onChange={() => {
                  const x = { ...d.exigencias };
                  k in x ? delete x[k] : (x[k] = true);
                  setD({ ...d, exigencias: x });
                }}
              />{" "}
              {nome}
            </label>
            {k in d.exigencias && (
              <select
                value={String(d.exigencias[k])}
                onChange={(e) => setD({ ...d, exigencias: { ...d.exigencias, [k]: e.target.value === "true" } })}
              >
                <option value="true">obrigatório</option>
                <option value="false">opcional</option>
              </select>
            )}
          </div>
        ))}
      </div>

      <div className="row" style={{ marginTop: 16 }}>
        <button className="p" onClick={criar}>
          Criar tarefa
        </button>
        <button onClick={() => onCriado(d.quadroId)}>Cancelar</button>
      </div>
    </div>
  );
}
