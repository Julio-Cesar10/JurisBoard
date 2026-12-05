import { useEffect, useState } from "react";
import { SENHA_DEMO } from "../constants.js";
import { MODO, api } from "../services";

const FORM_VAZIO = { nome: "", login: "", senha: "", senha2: "" };

export default function Login({ onEntrar }) {
  const [modo, setModo] = useState("entrar");
  const [demo, setDemo] = useState([]);
  const [form, setForm] = useState(FORM_VAZIO);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    api.usuariosDemo().then(setDemo);
  }, []);

  const campo = (nome) => (e) => setForm({ ...form, [nome]: e.target.value });
  const mudarModo = (novo) => {
    setModo(novo);
    setAviso("");
  };

  const entrar = async (credenciais) => {
    try {
      onEntrar(await api.entrar(credenciais));
    } catch (erro) {
      alert(erro.message);
    }
  };

  const cadastrar = async () => {
    if (form.senha !== form.senha2) return alert("As senhas não conferem.");
    try {
      await api.cadastrar({ nome: form.nome, login: form.login, senha: form.senha });
      setForm({ ...FORM_VAZIO, login: form.login });
      setModo("entrar");
      setAviso("Cadastro enviado! Aguarde a aprovação do bolsista para entrar.");
    } catch (erro) {
      alert(erro.message);
    }
  };

  return (
    <div className="modal" style={{ margin: "6vh auto", maxWidth: 440 }}>
      <img
        src="/logo.png"
        alt="Assistência Jurídica na Colônia Penal Agrícola"
        style={{ display: "block", margin: "0 auto 8px", height: 150, borderRadius: 6 }}
      />
      <h1 className="logo f" style={{ textAlign: "center" }}>
        <b>JURÍDICA</b> NA COLÔNIA PENAL <i>AGRÍCOLA</i>
      </h1>
      <div className="log">JurisBoard · Projeto de extensão · UFCG</div>
      <div className="tabs" style={{ padding: 0, margin: "14px 0" }}>
        <button className={modo === "entrar" ? "on" : ""} onClick={() => mudarModo("entrar")}>
          Entrar
        </button>
        <button className={modo === "cadastro" ? "on" : ""} onClick={() => mudarModo("cadastro")}>
          Criar conta
        </button>
      </div>
      {aviso && modo === "entrar" && <p className="ok">{aviso}</p>}

      {modo === "entrar" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            entrar({ login: form.login, senha: form.senha });
          }}
        >
          <div className="row">
            <input placeholder="Usuário" autoComplete="username" value={form.login} onChange={campo("login")} />
          </div>
          <div className="row">
            <input
              type="password"
              placeholder="Senha"
              autoComplete="current-password"
              value={form.senha}
              onChange={campo("senha")}
            />
          </div>
          <div className="row">
            <button className="p" type="submit">
              Entrar
            </button>
          </div>
        </form>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            cadastrar();
          }}
        >
          <div className="row">
            <input placeholder="Nome completo" value={form.nome} onChange={campo("nome")} />
          </div>
          <div className="row">
            <input
              placeholder="Usuário (mín. 3 caracteres)"
              autoComplete="username"
              value={form.login}
              onChange={campo("login")}
            />
          </div>
          <div className="row">
            <input
              type="password"
              placeholder="Senha (mín. 6 caracteres)"
              autoComplete="new-password"
              value={form.senha}
              onChange={campo("senha")}
            />
          </div>
          <div className="row">
            <input
              type="password"
              placeholder="Repita a senha"
              autoComplete="new-password"
              value={form.senha2}
              onChange={campo("senha2")}
            />
          </div>
          <p className="log">
            O cadastro cria uma conta de projetista e só passa a valer depois da aprovação do bolsista. Não informe
            dados de pessoas assistidas.
          </p>
          <div className="row">
            <button className="p" type="submit">
              Enviar cadastro
            </button>
          </div>
        </form>
      )}

      {MODO === "mock" && (
        <div className="sec">
          <h3>Entrar rápido (demonstração · senha {SENHA_DEMO})</h3>
          <div className="row">
            {demo.map((u) => (
              <button key={u.login} onClick={() => entrar({ login: u.login, senha: SENHA_DEMO })}>
                {u.nome.split(" ")[0]} · {u.perfil}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
