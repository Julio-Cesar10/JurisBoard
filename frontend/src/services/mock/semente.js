import { COLUNA, PERFIL, STATUS_ENTREGA } from "@compartilhado/constantes.js";
import { SENHA_DEMO } from "../../constants.js";
import { emDias } from "../../utils/formatacao.js";
import { hashSenha } from "./senha.js";

const agora = () => new Date().toISOString();

const usuario = (id, nome, login, perfil, cor) => ({
  id,
  nome,
  login,
  perfil,
  cor,
  ativo: true,
  pendente: false,
  senhaHash: hashSenha(SENHA_DEMO),
});

const cartao = ({
  id,
  titulo,
  descricao,
  coluna,
  prazo = null,
  responsaveis,
  exigencias = [],
  entrega = null,
  checklist = [],
  prioridade = "media",
}) => ({
  id,
  quadroId: 1,
  titulo,
  descricao,
  coluna,
  prazo,
  prioridade,
  responsaveis,
  exigencias,
  checklist,
  entrega,
  solicitacoes: [],
  comentarios: [],
  dossie: null,
  historico: [{ quem: "Julio", em: agora(), acao: "criou o cartão" }],
});

const itemDaBiblioteca = (id, tipo, titulo, orgao, numero, ementa, link, disciplina, assunto) => ({
  id,
  tipo,
  titulo,
  orgao,
  numero,
  dataDecisao: "",
  ementa,
  link,
  disciplina,
  assunto,
  criadoPor: 1,
  favoritos: [],
  notas: [],
});

// Dados de exemplo da demonstração (a base real começa vazia e tem o primeiro bolsista criado por script).
export function criarSemente() {
  return {
    proximoId: 100,
    usuarios: [
      usuario(1, "Julio (bolsista)", "julio", PERFIL.BOLSISTA, "#e0aa3e"),
      usuario(2, "Ana", "ana", PERFIL.PROJETISTA, "#5b9a3a"),
      usuario(3, "Bruno", "bruno", PERFIL.PROJETISTA, "#7fb7d9"),
      usuario(4, "Carla", "carla", PERFIL.PROJETISTA, "#d98fb0"),
      usuario(5, "Profa. Coordenadora", "profa", PERFIL.LEITOR, "#bbbbbb"),
    ],
    quadros: [{ id: 1, nome: "2026.2 — Atendimento", descricao: "", arquivado: false, participantes: [1, 2, 3, 4, 5] }],
    cartoes: [
      cartao({
        id: 1,
        titulo: "Resumo sobre progressão de regime",
        descricao: "Resumo de 2 páginas com base na Lei de Execução Penal.",
        coluna: COLUNA.EM_ANDAMENTO,
        prazo: emDias(4),
        responsaveis: [2],
        prioridade: "alta",
        exigencias: [
          { tipo: "arquivo", obrigatoria: true },
          { tipo: "link", obrigatoria: false },
        ],
        checklist: ["Ler os arts. 112 a 114 da LEP", "Redigir o resumo (2 páginas)", "Anexar o arquivo final"].map(
          (texto, i) => ({ id: i + 1, texto, feito: i === 0 }),
        ),
      }),
      cartao({
        id: 2,
        titulo: "Modelo de petição de remição de pena",
        descricao: "Revisar o modelo e anexar a versão final.",
        coluna: COLUNA.A_FAZER,
        prazo: emDias(0),
        responsaveis: [3, 4],
        exigencias: [{ tipo: "arquivo", obrigatoria: true }],
      }),
      cartao({
        id: 3,
        titulo: "Pesquisar súmulas do STJ sobre execução penal",
        descricao: "Listar as súmulas e escrever uma síntese.",
        coluna: COLUNA.EM_REVISAO,
        prazo: emDias(-3),
        responsaveis: [4],
        exigencias: [
          { tipo: "texto", obrigatoria: true },
          { tipo: "link", obrigatoria: true },
        ],
        entrega: {
          status: STATUS_ENTREGA.ENVIADA,
          usuarioId: 4,
          link: "https://www.stj.jus.br/",
          texto: "Síntese das súmulas 439, 471 e 520.",
          arquivoNome: "",
          enviadaEm: agora(),
        },
      }),
      cartao({
        id: 4,
        titulo: "Organizar a pasta de modelos do projeto",
        descricao: "Tarefa simples, sem entrega.",
        coluna: COLUNA.A_FAZER,
        responsaveis: [2],
      }),
    ],
    notificacoes: [
      {
        id: 1,
        usuarioId: 2,
        cartaoId: 1,
        mensagem: "Você foi marcado(a) na tarefa “Resumo sobre progressão de regime”",
        lida: false,
      },
    ],
    disciplinas: ["Direito Penal", "Execução Penal", "Processo Penal", "Direito Constitucional"],
    biblioteca: [
      itemDaBiblioteca(
        901,
        "legislacao",
        "Lei de Execução Penal — remição (art. 126)",
        "Lei 7.210/1984",
        "art. 126",
        "Trata da remição de parte da pena pelo trabalho ou pelo estudo.",
        "https://www.planalto.gov.br/ccivil_03/leis/l7210.htm",
        "Execução Penal",
        "Remição",
      ),
      itemDaBiblioteca(
        902,
        "sumula",
        "Súmula Vinculante 56",
        "STF",
        "SV 56",
        "Sobre a falta de vaga em estabelecimento adequado e a manutenção em regime mais gravoso.",
        "",
        "Execução Penal",
        "Regime prisional",
      ),
      itemDaBiblioteca(
        903,
        "sumula",
        "Súmula 471",
        "STJ",
        "S. 471",
        "Progressão de regime para crimes hediondos cometidos antes da Lei 11.464/2007.",
        "",
        "Execução Penal",
        "Progressão de regime",
      ),
    ],
  };
}
