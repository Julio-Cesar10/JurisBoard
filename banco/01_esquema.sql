-- JurisBoard · esquema do banco (MySQL 8 / MariaDB 10.5+) · utf8mb4 · InnoDB
-- Não cria o banco: use `npm run banco:criar` (backend) ou crie manualmente e execute este arquivo.

CREATE TABLE IF NOT EXISTS usuarios (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome        VARCHAR(120) NOT NULL,
  login       VARCHAR(40)  NOT NULL,
  senha_hash  VARCHAR(100) NOT NULL,
  perfil      ENUM('bolsista','projetista','leitor') NOT NULL,
  cor         CHAR(7)      NOT NULL DEFAULT '#5b9a3a',
  ativo       TINYINT(1)   NOT NULL DEFAULT 1,
  pendente    TINYINT(1)   NOT NULL DEFAULT 0,
  criado_em   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_usuarios_login (login)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sessoes (
  token_hash  CHAR(64) PRIMARY KEY,
  usuario_id  INT UNSIGNED NOT NULL,
  criada_em   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expira_em   DATETIME NOT NULL,
  KEY ix_sessoes_usuario (usuario_id),
  CONSTRAINT fk_sessoes_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS acessos (            -- registro de acessos (RNF03)
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id  INT UNSIGNED NULL,
  login       VARCHAR(40)  NOT NULL,
  ip          VARCHAR(64)  NOT NULL,
  sucesso     TINYINT(1)   NOT NULL,
  data_hora   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_acessos_busca (login, ip, sucesso, data_hora)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS quadros (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome        VARCHAR(120) NOT NULL,
  descricao   VARCHAR(500) NOT NULL DEFAULT '',
  arquivado   TINYINT(1)   NOT NULL DEFAULT 0,
  criado_por  INT UNSIGNED NULL,
  criado_em   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_quadros_criador FOREIGN KEY (criado_por) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS quadro_participantes (
  quadro_id   INT UNSIGNED NOT NULL,
  usuario_id  INT UNSIGNED NOT NULL,
  PRIMARY KEY (quadro_id, usuario_id),
  CONSTRAINT fk_qp_quadro  FOREIGN KEY (quadro_id)  REFERENCES quadros(id)  ON DELETE CASCADE,
  CONSTRAINT fk_qp_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS colunas (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  quadro_id   INT UNSIGNED NOT NULL,
  nome        VARCHAR(60)  NOT NULL,
  posicao     TINYINT UNSIGNED NOT NULL,
  e_conclusao TINYINT(1)   NOT NULL DEFAULT 0,
  UNIQUE KEY uq_colunas_posicao (quadro_id, posicao),
  CONSTRAINT fk_colunas_quadro FOREIGN KEY (quadro_id) REFERENCES quadros(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS cartoes (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  quadro_id     INT UNSIGNED NOT NULL,
  coluna_id     INT UNSIGNED NOT NULL,
  titulo        VARCHAR(200) NOT NULL,
  descricao     TEXT NOT NULL,
  prazo         DATE NULL,
  prioridade    ENUM('baixa','media','alta') NOT NULL DEFAULT 'media',
  posicao       INT NOT NULL DEFAULT 0,
  criado_por    INT UNSIGNED NULL,
  criado_em     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  concluido_em  DATETIME NULL,
  KEY ix_cartoes_quadro (quadro_id),
  CONSTRAINT fk_cartoes_quadro  FOREIGN KEY (quadro_id)  REFERENCES quadros(id) ON DELETE CASCADE,
  CONSTRAINT fk_cartoes_coluna  FOREIGN KEY (coluna_id)  REFERENCES colunas(id),
  CONSTRAINT fk_cartoes_criador FOREIGN KEY (criado_por) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS cartao_responsaveis (
  cartao_id   INT UNSIGNED NOT NULL,
  usuario_id  INT UNSIGNED NOT NULL,
  PRIMARY KEY (cartao_id, usuario_id),
  CONSTRAINT fk_cr_cartao  FOREIGN KEY (cartao_id)  REFERENCES cartoes(id)  ON DELETE CASCADE,
  CONSTRAINT fk_cr_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS checklist_itens (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cartao_id   INT UNSIGNED NOT NULL,
  texto       VARCHAR(200) NOT NULL,
  feito       TINYINT(1)   NOT NULL DEFAULT 0,
  posicao     INT          NOT NULL DEFAULT 0,
  KEY ix_checklist_cartao (cartao_id),
  CONSTRAINT fk_chk_cartao FOREIGN KEY (cartao_id) REFERENCES cartoes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS exigencias_entrega (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cartao_id   INT UNSIGNED NOT NULL,
  tipo        ENUM('arquivo','link','texto') NOT NULL,
  obrigatoria TINYINT(1) NOT NULL DEFAULT 1,
  UNIQUE KEY uq_exigencia (cartao_id, tipo),
  CONSTRAINT fk_exig_cartao FOREIGN KEY (cartao_id) REFERENCES cartoes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS entregas (            -- cada envio é uma versão; vale a de maior id
  id                 INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cartao_id          INT UNSIGNED NOT NULL,
  usuario_id         INT UNSIGNED NOT NULL,
  link               VARCHAR(1000) NOT NULL DEFAULT '',
  texto              TEXT NOT NULL,
  status             ENUM('enviada','aprovada','devolvida') NOT NULL DEFAULT 'enviada',
  enviada_em         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  revisada_em        DATETIME NULL,
  comentario_revisao VARCHAR(1000) NOT NULL DEFAULT '',
  KEY ix_entregas_cartao (cartao_id),
  CONSTRAINT fk_ent_cartao  FOREIGN KEY (cartao_id)  REFERENCES cartoes(id)  ON DELETE CASCADE,
  CONSTRAINT fk_ent_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS anexos (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cartao_id   INT UNSIGNED NOT NULL,
  entrega_id  INT UNSIGNED NULL,
  nome        VARCHAR(255) NOT NULL,
  tipo        VARCHAR(120) NOT NULL DEFAULT '',
  tamanho     BIGINT UNSIGNED NOT NULL,
  caminho     VARCHAR(255) NOT NULL,
  enviado_por INT UNSIGNED NULL,
  enviado_em  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_anexos_cartao (cartao_id),
  CONSTRAINT fk_anx_cartao  FOREIGN KEY (cartao_id)  REFERENCES cartoes(id)  ON DELETE CASCADE,
  CONSTRAINT fk_anx_entrega FOREIGN KEY (entrega_id) REFERENCES entregas(id) ON DELETE SET NULL,
  CONSTRAINT fk_anx_usuario FOREIGN KEY (enviado_por) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS solicitacoes (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cartao_id      INT UNSIGNED NOT NULL,
  solicitante_id INT UNSIGNED NOT NULL,
  tipo           ENUM('Dúvida ou ajuda','Prorrogação de prazo','Material ou recurso','Outro') NOT NULL,
  descricao      VARCHAR(2000) NOT NULL,
  status         ENUM('pendente','atendida','recusada') NOT NULL DEFAULT 'pendente',
  resposta       VARCHAR(2000) NOT NULL DEFAULT '',
  novo_prazo     DATE NULL,
  criada_em      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  respondida_em  DATETIME NULL,
  KEY ix_sol_cartao (cartao_id),
  CONSTRAINT fk_sol_cartao FOREIGN KEY (cartao_id)      REFERENCES cartoes(id)  ON DELETE CASCADE,
  CONSTRAINT fk_sol_usuario FOREIGN KEY (solicitante_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS comentarios (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cartao_id   INT UNSIGNED NOT NULL,
  usuario_id  INT UNSIGNED NOT NULL,
  texto       VARCHAR(2000) NOT NULL,
  criado_em   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_com_cartao (cartao_id),
  CONSTRAINT fk_com_cartao  FOREIGN KEY (cartao_id)  REFERENCES cartoes(id)  ON DELETE CASCADE,
  CONSTRAINT fk_com_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS historico (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cartao_id   INT UNSIGNED NOT NULL,
  usuario_id  INT UNSIGNED NOT NULL,
  acao        VARCHAR(300) NOT NULL,
  data_hora   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_hist_cartao (cartao_id),
  CONSTRAINT fk_hist_cartao  FOREIGN KEY (cartao_id)  REFERENCES cartoes(id)  ON DELETE CASCADE,
  CONSTRAINT fk_hist_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS notificacoes (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id  INT UNSIGNED NOT NULL,
  cartao_id   INT UNSIGNED NULL,
  mensagem    VARCHAR(400) NOT NULL,
  chave       VARCHAR(80) NULL,                   -- evita duplicar avisos de prazo (RN08)
  criada_em   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  lida_em     DATETIME NULL,
  UNIQUE KEY uq_notif_chave (usuario_id, chave),
  KEY ix_notif_usuario (usuario_id, criada_em),
  CONSTRAINT fk_not_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  CONSTRAINT fk_not_cartao  FOREIGN KEY (cartao_id)  REFERENCES cartoes(id)  ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS disciplinas (
  id    INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome  VARCHAR(80) NOT NULL,
  UNIQUE KEY uq_disciplinas_nome (nome)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS biblioteca_itens (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tipo          ENUM('legislacao','decisao','sumula','entendimento') NOT NULL,
  titulo        VARCHAR(250) NOT NULL,
  orgao         VARCHAR(120) NOT NULL DEFAULT '',
  numero        VARCHAR(60)  NOT NULL DEFAULT '',
  data_decisao  DATE NULL,
  ementa        TEXT NOT NULL,
  link          VARCHAR(1000) NOT NULL DEFAULT '',
  disciplina_id INT UNSIGNED NULL,
  assunto       VARCHAR(120) NOT NULL DEFAULT '',
  criado_por    INT UNSIGNED NULL,
  criado_em     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_bib_disc    FOREIGN KEY (disciplina_id) REFERENCES disciplinas(id) ON DELETE SET NULL,
  CONSTRAINT fk_bib_criador FOREIGN KEY (criado_por)    REFERENCES usuarios(id)    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS biblioteca_favoritos (
  item_id     INT UNSIGNED NOT NULL,
  usuario_id  INT UNSIGNED NOT NULL,
  PRIMARY KEY (item_id, usuario_id),
  CONSTRAINT fk_fav_item    FOREIGN KEY (item_id)    REFERENCES biblioteca_itens(id) ON DELETE CASCADE,
  CONSTRAINT fk_fav_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id)         ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS biblioteca_notas (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  item_id     INT UNSIGNED NOT NULL,
  usuario_id  INT UNSIGNED NOT NULL,
  texto       VARCHAR(2000) NOT NULL,
  criada_em   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_notas_item (item_id),
  CONSTRAINT fk_nota_item    FOREIGN KEY (item_id)    REFERENCES biblioteca_itens(id) ON DELETE CASCADE,
  CONSTRAINT fk_nota_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id)         ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS dossies (             -- no máximo um por cartão (RN13)
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cartao_id   INT UNSIGNED NOT NULL,
  resumo      TEXT NOT NULL,
  doutrina    TEXT NOT NULL,
  anotacoes   TEXT NOT NULL,
  UNIQUE KEY uq_dossie_cartao (cartao_id),
  CONSTRAINT fk_dos_cartao FOREIGN KEY (cartao_id) REFERENCES cartoes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS dossie_itens (
  dossie_id   INT UNSIGNED NOT NULL,
  item_id     INT UNSIGNED NOT NULL,
  secao       ENUM('legislacao','jurisprudencia') NOT NULL,
  PRIMARY KEY (dossie_id, item_id, secao),
  CONSTRAINT fk_di_dossie FOREIGN KEY (dossie_id) REFERENCES dossies(id)          ON DELETE CASCADE,
  CONSTRAINT fk_di_item   FOREIGN KEY (item_id)   REFERENCES biblioteca_itens(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
