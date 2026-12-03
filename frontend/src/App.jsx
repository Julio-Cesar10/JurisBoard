import { useCallback, useEffect, useState } from "react";
import { api, MODO } from "./services";
import { COLUNAS, TIPOS_ENTREGA, TIPOS_SOLICITACAO } from "./constants.js";

const hoje = () => new Date().toISOString().slice(0, 10);
const fmt = (d) => (d ? d.split("-").reverse().slice(0, 2).join("/") : "sem prazo");
const dh = (iso) => new Date(iso).toLocaleDateString("pt-BR");
const nome1 = (u) => (u?.nome ?? "?").split(" ")[0];
const Tag = ({ u }) => <span className="tag" style={{ background: u?.cor }}>{nome1(u)}</span>;

export default function App() {
  const [eu, setEu] = useState(null);
  const [dados, setDados] = useState({ usuarios: [], cartoes: [], notificacoes: [] });
  const [filtro, setFiltro] = useState(0);
  const [aberto, setAberto] = useState(null);
  const [novo, setNovo] = useState(false);
  const [sino, setSino] = useState(false);

  const recarregar = useCallback(async () => setDados(await api.carregar()), []);
  const rodar = useCallback(async (fn) => {
    try { await fn(); await recarregar(); } catch (e) { alert(e.message); }
  }, [recarregar]);
  useEffect(() => { if (eu) recarregar(); }, [eu, recarregar]);

  if (!eu) return <Login onEntrar={setEu} />;
  const U = (id) => dados.usuarios.find((u) => u.id === id);
  const adm = eu.perfil === "bolsista", leitor = eu.perfil === "leitor";
  const projetistas = dados.usuarios.filter((u) => u.perfil === "projetista");
  const minha = (c) => c.responsaveis.includes(eu.id);
  const lista = (i) => dados.cartoes.filter((c) => c.coluna === i && (!filtro || (filtro === -1 ? minha(c) : c.responsaveis.includes(filtro))));
  const naoLidas = dados.notificacoes.filter((n) => !n.lida).length;
  const cartaoAberto = dados.cartoes.find((c) => c.id === aberto);
  const sair = async () => { await api.sair(); setEu(null); setAberto(null); };

  return (<>
    <header>
      <div className="logo f"><b>JURÍDICA</b> NA COLÔNIA PENAL <i>AGRÍCOLA</i><br /><small style={{ fontSize: 13, color: "var(--mu)" }}>JurisBoard · UFCG</small></div>
      <div className="sp" />
      <span>{eu.nome} <span className="log">({eu.perfil})</span></span>
      <div className="wrap">
        <button className="bell" aria-label="Notificações" onClick={() => setSino(!sino)}>🔔{naoLidas > 0 && <em>{naoLidas}</em>}</button>
        {sino && <div className="np">{dados.notificacoes.length ? dados.notificacoes.map((n) =>
          <div key={n.id} className={"nt " + (n.lida ? "" : "u")} onClick={() => rodar(async () => { await api.marcarLida(n.id); setSino(false); setAberto(n.cartaoId); })}>{n.mensagem}</div>)
          : <div className="nt">Nenhuma notificação.</div>}</div>}
      </div>
      <button onClick={sair}>Sair</button>
    </header>
    <div className="notice">Não registre nome, documentos ou qualquer dado que identifique pessoas assistidas (LGPD).</div>
    <div className="bar">
      <button className={"chip " + (!filtro ? "on" : "")} onClick={() => setFiltro(0)}>Todos</button>
      {projetistas.map((u) => <button key={u.id} className={"chip " + (filtro === u.id ? "on" : "")} style={{ borderLeft: `6px solid ${u.cor}` }} onClick={() => setFiltro(u.id)}>{nome1(u)}</button>)}
      {eu.perfil === "projetista" && <button className={"chip " + (filtro === -1 ? "on" : "")} onClick={() => setFiltro(-1)}>Minhas tarefas</button>}
      <span className="sp" />
      {adm && <button className="p" onClick={() => setNovo(true)}>+ Nova tarefa</button>}
    </div>
    <main className="board">
      {COLUNAS.map((nome, i) => <Coluna key={i} i={i} nome={nome} cartoes={lista(i)} U={U} leitor={leitor}
        onAbrir={setAberto} onSoltar={(id) => rodar(() => api.moverCartao(id, i))} />)}
    </main>
    {cartaoAberto && <Detalhe c={cartaoAberto} eu={eu} U={U} rodar={rodar} onFechar={() => setAberto(null)} />}
    {novo && <NovoCartao projetistas={projetistas} onFechar={() => setNovo(false)}
      onCriar={(d) => rodar(async () => { await api.criarCartao(d); setNovo(false); })} />}
  </>);
}

