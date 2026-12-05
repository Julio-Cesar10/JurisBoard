import { useCallback, useEffect, useState } from "react";
import { api, MODO } from "./services";
import Biblioteca from "./telas/Biblioteca.jsx";
import Admin from "./telas/Admin.jsx";
import Dossie from "./telas/Dossie.jsx";
import NovaTarefa from "./telas/NovaTarefa.jsx";
import MinhasTarefas from "./telas/MinhasTarefas.jsx";
import { COLUNAS, TIPOS_ENTREGA, TIPOS_SOLICITACAO } from "./constants.js";

const hoje = () => new Date().toISOString().slice(0, 10);
const fmt = (d) => (d ? d.split("-").reverse().slice(0, 2).join("/") : "sem prazo");
const dh = (iso) => new Date(iso).toLocaleDateString("pt-BR");
const nome1 = (u) => (u?.nome ?? "?").split(" ")[0];
const PRIO = { baixa: "baixa", media: "média", alta: "alta" };
const Tag = ({ u }) => <span className="tag" style={{ background: u?.cor }}>{nome1(u)}</span>;

export default function App() {
  const [eu, setEu] = useState(null);
  const [dados, setDados] = useState({ usuarios: [], quadros: [], cartoes: [], notificacoes: [], biblioteca: [], disciplinas: [] });
  const [filtro, setFiltro] = useState(0);
  const [aberto, setAberto] = useState(null);
  const [sino, setSino] = useState(false);
  const [aba, setAba] = useState("quadro");
  const [quadroId, setQuadroId] = useState(null);
  const [busca, setBusca] = useState("");
  const [fPrazo, setFPrazo] = useState("");

  const recarregar = useCallback(async () => setDados(await api.carregar()), []);
  const rodar = useCallback(async (fn) => {
    try { await fn(); await recarregar(); return true; } catch (e) { alert(e.message); return false; }
  }, [recarregar]);
  useEffect(() => { if (eu) recarregar(); }, [eu, recarregar]);

  if (!eu) return <Login onEntrar={setEu} />;
  const U = (id) => dados.usuarios.find((u) => u.id === id);
  const adm = eu.perfil === "bolsista", leitor = eu.perfil === "leitor";
  const pend = dados.usuarios.filter((u) => u.pendente).length;
  const projetistas = dados.usuarios.filter((u) => u.perfil === "projetista" && u.ativo !== false);
  const minha = (c) => c.responsaveis.includes(eu.id);
  const quadros = dados.quadros.filter((q) => !q.arquivado);
  const qid = quadros.some((q) => q.id === quadroId) ? quadroId : quadros[0]?.id;
  const semana = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const passaPrazo = (c) => !fPrazo || (c.prazo && c.coluna !== 3 && (fPrazo === "atrasados" ? c.prazo <= hoje() : c.prazo <= semana));
  const lista = (i) => dados.cartoes.filter((c) => c.quadroId === qid && c.coluna === i && (!filtro || (filtro === -1 ? minha(c) : c.responsaveis.includes(filtro))) && (!busca || c.titulo.toLowerCase().includes(busca.toLowerCase())) && passaPrazo(c));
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
          <div key={n.id} className={"nt " + (n.lida ? "" : "u")} onClick={() => rodar(async () => { await api.marcarLida(n.id); setSino(false); n.cartaoId ? setAberto(n.cartaoId) : setAba("admin"); })}>{n.mensagem}</div>)
          : <div className="nt">Nenhuma notificação.</div>}</div>}
      </div>
      <button onClick={sair}>Sair</button>
    </header>
    <nav className="tabs">{[["quadro", "Quadro"], ["minhas", adm ? "Pendências" : "Minhas tarefas"], ["biblioteca", "Biblioteca"], ...(adm ? [["nova", "+ Nova tarefa"], ["admin", "Administração" + (pend ? ` (${pend})` : "")]] : [])].map(([k, n]) =>
      <button key={k} className={aba === k ? "on" : ""} onClick={() => setAba(k)}>{n}</button>)}</nav>
    <div className="notice">Não registre nome, documentos ou qualquer dado que identifique pessoas assistidas (LGPD). A biblioteca aceita apenas material público.</div>
    {aba === "quadro" && <>
      <div className="bar">
        {quadros.length > 1 && <select aria-label="Quadro" value={qid} onChange={(e) => setQuadroId(+e.target.value)}>{quadros.map((q) => <option key={q.id} value={q.id}>{q.nome}</option>)}</select>}
        <button className={"chip " + (!filtro ? "on" : "")} onClick={() => setFiltro(0)}>Todos</button>
        {projetistas.map((u) => <button key={u.id} className={"chip " + (filtro === u.id ? "on" : "")} style={{ borderLeft: `6px solid ${u.cor}` }} onClick={() => setFiltro(u.id)}>{nome1(u)}</button>)}
        {eu.perfil === "projetista" && <button className={"chip " + (filtro === -1 ? "on" : "")} onClick={() => setFiltro(-1)}>Meus cartões</button>}
        <input aria-label="Buscar" placeholder="Buscar por título" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <select aria-label="Prazo" value={fPrazo} onChange={(e) => setFPrazo(e.target.value)}><option value="">Todos os prazos</option><option value="atrasados">Vencidos ou hoje</option><option value="semana">Próximos 7 dias</option></select>
        <span className="sp" />
        {adm && qid && <button className="p" onClick={() => setAba("nova")}>+ Nova tarefa</button>}
      </div>
      {!qid && <p style={{ padding: "0 20px" }}>Você ainda não participa de nenhum quadro.</p>}
      <main className="board">
        {COLUNAS.map((nome, i) => <Coluna key={i} i={i} nome={nome} cartoes={lista(i)} U={U} pode={(c) => adm || minha(c)}
          onAbrir={setAberto} onSoltar={(id) => rodar(() => api.moverCartao(id, i))} />)}
      </main></>}
    {aba === "minhas" && <MinhasTarefas cartoes={dados.cartoes} eu={eu} U={U} onAbrir={setAberto} />}
    {aba === "biblioteca" && <Biblioteca dados={dados} eu={eu} rodar={rodar} />}
    {aba === "admin" && adm && <Admin dados={dados} eu={eu} rodar={rodar} />}
    {aba === "nova" && adm && <NovaTarefa dados={dados} quadroInicial={qid} rodar={rodar} onCriado={(q) => { setQuadroId(q); setAba("quadro"); }} />}
    {cartaoAberto && <Detalhe c={cartaoAberto} eu={eu} U={U} dados={dados} rodar={rodar} onFechar={() => setAberto(null)} />}
  </>);
}

