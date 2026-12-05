import { useState } from "react";
import { api } from "../services";

export const TIPOS = {
  legislacao: "Legislação (artigo de lei)",
  decisao: "Decisão judicial",
  sumula: "Súmula",
  entendimento: "Entendimento",
};

export default function Biblioteca({ dados, eu, executar }) {
  const leitor = eu.perfil === "leitor",
    adm = eu.perfil === "bolsista";
  const vazio = {
    tipo: "legislacao",
    titulo: "",
    orgao: "",
    numero: "",
    dataDecisao: "",
    ementa: "",
    link: "",
    disciplina: dados.disciplinas[0] ?? "",
    assunto: "",
  };
  const [f, setF] = useState({ q: "", disc: "", tipo: "", fav: false });
  const [ed, setEd] = useState(null);
  const [nota, setNota] = useState({});
  const itens = dados.biblioteca.filter(
    (b) =>
      (!f.disc || b.disciplina === f.disc) &&
      (!f.tipo || b.tipo === f.tipo) &&
      (!f.fav || b.favoritos.includes(eu.id)) &&
      (!f.q || [b.titulo, b.assunto, b.ementa, b.numero, b.orgao].join(" ").toLowerCase().includes(f.q.toLowerCase())),
  );
  const U = (id) => dados.usuarios.find((u) => u.id === id);
  const set = (k) => (e) => setEd({ ...ed, [k]: e.target.value });
  return (
    <div style={{ padding: "0 20px 24px", maxWidth: 900 }}>
      <h2 className="f" style={{ margin: "12px 0" }}>
        Biblioteca de jurisprudência e legislação
      </h2>
      <div className="row">
        <input placeholder="Buscar" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
        <select value={f.disc} onChange={(e) => setF({ ...f, disc: e.target.value })}>
          <option value="">Todas as disciplinas</option>
          {dados.disciplinas.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
        <select value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value })}>
          <option value="">Todos os tipos</option>
          {Object.entries(TIPOS).map(([k, n]) => (
            <option key={k} value={k}>
              {n}
            </option>
          ))}
        </select>
        <label>
          <input type="checkbox" checked={f.fav} onChange={(e) => setF({ ...f, fav: e.target.checked })} /> ⭐ Favoritos
        </label>
        {!leitor && !ed && (
          <button className="p" onClick={() => setEd(vazio)}>
            + Novo item
          </button>
        )}
      </div>
      {ed && (
        <div className="box">
          <h3 className="f">{ed.id ? "Editar item" : "Novo item"}</h3>
          <p className="log">
            Cadastre apenas material público (legislação, súmulas e decisões públicas). Nada que identifique pessoas
            assistidas.
          </p>
          <div className="row">
            <select value={ed.tipo} onChange={set("tipo")}>
              {Object.entries(TIPOS).map(([k, n]) => (
                <option key={k} value={k}>
                  {n}
                </option>
              ))}
            </select>
            <select value={ed.disciplina} onChange={set("disciplina")}>
              {dados.disciplinas.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </div>
          <div className="row">
            <input placeholder="Título" value={ed.titulo} onChange={set("titulo")} />
            <input placeholder="Assunto" value={ed.assunto} onChange={set("assunto")} />
          </div>
          <div className="row">
            <input placeholder="Órgão ou tribunal" value={ed.orgao} onChange={set("orgao")} />
            <input placeholder="Número" value={ed.numero} onChange={set("numero")} />
            <input type="date" title="Data" value={ed.dataDecisao} onChange={set("dataDecisao")} />
          </div>
          <div className="row">
            <textarea placeholder="Ementa ou resumo" value={ed.ementa} onChange={set("ementa")} />
          </div>
          <div className="row">
            <input placeholder="Link (https://…)" value={ed.link} onChange={set("link")} />
          </div>
          <div className="row">
            <button
              className="p"
              onClick={() =>
                executar(async () => {
                  await api.salvarItem(ed);
                  setEd(null);
                })
              }
            >
              Salvar
            </button>
            <button onClick={() => setEd(null)}>Cancelar</button>
          </div>
        </div>
      )}
      {itens.length === 0 && <p className="log">Nenhum item encontrado.</p>}
      {itens.map((b) => (
        <div key={b.id} className="card" style={{ cursor: "default" }}>
          <div className="row">
            <b className="sp">{b.titulo}</b>
            <button aria-label="Favoritar" onClick={() => executar(() => api.alternarFavorito(b.id))}>
              {b.favoritos.includes(eu.id) ? "⭐" : "☆"}
            </button>
            {(adm || b.criadoPor === eu.id) && <button onClick={() => setEd({ ...b })}>Editar</button>}
          </div>
          <div className="meta">
            <span>{TIPOS[b.tipo]}</span>
            <span>
              {b.disciplina}
              {b.assunto ? " › " + b.assunto : ""}
            </span>
            <span>
              {b.orgao} {b.numero}
            </span>
          </div>
          {b.ementa && <p style={{ fontWeight: 400 }}>{b.ementa}</p>}
          {/^https:\/\//.test(b.link) && (
            <a href={b.link} target="_blank" rel="noopener noreferrer">
              Abrir fonte
            </a>
          )}
          {b.notas.map((n, i) => (
            <div key={i} className="box">
              <b>{U(n.usuarioId)?.nome}</b>: {n.texto}
            </div>
          ))}
          {!leitor && (
            <div className="row">
              <input
                placeholder="Adicionar anotação"
                value={nota[b.id] ?? ""}
                onChange={(e) => setNota({ ...nota, [b.id]: e.target.value })}
              />
              <button
                onClick={() =>
                  executar(async () => {
                    await api.adicionarNota(b.id, nota[b.id]);
                    setNota({ ...nota, [b.id]: "" });
                  })
                }
              >
                Anotar
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