function Login({ onEntrar }) {
  const [demo, setDemo] = useState([]);
  const [f, setF] = useState({ login: "", senha: "" });
  useEffect(() => { api.usuariosDemo().then(setDemo); }, []);
  const entrar = async (cred) => { try { onEntrar(await api.entrar(cred)); } catch (e) { alert(e.message); } };
  return (<div className="modal" style={{ margin: "10vh auto" }}>
    <h1 className="logo f"><b>JURÍDICA</b> NA COLÔNIA PENAL <i>AGRÍCOLA</i></h1>
    {MODO === "mock" ? <><p className="log">Modo demonstração: escolha um perfil para testar.</p>
      <div className="row">{demo.map((u) => <button key={u.id} onClick={() => entrar({ userId: u.id })}>{u.nome} — {u.perfil}</button>)}</div></>
      : <div className="row"><input placeholder="Usuário" value={f.login} onChange={(e) => setF({ ...f, login: e.target.value })} />
        <input type="password" placeholder="Senha" value={f.senha} onChange={(e) => setF({ ...f, senha: e.target.value })} />
        <button className="p" onClick={() => entrar(f)}>Entrar</button></div>}
  </div>);
}

function Coluna({ i, nome, cartoes, U, leitor, onAbrir, onSoltar }) {
  const [sobre, setSobre] = useState(false);
  return (<section className={`col ${i === 3 ? "fin" : ""} ${sobre ? "over" : ""}`}
    onDragOver={(e) => { e.preventDefault(); setSobre(true); }} onDragLeave={() => setSobre(false)}
    onDrop={(e) => { e.preventDefault(); setSobre(false); const id = +e.dataTransfer.getData("text/plain"); if (id) onSoltar(id); }}>
    <h3>{nome}<span className="meta">{cartoes.length}</span></h3>
    {cartoes.map((c) => {
      const atrasado = c.prazo && c.prazo <= hoje() && c.coluna !== 3;
      return (<article key={c.id} className="card" draggable={!leitor} onClick={() => onAbrir(c.id)}
        onDragStart={(e) => e.dataTransfer.setData("text/plain", String(c.id))}>
        <div>{c.responsaveis.map((r) => <Tag key={r} u={U(r)} />)}</div>
        <p>{c.titulo}</p>
        <div className="meta">
          <span className={atrasado ? "late" : ""}>{atrasado ? "⚠ " : ""}{fmt(c.prazo)}</span>
          {c.exigencias.length > 0 && <span className={c.entrega?.status === "aprovada" ? "ok" : ""}>📎 {c.entrega ? { enviada: "Entrega enviada", aprovada: "Entrega aprovada", devolvida: "Devolvida" }[c.entrega.status] : "Falta entregar"}</span>}
          {c.solicitacoes.some((s) => s.status === "pendente") && <span className="late">❓ solicitação</span>}
        </div></article>);
    })}
  </section>);
}

