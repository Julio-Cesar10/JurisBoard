# Arquitetura do JurisBoard

## Visão geral

Aplicação web cliente-servidor. O navegador usa a interface React; ela conversa com uma API REST (Node.js + Express) que grava em MySQL e guarda os anexos numa pasta do servidor.

```
Navegador (React/Vite)  ──HTTP/JSON──►  API Express  ──SQL──►  MySQL
                                           │
                                           └──► storage/anexos (arquivos)
```

Pastas do repositório: `frontend/` (interface), `backend/` (API), `compartilhado/` (regras e constantes do domínio usadas pelos dois), `banco/` (SQL), `docs/` (documentação), `scripts/` (atalhos Windows).

## Camadas do backend (RNF09)

| Camada | Pasta | Responsabilidade | Pode acessar |
|---|---|---|---|
| Rotas | `src/rotas` | Receber a requisição, chamar o serviço, devolver HTTP | serviços |
| Middleware | `src/middleware` | Sessão, origem (CSRF), upload, tratamento de erros | serviços de auth |
| Serviços | `src/servicos` | Casos de uso e transações; aplicam as regras RN01–RN13 | repositórios, domínio |
| Domínio (compartilhado) | `../compartilhado` | Regras puras (permissões, conclusão, entrega) e constantes (colunas, perfis, tipos), sem banco e sem HTTP | nada externo |
| Repositórios | `src/repositorios` | **Únicos** pontos que executam SQL | banco |
| Infra | `src/infra`, `src/db.js` | Pool MySQL, transações, pasta de arquivos, migrações | — |

Decisões que sustentam a organização:

- **Regras puras e uma única fonte da verdade**: `compartilhado/regras.js` não conhece banco, HTTP nem tela, então é testado sem infraestrutura (`tests/regras.test.js`). O backend e o modo demonstração do front-end importam o **mesmo** arquivo, o que elimina regras duplicadas.
- **Sem números mágicos**: posições de coluna, perfis e tipos vêm de `compartilhado/constantes.js` (`COLUNA.CONCLUIDO` em vez de `3`).
- **Injeção de dependências simples**: `app.js` monta os serviços recebendo `db`, `config` e `armazenamento`; os testes usam o mesmo `criarApp` com outro banco e outra pasta.
- **Transações nos casos de uso**: toda operação que altera mais de uma tabela roda em `db.transaction`, junto com histórico e notificações. Falhou, nada é gravado.
- **Autorização no servidor**: o front-end esconde botões, mas quem decide é o serviço (`exigirBolsista`, `exigirAtuar`, `validarMovimento`).
- **Sem N+1**: `servicos/montagem.js` monta todos os cartões com uma consulta por tabela filha.
- **Erros previsíveis**: `ErroApp(status, mensagem)` com mensagens em português; erros inesperados viram 500 sem vazar detalhes.

## Front-end

```
src/
  App.jsx             casca: sessão, dados, abas e janela do cartão
  hooks/              useSessao (login/sessão) e useDados (carregar e executar ações)
  componentes/        peças reutilizáveis: Cabecalho, Abas, Coluna, CartaoResumo, Tag
  telas/              Login, Quadro, NovaTarefa, MinhasTarefas, Biblioteca, Admin, Dossie
  telas/cartao/       janela do cartão dividida em seções: Checklist, Entrega, Solicitacoes, Comentarios
  utils/              funções puras (formatacao, filtros) com testes
  services/           index.js escolhe mockApi (demonstração) ou httpApi (API real) por VITE_API
```

As telas só conhecem a interface `api`. O `mockApi` guarda apenas a persistência simulada: as regras vêm de `compartilhado/`, as mesmas do backend. Se o `localStorage` estiver bloqueado, a demonstração continua em memória e avisa no console.

## Modelo de dados

```mermaid
erDiagram
  usuarios ||--o{ sessoes : tem
  quadros ||--|{ colunas : possui
  quadros ||--o{ quadro_participantes : reune
  usuarios ||--o{ quadro_participantes : participa
  quadros ||--o{ cartoes : contem
  colunas ||--o{ cartoes : posiciona
  cartoes ||--o{ cartao_responsaveis : "etiqueta"
  usuarios ||--o{ cartao_responsaveis : responde
  cartoes ||--o{ checklist_itens : "o que fazer"
  cartoes ||--o{ exigencias_entrega : exige
  cartoes ||--o{ entregas : recebe
  entregas ||--o{ anexos : "arquivo"
  cartoes ||--o{ solicitacoes : pedidos
  cartoes ||--o{ comentarios : comentarios
  cartoes ||--o{ historico : historico
  usuarios ||--o{ notificacoes : recebe
  cartoes ||--o| dossies : "dossiê (1:1)"
  dossies ||--o{ dossie_itens : vincula
  biblioteca_itens ||--o{ dossie_itens : "usado em"
  disciplinas ||--o{ biblioteca_itens : classifica
  biblioteca_itens ||--o{ biblioteca_favoritos : favorito
  biblioteca_itens ||--o{ biblioteca_notas : anotacao
```

O esquema completo está em `banco/01_esquema.sql`. Cada envio de entrega é uma linha em `entregas` (versões); vale a de maior `id`. Todas as datas são gravadas em UTC; "hoje" (prazos) é calculado no fuso `TZ_APP`.

## Segurança (RNF03, RNF04, RNF10)

- Senhas com **bcrypt**; sessão por token aleatório de 256 bits, guardado só como hash SHA-256 no banco; cookie `HttpOnly`, `SameSite=Lax` e `Secure` quando houver HTTPS.
- **Limite de tentativas de login** por usuário e por IP, com registro de acessos (`acessos`).
- Verificação de **origem** em requisições que alteram dados (defesa extra contra CSRF) e cabeçalhos do **helmet** (CSP, nosniff etc.).
- Cadastro público cria apenas projetista **pendente**; o perfil nunca vem do cliente.
- Anexos: nome aleatório no disco, download sempre como `attachment` (`application/octet-stream`), apenas para usuários autenticados que participam do quadro; limite de 100 MB.
- Backup: valida tabelas e nomes de colunas antes de restaurar; exige ao menos um bolsista ativo no arquivo.
- LGPD: não há campo para dados de pessoas assistidas; as telas avisam que não devem ser registrados (RN11). Isso depende da equipe.

## Evolução do banco

Alterações entram como novos arquivos numerados em `banco/` (`03_...sql`). `npm run banco:criar` aplica apenas os que ainda não constam na tabela `migracoes`.