function Login({ onEntrar }) {
  const [modo, setModo] = useState("entrar");
  const [demo, setDemo] = useState([]);
  const [f, setF] = useState({ nome: "", login: "", senha: "", senha2: "" });
  const [ok, setOk] = useState("");
  useEffect(() => { api.usuariosDemo().then(setDemo); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const entrar = async (cred) => { try { onEntrar(await api.entrar(cred)); } catch (e) { alert(e.message); } };
  const cadastrar = async () => {
    if (f.senha !== f.senha2) return alert("As senhas não conferem.");
    try {
      await api.cadastrar({ nome: f.nome, login: f.login, senha: f.senha });
      setOk("Cadastro enviado! Aguarde a aprovação do bolsista para entrar.");
      setModo("entrar"); setF({ nome: "", login: f.login, senha: "", senha2: "" });
    } catch (e) { alert(e.message); }
  };
  return (<div className="modal" style={{ margin: "6vh auto", maxWidth: 440 }}>
    <h1 className="logo f"><b>JURÍDICA</b> NA COLÔNIA PENAL <i>AGRÍCOLA</i></h1>
    <div className="log">JurisBoard · Projeto de extensão · UFCG</div>
    <div className="tabs" style={{ padding: 0, margin: "14px 0" }}>
      <button className={modo === "entrar" ? "on" : ""} onClick={() => setModo("entrar")}>Entrar</button>
      <button className={modo === "cadastro" ? "on" : ""} onClick={() => { setModo("cadastro"); setOk(""); }}>Criar conta</button>
    </div>
    {ok && modo === "entrar" && <p className="ok">{ok}</p>}
    {modo === "entrar" ? <form onSubmit={(e) => { e.preventDefault(); entrar({ login: f.login, senha: f.senha }); }}>
      <div className="row"><input placeholder="Usuário" autoComplete="username" value={f.login} onChange={set("login")} /></div>
      <div className="row"><input type="password" placeholder="Senha" autoComplete="current-password" value={f.senha} onChange={set("senha")} /></div>
      <div className="row"><button className="p" type="submit">Entrar</button></div>
    </form> : <form onSubmit={(e) => { e.preventDefault(); cadastrar(); }}>
      <div className="row"><input placeholder="Nome completo" value={f.nome} onChange={set("nome")} /></div>
      <div className="row"><input placeholder="Usuário (mín. 3 caracteres)" autoComplete="username" value={f.login} onChange={set("login")} /></div>
      <div className="row"><input type="password" placeholder="Senha (mín. 6 caracteres)" autoComplete="new-password" value={f.senha} onChange={set("senha")} /></div>
      <div className="row"><input type="password" placeholder="Repita a senha" autoComplete="new-password" value={f.senha2} onChange={set("senha2")} /></div>
      <p className="log">O cadastro cria uma conta de projetista e só passa a valer depois da aprovação do bolsista. Não informe dados de pessoas assistidas.</p>
      <div className="row"><button className="p" type="submit">Enviar cadastro</button></div>
    </form>}
    {MODO === "mock" && <div className="sec"><h3>Entrar rápido (demonstração · senha 123456)</h3>
      <div className="row">{demo.map((u) => <button key={u.login} onClick={() => entrar({ login: u.login, senha: "123456" })}>{u.nome.split(" ")[0]} · {u.perfil}</button>)}</div></div>}
  </div>);
}

function Coluna({ i, nome, cartoes, U, pode, onAbrir, onSoltar }) {
  const [sobre, setSobre] = useState(false);
  return (<section className={`col ${i === 3 ? "fin" : ""} ${sobre ? "over" : ""}`}
    onDragOver={(e) => { e.preventDefault(); setSobre(true); }} onDragLeave={() => setSobre(false)}
    onDrop={(e) => { e.preventDefault(); setSobre(false); const id = +e.dataTransfer.getData("text/plain"); if (id) onSoltar(id); }}>
    <h3>{nome}<span className="meta">{cartoes.length}</span></h3>
    {cartoes.map((c) => {
      const atrasado = c.prazo && c.prazo <= hoje() && c.coluna !== 3;
      return (<article key={c.id} className="card" draggable={pode(c)} onClick={() => onAbrir(c.id)}
        onDragStart={(e) => e.dataTransfer.setData("text/plain", String(c.id))}>
        <div>{c.responsaveis.map((r) => <Tag key={r} u={U(r)} />)}</div>
        <p>{c.titulo}</p>
        <div className="meta">
          <span className={atrasado ? "late" : ""}>{atrasado ? "⚠ " : ""}{fmt(c.prazo)}</span>
          {c.prioridade === "alta" && <span className="late">▲ alta</span>}
          {c.checklist?.length > 0 && <span>☑ {c.checklist.filter((i) => i.feito).length}/{c.checklist.length}</span>}
          {c.exigencias.length > 0 && <span className={c.entrega?.status === "aprovada" ? "ok" : ""}>📎 {c.entrega ? { enviada: "Entrega enviada", aprovada: "Entrega aprovada", devolvida: "Devolvida" }[c.entrega.status] : "Falta entregar"}</span>}
          {c.solicitacoes.some((s) => s.status === "pendente") && <span className="late">❓ solicitação</span>}
        </div></article>);
    })}
  </section>);
}

function Detalhe({ c, eu, U, dados, rodar, onFechar }) {
  const [f, setF] = useState({ link: "", texto: "", arquivo: null, rev: "", com: "", sd: "", st: TIPOS_SOLICITACAO[0] });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.files ? e.target.files[0] : e.target.value });
  const adm = eu.perfil === "bolsista", leitor = eu.perfil === "leitor";
  const pode = c.responsaveis.includes(eu.id) && c.coluna !== 3;
  const tem = (t) => c.exigencias.some((x) => x.tipo === t);
  const e = c.entrega;
  const feitos = c.checklist?.filter((i) => i.feito).length ?? 0;
  const finalizar = () => {
    if (c.checklist?.length && feitos < c.checklist.length && !confirm(`Há ${c.checklist.length - feitos} item(ns) do checklist sem marcar. Finalizar mesmo assim?`)) return;
    rodar(() => api.finalizarCartao(c.id));
  };
  return (<div className="ov" onClick={onFechar}><div className="modal" onClick={(ev) => ev.stopPropagation()}>
    <div className="row"><h2 className="sp">{c.titulo}</h2><button onClick={onFechar}>Fechar</button></div>
    <div>{c.responsaveis.map((r) => <Tag key={r} u={U(r)} />)} <span className="log">{COLUNAS[c.coluna]} · Prazo: {fmt(c.prazo)} · Prioridade: {PRIO[c.prioridade] ?? "média"}</span></div>
    <p>{c.descricao}</p>
    {!adm && !c.responsaveis.includes(eu.id) && <p className="log">Você não é responsável por este cartão: somente leitura.</p>}
    {adm && <div className="row">
      {c.coluna !== 3 ? <button className="p" onClick={finalizar}>✔ Finalizar tarefa</button> : <span className="ok">✔ Tarefa finalizada</span>}
      <button className="d" onClick={() => confirm("Excluir este cartão?") && rodar(async () => { await api.excluirCartao(c.id); onFechar(); })}>Excluir cartão</button></div>}
    {!adm && c.coluna === 3 && <p className="ok">✔ Tarefa finalizada pelo bolsista.</p>}
    {!adm && c.coluna !== 3 && c.responsaveis.includes(eu.id) && <p className="log">Quando terminar, envie a entrega (se houver). Quem finaliza a tarefa é o bolsista.</p>}

    {c.checklist?.length > 0 && <div className="sec"><h3>O que deve ser feito ({feitos}/{c.checklist.length})</h3>
      {c.checklist.map((it) => <label key={it.id} style={{ display: "flex", margin: "4px 0" }}>
        <input type="checkbox" checked={it.feito} disabled={!(adm || c.responsaveis.includes(eu.id)) || c.coluna === 3} onChange={() => rodar(() => api.alternarItem(c.id, it.id))} />
        <span style={{ textDecoration: it.feito ? "line-through" : "none", color: it.feito ? "var(--mu)" : "inherit" }}>{it.texto}</span></label>)}</div>}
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
      {(adm || c.responsaveis.includes(eu.id)) && <div className="row"><input placeholder="Escrever comentário" value={f.com} onChange={set("com")} />
        <button onClick={() => f.com.trim() && rodar(async () => { await api.comentar(c.id, f.com); setF({ ...f, com: "" }); })}>Comentar</button></div>}
    </div>
    <Dossie c={c} eu={eu} biblioteca={dados.biblioteca} rodar={rodar} />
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