function Detalhe({ c, eu, U, rodar, onFechar }) {
  const [f, setF] = useState({ link: "", texto: "", arquivo: null, rev: "", com: "", sd: "", st: TIPOS_SOLICITACAO[0] });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.files ? e.target.files[0] : e.target.value });
  const adm = eu.perfil === "bolsista", leitor = eu.perfil === "leitor";
  const pode = c.responsaveis.includes(eu.id) && c.coluna !== 3;
  const tem = (t) => c.exigencias.some((x) => x.tipo === t);
  const e = c.entrega;
  return (<div className="ov" onClick={onFechar}><div className="modal" onClick={(ev) => ev.stopPropagation()}>
    <div className="row"><h2 className="sp">{c.titulo}</h2><button onClick={onFechar}>Fechar</button></div>
    <div>{c.responsaveis.map((r) => <Tag key={r} u={U(r)} />)} <span className="log">{COLUNAS[c.coluna]} · Prazo: {fmt(c.prazo)}</span></div>
    <p>{c.descricao}</p>
    {adm && <button className="d" onClick={() => confirm("Excluir este cartão?") && rodar(async () => { await api.excluirCartao(c.id); onFechar(); })}>Excluir cartão</button>}

    <div className="sec"><h3>Entrega exigida</h3>
      {c.exigencias.length ? c.exigencias.map((x) => `${TIPOS_ENTREGA[x.tipo]} (${x.obrigatoria ? "obrigatório" : "opcional"})`).join(" · ") : "Tarefa simples, sem entrega."}
      {e && <div className="box">Status: <b>{e.status}</b> por {nome1(U(e.usuarioId))}
        {e.arquivoNome && <><br />Arquivo: {e.arquivoNome}</>}
        {/^https:\/\//.test(e.link) && <><br />Link: <a href={e.link} target="_blank" rel="noopener noreferrer">{e.link}</a></>}
        {e.texto && <><br />Resposta: {e.texto}</>}
        {e.comentarioRevisao && <><br /><i>Ajuste pedido: {e.comentarioRevisao}</i></>}</div>}
      {adm && e?.status === "enviada" && <div className="row"><input placeholder="Comentário de ajuste (se devolver)" value={f.rev} onChange={set("rev")} />
        <button className="p" onClick={() => rodar(() => api.revisarEntrega(c.id, { aprovar: true }))}>Aprovar</button>
        <button onClick={() => rodar(() => api.revisarEntrega(c.id, { aprovar: false, comentario: f.rev }))}>Devolver</button></div>}
      {pode && c.exigencias.length > 0 && e?.status !== "aprovada" && <div className="row">
        {tem("arquivo") && <input type="file" onChange={set("arquivo")} />}
        {tem("link") && <input placeholder="https://…" value={f.link} onChange={set("link")} />}
        {tem("texto") && <textarea placeholder="Resposta escrita" value={f.texto} onChange={set("texto")} />}
        <button className="p" onClick={() => rodar(() => api.enviarEntrega(c.id, f))}>{e ? "Reenviar entrega" : "Enviar entrega"}</button></div>}
    </div>

    <div className="sec"><h3>Solicitações ao bolsista</h3>
      {c.solicitacoes.length === 0 && <span className="log">Nenhuma solicitação.</span>}
      {c.solicitacoes.map((s) => <Solicitacao key={s.id} s={s} U={U} adm={adm} onResp={(d) => rodar(() => api.responderSolicitacao(c.id, s.id, d))} />)}
      {pode && <div className="row"><select value={f.st} onChange={set("st")}>{TIPOS_SOLICITACAO.map((t) => <option key={t}>{t}</option>)}</select>
        <input placeholder="Descreva o pedido" value={f.sd} onChange={set("sd")} />
        <button onClick={() => rodar(async () => { await api.abrirSolicitacao(c.id, { tipo: f.st, descricao: f.sd }); setF({ ...f, sd: "" }); })}>Abrir solicitação</button></div>}
    </div>

    <div className="sec"><h3>Comentários</h3>
      {c.comentarios.map((m, i) => <div className="box" key={i}><b>{U(m.usuarioId)?.nome}</b> <span className="log">{dh(m.em)}</span><br />{m.texto}</div>)}
      {!leitor && <div className="row"><input placeholder="Escrever comentário" value={f.com} onChange={set("com")} />
        <button onClick={() => f.com.trim() && rodar(async () => { await api.comentar(c.id, f.com); setF({ ...f, com: "" }); })}>Comentar</button></div>}
    </div>
    <div className="sec"><h3>Histórico</h3><div className="log">{c.historico.map((h, i) => <div key={i}>{dh(h.em)} · {h.quem} {h.acao}</div>)}</div></div>
  </div></div>);
}

