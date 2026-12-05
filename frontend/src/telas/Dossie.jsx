import { useEffect, useState } from "react";
import { api } from "../services";
import { podeAtuar } from "@compartilhado/regras.js";

const SECOES = { legislacao: ["legislacao"], jurisprudencia: ["decisao", "sumula", "entendimento"] };
const NOMES = { legislacao: "Legislação", jurisprudencia: "Jurisprudência" };

export default function Dossie({ c, eu, biblioteca, executar }) {
  const d = c.dossie ?? { resumo: "", doutrina: "", anotacoes: "", itens: [] };
  const pode = podeAtuar(eu, c);
  const [t, setT] = useState({ resumo: d.resumo, doutrina: d.doutrina, anotacoes: d.anotacoes });
  useEffect(
    () => setT({ resumo: d.resumo, doutrina: d.doutrina, anotacoes: d.anotacoes }),
    [c.id, d.resumo, d.doutrina, d.anotacoes],
  );
  const campo = (k, rotulo) => (
    <div>
      <label className="log">{rotulo}</label>
      {pode ? (
        <textarea
          style={{ width: "100%", minHeight: 60 }}
          value={t[k]}
          onChange={(e) => setT({ ...t, [k]: e.target.value })}
        />
      ) : (
        <div className="box">{d[k] || <span className="log">—</span>}</div>
      )}
    </div>
  );
  const secaoItens = (sec) => {
    const vinc = d.itens
      .filter((x) => x.secao === sec)
      .map((x) => biblioteca.find((b) => b.id === x.itemId))
      .filter(Boolean);
    const opcoes = biblioteca.filter((b) => SECOES[sec].includes(b.tipo) && !vinc.some((v) => v.id === b.id));
    return (
      <div>
        <label className="log">{NOMES[sec]}</label>
        {vinc.length === 0 && <div className="log">Nenhum item vinculado.</div>}
        {vinc.map((b) => (
          <div key={b.id} className="box">
            {b.titulo}{" "}
            <span className="log">
              · {b.orgao} {b.numero}
            </span>
            {pode && (
              <button style={{ marginLeft: 8 }} onClick={() => executar(() => api.desvincularItem(c.id, b.id, sec))}>
                Remover
              </button>
            )}
          </div>
        ))}
        {pode && opcoes.length > 0 && (
          <select
            defaultValue=""
            onChange={(e) => {
              const v = +e.target.value;
              e.target.value = "";
              if (v) executar(() => api.vincularItem(c.id, v, sec));
            }}
          >
            <option value="">+ Vincular da biblioteca…</option>
            {opcoes.map((b) => (
              <option key={b.id} value={b.id}>
                {b.titulo}
              </option>
            ))}
          </select>
        )}
      </div>
    );
  };
  return (
    <div className="sec">
      <h3>Dossiê jurídico</h3>
      {campo("resumo", "Resumo")}
      {secaoItens("legislacao")}
      {secaoItens("jurisprudencia")}
      {campo("doutrina", "Doutrina (referências)")}
      {campo("anotacoes", "Anotações")}
      {pode && (
        <div className="row">
          <button className="p" onClick={() => executar(() => api.salvarDossie(c.id, t))}>
            Salvar dossiê
          </button>
        </div>
      )}
    </div>
  );
}
