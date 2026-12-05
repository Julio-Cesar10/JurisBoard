import { useEffect, useState } from "react";
import Abas from "./componentes/Abas.jsx";
import Cabecalho from "./componentes/Cabecalho.jsx";
import { useDados } from "./hooks/useDados.js";
import { useSessao } from "./hooks/useSessao.js";
import { api } from "./services";
import Admin from "./telas/Admin.jsx";
import Biblioteca from "./telas/Biblioteca.jsx";
import CartaoDetalhe from "./telas/cartao/CartaoDetalhe.jsx";
import Login from "./telas/Login.jsx";
import MinhasTarefas from "./telas/MinhasTarefas.jsx";
import NovaTarefa from "./telas/NovaTarefa.jsx";
import Quadro from "./telas/Quadro.jsx";
import { escolherQuadro } from "./utils/filtros.js";
import { ehBolsista } from "@compartilhado/regras.js";

// Casca da aplicação: sessão, dados, navegação por abas e janela do cartão aberto.
export default function App() {
  const sessao = useSessao();
  const { dados, recarregar, executar } = useDados(sessao.expirou);
  const [aba, setAba] = useState("quadro");
  const [quadroId, setQuadroId] = useState(null);
  const [cartaoAbertoId, setCartaoAbertoId] = useState(null);
  const eu = sessao.usuario;

  useEffect(() => {
    if (eu) recarregar().catch(sessao.expirou);
  }, [eu, recarregar, sessao.expirou]);

  if (!sessao.pronto) return null;
  if (!eu) return <Login onEntrar={sessao.entrar} />;

  const bolsista = ehBolsista(eu);
  const cartaoAberto = dados.cartoes.find((c) => c.id === cartaoAbertoId);
  const abrirNotificacao = (n) =>
    executar(async () => {
      await api.marcarLida(n.id);
      if (n.cartaoId) setCartaoAbertoId(n.cartaoId);
      else setAba("admin");
    });
  const sair = async () => {
    await sessao.sair();
    setCartaoAbertoId(null);
  };

  return (
    <>
      <Cabecalho usuario={eu} notificacoes={dados.notificacoes} aoAbrirNotificacao={abrirNotificacao} aoSair={sair} />
      <Abas
        ativa={aba}
        aoMudar={setAba}
        bolsista={bolsista}
        pendentes={dados.usuarios.filter((u) => u.pendente).length}
      />
      <div className="notice">
        Não registre nome, documentos ou qualquer dado que identifique pessoas assistidas (LGPD). A biblioteca aceita
        apenas material público.
      </div>

      {aba === "quadro" && (
        <Quadro
          dados={dados}
          eu={eu}
          quadroId={quadroId}
          aoEscolherQuadro={setQuadroId}
          aoAbrirCartao={setCartaoAbertoId}
          aoNovaTarefa={() => setAba("nova")}
          executar={executar}
        />
      )}
      {aba === "minhas" && (
        <MinhasTarefas cartoes={dados.cartoes} eu={eu} usuarios={dados.usuarios} onAbrir={setCartaoAbertoId} />
      )}
      {aba === "biblioteca" && <Biblioteca dados={dados} eu={eu} executar={executar} />}
      {aba === "admin" && bolsista && <Admin dados={dados} eu={eu} executar={executar} />}
      {aba === "nova" && bolsista && (
        <NovaTarefa
          dados={dados}
          quadroInicial={escolherQuadro(dados.quadros, quadroId)}
          executar={executar}
          onCriado={(id) => {
            setQuadroId(id);
            setAba("quadro");
          }}
        />
      )}

      {cartaoAberto && (
        <CartaoDetalhe
          cartao={cartaoAberto}
          eu={eu}
          usuarios={dados.usuarios}
          biblioteca={dados.biblioteca}
          executar={executar}
          aoFechar={() => setCartaoAbertoId(null)}
        />
      )}
    </>
  );
}