function Solicitacao({ s, U, adm, onResp }) {
  const [r, setR] = useState(""), [np, setNp] = useState("");
  return (<div className="box"><b>{s.tipo}</b> — {nome1(U(s.solicitanteId))}: {s.descricao}<br />Status: <b>{s.status}</b>
    {s.resposta && <> · Resposta: {s.resposta}</>}{s.novoPrazo && <> · Novo prazo: {fmt(s.novoPrazo)}</>}
    {adm && s.status === "pendente" && <div className="row"><input placeholder="Resposta" value={r} onChange={(e) => setR(e.target.value)} />
      <input type="date" title="Novo prazo (prorrogação)" value={np} onChange={(e) => setNp(e.target.value)} />
      <button className="p" onClick={() => onResp({ atender: true, resposta: r, novoPrazo: np })}>Atender</button>
      <button onClick={() => onResp({ atender: false, resposta: r })}>Recusar</button></div>}</div>);
}

function NovoCartao({ projetistas, onFechar, onCriar }) {
  const [d, setD] = useState({ titulo: "", descricao: "", prazo: "", responsaveis: [], exigencias: {} });
  const alt = (lista, v) => (lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v]);
  const enviar = () => onCriar({ ...d, exigencias: Object.entries(d.exigencias).map(([tipo, obrigatoria]) => ({ tipo, obrigatoria })) });
  return (<div className="ov" onClick={onFechar}><div className="modal" onClick={(e) => e.stopPropagation()}>
    <h2>Nova tarefa</h2>
    <div className="row"><input placeholder="Título" value={d.titulo} onChange={(e) => setD({ ...d, titulo: e.target.value })} /></div>
    <div className="row"><textarea placeholder="Descrição" value={d.descricao} onChange={(e) => setD({ ...d, descricao: e.target.value })} /></div>
    <div className="row"><label>Prazo <input type="date" value={d.prazo} onChange={(e) => setD({ ...d, prazo: e.target.value })} /></label></div>
    <div className="sec"><h3>Responsáveis (etiqueta com o nome)</h3><div className="row">{projetistas.map((u) =>
      <label key={u.id}><input type="checkbox" checked={d.responsaveis.includes(u.id)} onChange={() => setD({ ...d, responsaveis: alt(d.responsaveis, u.id) })} /> <Tag u={u} /></label>)}</div></div>
    <div className="sec"><h3>O que deve ser entregue?</h3>{Object.entries(TIPOS_ENTREGA).map(([k, nome]) => <div className="row" key={k}>
      <label><input type="checkbox" checked={k in d.exigencias} onChange={() => { const x = { ...d.exigencias }; k in x ? delete x[k] : (x[k] = true); setD({ ...d, exigencias: x }); }} /> {nome}</label>
      {k in d.exigencias && <select value={String(d.exigencias[k])} onChange={(e) => setD({ ...d, exigencias: { ...d.exigencias, [k]: e.target.value === "true" } })}><option value="true">obrigatório</option><option value="false">opcional</option></select>}</div>)}</div>
    <div className="row"><button className="p" onClick={enviar}>Criar tarefa</button><button onClick={onFechar}>Cancelar</button></div>
  </div></div>);
}
