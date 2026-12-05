import Tag from "../../componentes/Tag.jsx";
import Dossie from "../Dossie.jsx";
import Checklist from "./Checklist.jsx";
import Comentarios from "./Comentarios.jsx";
import Entrega from "./Entrega.jsx";
import Solicitacoes from "./Solicitacoes.jsx";
import { NOMES_COLUNAS, ROTULO_PRIORIDADE, STATUS_ENTREGA } from "../../constants.js";
import { api } from "../../services";
import { formatarData, formatarPrazo } from "../../utils/formatacao.js";
import { ehBolsista, ehProjetista, ehResponsavel, estaFinalizado, podeAtuar } from "@compartilhado/regras.js";

// Janela do cartão. Cada seção é um componente próprio; aqui ficam só as permissões e a composição.
export default function CartaoDetalhe({ cartao: c, eu, usuarios, biblioteca, executar, aoFechar }) {
  const bolsista = ehBolsista(eu);
  const atua = podeAtuar(eu, c);
  const finalizado = estaFinalizado(c);
  const projetistaDoCartao = ehProjetista(eu) && ehResponsavel(eu, c) && !finalizado;
  const podeEnviar = projetistaDoCartao && c.exigencias.length > 0 && c.entrega?.status !== STATUS_ENTREGA.APROVADA;

  const finalizar = () => {
    const pendentes = c.checklist.filter((i) => !i.feito).length;
    if (pendentes > 0 && !confirm(`Há ${pendentes} item(ns) do checklist sem marcar. Finalizar mesmo assim?`)) return;
    executar(() => api.finalizarCartao(c.id));
  };
  const excluir = () => {
    if (!confirm("Excluir este cartão?")) return;
    executar(async () => {
      await api.excluirCartao(c.id);
      aoFechar();
    });
  };

  return (
    <div className="ov" onClick={aoFechar}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="row">
          <h2 className="sp">{c.titulo}</h2>
          <button onClick={aoFechar}>Fechar</button>
        </div>
        <div>
          {c.responsaveis.map((id) => (
            <Tag key={id} usuario={usuarios.find((u) => u.id === id)} />
          ))}{" "}
          <span className="log">
            {NOMES_COLUNAS[c.coluna]} · Prazo: {formatarPrazo(c.prazo)} · Prioridade:{" "}
            {ROTULO_PRIORIDADE[c.prioridade] ?? "média"}
          </span>
        </div>
        <p>{c.descricao}</p>
        {!atua && <p className="log">Você não é responsável por este cartão: somente leitura.</p>}

        {bolsista && (
          <div className="row">
            {finalizado ? (
              <span className="ok">✔ Tarefa finalizada</span>
            ) : (
              <button className="p" onClick={finalizar}>
                ✔ Finalizar tarefa
              </button>
            )}
            <button className="d" onClick={excluir}>
              Excluir cartão
            </button>
          </div>
        )}
        {!bolsista && finalizado && <p className="ok">✔ Tarefa finalizada pelo bolsista.</p>}
        {projetistaDoCartao && (
          <p className="log">Quando terminar, envie a entrega (se houver). Quem finaliza a tarefa é o bolsista.</p>
        )}

        <Checklist
          itens={c.checklist}
          editavel={atua && !finalizado}
          aoAlternar={(itemId) => executar(() => api.alternarItem(c.id, itemId))}
        />
        <Entrega cartao={c} usuarios={usuarios} podeRevisar={bolsista} podeEnviar={podeEnviar} executar={executar} />
        <Solicitacoes
          cartao={c}
          usuarios={usuarios}
          podeResponder={bolsista}
          podeAbrir={projetistaDoCartao}
          executar={executar}
        />
        <Comentarios cartao={c} usuarios={usuarios} podeComentar={atua} executar={executar} />
        <Dossie c={c} eu={eu} biblioteca={biblioteca} executar={executar} />

        <div className="sec">
          <h3>Histórico</h3>
          <div className="log">
            {c.historico.map((h, i) => (
              <div key={i}>
                {formatarData(h.em)} · {h.quem} {h.acao}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
