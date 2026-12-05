import { useState } from "react";
import Coluna from "../componentes/Coluna.jsx";
import { NOMES_COLUNAS, PERFIL } from "../constants.js";
import { api } from "../services";
import { FILTRO_MEUS_CARTOES, escolherQuadro, filtrarCartoes } from "../utils/filtros.js";
import { ehBolsista, podeAtuar } from "@compartilhado/regras.js";

export default function Quadro({ dados, eu, quadroId, aoEscolherQuadro, aoAbrirCartao, aoNovaTarefa, executar }) {
  const [responsavel, setResponsavel] = useState(0);
  const [busca, setBusca] = useState("");
  const [prazo, setPrazo] = useState("");

  const quadros = dados.quadros.filter((q) => !q.arquivado);
  const quadroAtivo = escolherQuadro(dados.quadros, quadroId);
  const projetistas = dados.usuarios.filter((u) => u.perfil === PERFIL.PROJETISTA && u.ativo !== false);
  const chip = (valor) => "chip " + (responsavel === valor ? "on" : "");

  return (
    <>
      <div className="bar">
        {quadros.length > 1 && (
          <select aria-label="Quadro" value={quadroAtivo} onChange={(e) => aoEscolherQuadro(Number(e.target.value))}>
            {quadros.map((q) => (
              <option key={q.id} value={q.id}>
                {q.nome}
              </option>
            ))}
          </select>
        )}
        <button className={chip(0)} onClick={() => setResponsavel(0)}>
          Todos
        </button>
        {projetistas.map((u) => (
          <button
            key={u.id}
            className={chip(u.id)}
            style={{ borderLeft: `6px solid ${u.cor}` }}
            onClick={() => setResponsavel(u.id)}
          >
            {u.nome.split(" ")[0]}
          </button>
        ))}
        {eu.perfil === PERFIL.PROJETISTA && (
          <button className={chip(FILTRO_MEUS_CARTOES)} onClick={() => setResponsavel(FILTRO_MEUS_CARTOES)}>
            Meus cartões
          </button>
        )}
        <input
          aria-label="Buscar"
          placeholder="Buscar por título"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        <select aria-label="Prazo" value={prazo} onChange={(e) => setPrazo(e.target.value)}>
          <option value="">Todos os prazos</option>
          <option value="atrasados">Vencidos ou hoje</option>
          <option value="semana">Próximos 7 dias</option>
        </select>
        <span className="sp" />
        {ehBolsista(eu) && quadroAtivo && (
          <button className="p" onClick={aoNovaTarefa}>
            + Nova tarefa
          </button>
        )}
      </div>
      {!quadroAtivo && <p style={{ padding: "0 20px" }}>Você ainda não participa de nenhum quadro.</p>}
      <main className="board">
        {NOMES_COLUNAS.map((nome, posicao) => (
          <Coluna
            key={posicao}
            posicao={posicao}
            nome={nome}
            usuarios={dados.usuarios}
            cartoes={filtrarCartoes(dados.cartoes, {
              quadroId: quadroAtivo,
              coluna: posicao,
              responsavel,
              busca,
              prazo,
              usuarioId: eu.id,
            })}
            podeMover={(cartao) => podeAtuar(eu, cartao)}
            aoAbrir={aoAbrirCartao}
            aoSoltar={(id) => executar(() => api.moverCartao(id, posicao))}
          />
        ))}
      </main>
    </>
  );
}
