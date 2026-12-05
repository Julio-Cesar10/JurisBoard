// Constantes do domínio usadas pelo backend e pelo front-end (fonte única, sem números mágicos).

export const COLUNA = Object.freeze({ A_FAZER: 0, EM_ANDAMENTO: 1, EM_REVISAO: 2, CONCLUIDO: 3 });
export const NOMES_COLUNAS = Object.freeze(["A fazer", "Em andamento", "Em revisão", "Concluído"]);

export const PERFIL = Object.freeze({ BOLSISTA: "bolsista", PROJETISTA: "projetista", LEITOR: "leitor" });
export const PERFIS = Object.freeze(Object.values(PERFIL));

export const TIPOS_ENTREGA = Object.freeze(["arquivo", "link", "texto"]);
export const NOME_ENTREGA = Object.freeze({ arquivo: "arquivo", link: "link", texto: "resposta escrita" });
export const STATUS_ENTREGA = Object.freeze({ ENVIADA: "enviada", APROVADA: "aprovada", DEVOLVIDA: "devolvida" });

export const PRIORIDADES = Object.freeze(["baixa", "media", "alta"]);
export const TIPO_PRORROGACAO = "Prorrogação de prazo";
export const TIPOS_SOLICITACAO = Object.freeze(["Dúvida ou ajuda", TIPO_PRORROGACAO, "Material ou recurso", "Outro"]);

export const TIPOS_BIBLIOTECA = Object.freeze(["legislacao", "decisao", "sumula", "entendimento"]);
export const SECOES_DOSSIE = Object.freeze(["legislacao", "jurisprudencia"]);
