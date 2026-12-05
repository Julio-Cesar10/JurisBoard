# Rastreabilidade: requisitos → implementação → testes

Legenda de testes: **U** = `backend/tests/regras.test.js` (sem banco) · **I** = `backend/tests/api.test.js` (com banco) · **F** = testes do front-end em `frontend/src/**/*.test.*` (Vitest).

| Requisito | Onde está | Teste |
|---|---|---|
| RF01 Autenticação | `servicos/auth.js`, `middleware/autenticar.js`; tela `Login` | I: exige login e recusa senha errada |
| RF02 Gestão de usuários | `servicos/usuarios.js`; `telas/Admin.jsx` | I: cadastro pendente; administração |
| RF03 Quadros | `servicos/quadros.js`, `repositorios/quadros.js` | I (preparação) |
| RF04 Colunas | `banco`: tabela `colunas` (4 padrão por quadro) | — (configuração de colunas: pendente) |
| RF05 Cartões | `servicos/cartoes.js` (`criar`, `mover`); `telas/NovaTarefa.jsx` | I: permissões e movimento; F |
| RF06 Etiqueta de responsável | `cartao_responsaveis`; etiqueta no front; aviso de atribuição | I |
| RF07 Entrega exigida | `exigencias_entrega`; `NovaTarefa.jsx` | I: finalizar com anexo |
| RF08 Entrega do projetista | `servicos/entregas.js` (`enviar`) | U, I |
| RF09 Revisão | `servicos/entregas.js` (`revisar`) | U, I: devolvida volta ao andamento |
| RF10 Conclusão condicionada | `compartilhado/regras.js` (`planejarConclusao`) | U, I, F |
| RF11 Solicitações | `servicos/solicitacoes.js` | I |
| RF12 Prorrogação | `servicos/solicitacoes.js` (`responder`) | I |
| RF13 Comentários e anexos | `cartoes.comentar`; `GET /anexos/:id` | I |
| RF14 Histórico | `servicos/comum.js` (`registrar`) em toda ação | I |
| RF15 Minhas tarefas | `telas/MinhasTarefas.jsx` | F (indireto) |
| RF16 Notificações | `servicos/comum.js` (`avisar`), `repositorios/notificacoes.js` | I: aviso de prazo único |
| RF17 Busca e filtros | `utils/filtros.js`, `telas/Quadro.jsx` (filtros no cliente) | F: `filtros.test.js` |
| RF18 Dossiê | `servicos/dossies.js`; `telas/Dossie.jsx` | I |
| RF19 Biblioteca | `servicos/biblioteca.js`; `telas/Biblioteca.jsx` | I |
| RF20 Vínculo com cartões | `dossies.vincular` (seção compatível com o tipo) | I |
| RN01/RN02 Perfis e quem conclui | `compartilhado/regras.js` (`validarMovimento`, `exigirAtuar`) | U, I, F |
| RN03 Entrega para concluir | `planejarConclusao` (revisada: enviada basta; finalizar aprova) | U, I |
| RN04 Vários responsáveis | `cartao_responsaveis` | I |
| RN05 Solicitação por cartão, só bolsista responde | `solicitacoes.responder` | I |
| RN06 Prorrogação só quando atendida | `solicitacoes.responder` | I |
| RN07 Datas automáticas | colunas `criado_em`, `atualizado_em`, `concluido_em` | — |
| RN08 Avisos de prazo | `notificacoes.gerarAvisosDePrazo` (chamado em `/carga`) | I |
| RN09 Confirmação de exclusão | front (`confirm`) | — |
| RN10 Anexos na pasta de dados | `infra/armazenamento.js`, `middleware/upload.js` | I |
| RN11 Sem dados de assistidos | avisos nas telas (depende da equipe) | — |
| RN12 Biblioteca pública; edição por autor/bolsista | `biblioteca.salvarItem` | I |
| RN13 Um dossiê por cartão | `UNIQUE (cartao_id)` em `dossies` | I |
| RNF01 Implantação flexível | `config.js` (.env); backend serve `frontend/dist` | smoke manual |
| RNF02 MySQL | `src/db.js`, `banco/` | I |
| RNF03 Segurança | bcrypt, sessão por cookie, limite de login, helmet, origem | I |
| RNF04 LGPD | avisos nas telas e na documentação | — |
| RNF05 Usabilidade | `frontend/` (arrastar e soltar, telas adaptáveis) | — |
| RNF06 Desempenho | montagem sem N+1 (`servicos/montagem.js`); **não medido** com 500 cartões | — |
| RNF07 Identidade visual | cores e logo em `frontend/` | — |
| RNF08 Backup | `servicos/backup.js`; `Admin.jsx` | I |
| RNF09 Manutenibilidade | camadas, módulo compartilhado, ESLint, Prettier, testes e CI (`.github/workflows/ci.yml`) | CI |
| RNF10 Arquivos | `upload.js`, `GET /anexos/:id` (sempre download) | I |
| RNF11 Operação | `docs/INSTALACAO.md`, `scripts/*.bat` | — |

## Pendências conhecidas
- Configuração de colunas (criar, renomear, reordenar) pelo bolsista: o banco já comporta, falta API e tela.
- Edição de um cartão já criado (título, descrição, responsáveis).
- Medição de desempenho (RNF06). Cobertura medida em 05/12/2026 no ambiente de desenvolvimento: backend ~98% das linhas; front-end ~58% (as telas de administração, biblioteca e entrega têm pouco teste de interface).
- Antivírus para anexos (risco 4 da documentação) e HTTPS na rede interna.
