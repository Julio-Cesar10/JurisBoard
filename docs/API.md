# Contrato da API do JurisBoard (v0.1)

Este é o contrato que o **backend** deve cumprir. O front-end já o consome em
`frontend/src/services/httpApi.js`; a regra de cada rota está implementada de
forma simulada em `frontend/src/services/mockApi.js` (use como referência e como
base para os testes). Todas as rotas ficam sob `/api`, exigem sessão (cookie
`httpOnly`, `Secure` em HTTPS) e respondem JSON. Erros: HTTP 4xx com `{ "erro": "mensagem em português" }`.

## Sessão
| Método | Rota | Corpo | Resposta |
|---|---|---|---|
| POST | /sessao | `{login, senha}` | usuário `{id, nome, perfil, cor}` (+ cookie) |
| DELETE | /sessao | — | 204 |
| GET | /carga | — | `{usuarios, cartoes, notificacoes}` (só quadros do usuário; notificações só dele) |

## Cartões
| Método | Rota | Quem | Corpo |
|---|---|---|---|
| POST | /cartoes | bolsista | `{titulo, descricao, prazo, responsaveis:[id], exigencias:[{tipo, obrigatoria}]}` |
| PATCH | /cartoes/:id/mover | bolsista; projetista (só os seus, exceto Concluído) | `{coluna}` (0 a 3) |
| DELETE | /cartoes/:id | bolsista | — |
| POST | /cartoes/:id/entrega | responsável | multipart: `link`, `texto`, `arquivo` |
| POST | /cartoes/:id/entrega/revisao | bolsista | `{aprovar:boolean, comentario}` |
| POST | /cartoes/:id/solicitacoes | responsável | `{tipo, descricao}` |
| POST | /cartoes/:id/solicitacoes/:sid/resposta | bolsista | `{atender:boolean, resposta, novoPrazo}` |
| POST | /cartoes/:id/comentarios | bolsista, projetista | `{texto}` |
| POST | /notificacoes/:id/lida | dono | — |

`exigencias[].tipo`: `arquivo` \| `link` \| `texto`. Status da entrega: `enviada` \| `aprovada` \| `devolvida`.
Status da solicitação: `pendente` \| `atendida` \| `recusada`.

## Forma do cartão (resposta)
```json
{ "id": 1, "titulo": "", "descricao": "", "coluna": 1, "prazo": "2026-12-05",
  "responsaveis": [2], "exigencias": [{"tipo":"arquivo","obrigatoria":true}],
  "entrega": {"status":"enviada","usuarioId":2,"link":"","texto":"","arquivoNome":"","enviadaEm":"ISO","comentarioRevisao":""},
  "solicitacoes": [{"id":1,"tipo":"","descricao":"","solicitanteId":2,"status":"pendente","resposta":"","novoPrazo":null}],
  "comentarios": [{"usuarioId":2,"texto":"","em":"ISO"}],
  "historico": [{"quem":"Julio","em":"ISO","acao":"moveu para “Em revisão”"}] }
```

## Regras que o servidor deve aplicar (não confiar no front-end)
- RN01/RN02: só o bolsista cria/exclui cartões, atribui, revisa, responde e move para Concluído; leitor só consulta.
- RN03: cartão com exigência obrigatória só vai para Concluído com entrega **aprovada**.
- RF09: ao devolver, o cartão volta para "Em andamento" e o projetista é notificado.
- RF12/RN06: prorrogação só altera o prazo quando atendida; registrar prazo anterior no histórico.
- RF14: toda alteração gera registro em `historico`; RF16: gerar notificações (atribuição, entrega, revisão, solicitação, prazo).
- RN11/RNF04: não armazenar dados de pessoas assistidas. RNF10: arquivos até 100 MB, servidos só a autenticados, HTML/SVG como download.
- RNF03: senhas com bcrypt, limite de tentativas de login, HTTPS na implantação pública.
- No banco (ver tabelas da documentação), `solicitacoes`, `comentarios` e `historico` viram tabelas; o JSON acima é só o formato de resposta.

---
# Acréscimos v0.2

`GET /carga` passa a devolver também `quadros`, `biblioteca` e `disciplinas`. Cartões ganham `quadroId` e `dossie`
(`{resumo, doutrina, anotacoes, itens:[{itemId, secao}]}`, `secao` = `legislacao` | `jurisprudencia`). Usuários ganham `login` e `ativo`.

## Regra reforçada: projetista só mexe nos cartões atribuídos a ele
No servidor, para o perfil **projetista**, as rotas abaixo devem retornar 403 se o usuário não estiver em `cartao_responsaveis`:
mover, entrega, solicitações, comentários, `PUT /cartoes/:id/dossie` e vínculos do dossiê. Ele continua **vendo** os cartões do quadro.
Leitor: somente `GET`. Bolsista: tudo. Usuário `ativo = false` não consegue autenticar.

## Novas rotas
| Método | Rota | Quem | Corpo |
|---|---|---|---|
| POST | /quadros | bolsista | `{nome, participantes:[id]}` |
| PATCH | /quadros/:id | bolsista | `{nome}` ou `{arquivado}` |
| POST | /usuarios | bolsista | `{nome, login, perfil, cor}` (senha inicial definida/redefinida pelo bolsista) |
| POST | /usuarios/:id/alternar-ativo | bolsista | — (não pode desativar a si mesmo) |
| POST | /biblioteca | bolsista, projetista | `{tipo, titulo, orgao, numero, dataDecisao, ementa, link, disciplina, assunto}` |
| PUT | /biblioteca/:id | criador ou bolsista | idem |
| POST | /biblioteca/:id/favorito | autenticado | — (alterna) |
| POST | /biblioteca/:id/notas | bolsista, projetista | `{texto}` |
| PUT | /cartoes/:id/dossie | bolsista ou responsável | `{resumo, doutrina, anotacoes}` |
| POST | /cartoes/:id/dossie/itens | idem | `{itemId, secao}` |
| DELETE | /cartoes/:id/dossie/itens/:itemId?secao= | idem | — |
| GET | /backup | bolsista | banco exportado (JSON; arquivos em cópia à parte) |
| POST | /backup | bolsista | restaura (substitui os dados) |

`tipo` da biblioteca: `legislacao` | `decisao` | `sumula` | `entendimento`. Só material público (RN12).

## Avisos de prazo (RN08)
Gerar notificação para responsáveis e bolsista quando `prazo <= hoje` e o cartão não está concluído, uma vez por cartão/prazo
(o mock usa a chave `prazo-<cartao>-<prazo>`). Em produção: tarefa agendada ou cálculo ao carregar.

---
# Acréscimos v0.3

## Login e cadastro
- `POST /sessao` `{login, senha}`: erros distintos para senha incorreta, cadastro pendente (`Seu cadastro ainda aguarda a aprovação do bolsista.`) e usuário desativado. Aplicar limite de tentativas.
- `POST /cadastro` `{nome, login, senha}`: **público** (único endpoint sem sessão além de `/sessao`). Cria usuário com `perfil = projetista`, `ativo = false`, `pendente = true`. Nunca aceitar `perfil` vindo do cliente. Validar: nome obrigatório; login com 3+ caracteres `[A-Za-z0-9._-]` e único (sem diferenciar maiúsculas); senha com 6+ caracteres (bcrypt). Notificar os bolsistas.
- `POST /usuarios/:id/aprovar` (bolsista): `pendente = false`, `ativo = true`, inclui o usuário nos quadros.
- `DELETE /usuarios/:id/cadastro` (bolsista): remove cadastro pendente.
- `POST /usuarios/:id/senha` `{senha}` (bolsista): redefine a senha (RF02).
- `POST /usuarios` (bolsista) passa a exigir `senha` inicial. Nunca devolver `senha_hash` em nenhuma resposta.

## Tarefas
- `POST /cartoes` aceita também `prioridade` (`baixa` | `media` | `alta`) e `checklist` (lista de textos). O cartão passa a ter `prioridade` e `checklist: [{id, texto, feito}]`.
- `POST /cartoes/:id/checklist/:itemId/alternar` (bolsista ou responsável; bloqueado após finalizada).
- `POST /cartoes/:id/finalizar` (somente bolsista).

## Regra de conclusão (RN03 revisada)
Somente o bolsista conclui (pelo botão **Finalizar tarefa** ou arrastando para Concluído; as duas vias usam a mesma regra):
1. Cartão sem exigência obrigatória: pode finalizar a qualquer momento.
2. Com exigência obrigatória: exige entrega **enviada**. Sem entrega, ou com entrega `devolvida`, responder 4xx explicando o motivo.
3. Se a entrega estiver `enviada`, finalizar a **aprova automaticamente** (registrar no histórico e notificar o projetista).
4. O checklist não bloqueia a conclusão (o front-end só pede confirmação se houver itens sem marcar).

---
# v1.0 · Backend implementado (resumo do que mudou)

Esta seção consolida o comportamento real do backend (`backend/src/rotas`). Em caso de divergência com as seções anteriores, vale esta.

- **Erros**: sempre `{ "erro": "mensagem em português" }` com 400 (dados inválidos ou regra violada), 401 (sem sessão), 403 (sem permissão ou origem não permitida), 404, 409 (duplicado), 413 (arquivo grande), 429 (muitas tentativas), 500.
- **Sessão**: cookie `jb_sessao` (`HttpOnly`, `SameSite=Lax`, `Secure` com HTTPS). `GET /sessao` devolve o usuário ou `null` (sem 401). Trocar a senha ou desativar o usuário encerra as sessões dele; restaurar um backup encerra todas.
- **Públicas**: `GET /saude`, `GET/POST/DELETE /sessao`, `POST /cadastro`. Todo o resto exige sessão.
- **Respostas**: `POST` que cria devolve `201 {id}`; ações devolvem `204`.
- **`GET /carga`**: `{usuarios, quadros, cartoes, notificacoes, biblioteca, disciplinas}`. Não-bolsistas não recebem usuários pendentes/desativados nem o campo `login`. Gera os avisos de prazo (RN08) antes de responder. `quadros[]` = `{id, nome, descricao, arquivado, participantes[]}`.
- **Cartão**: além dos campos da v0.3, `entrega` traz `id` e `arquivoId` (use `GET /anexos/:arquivoId` para baixar) e `coluna` é a posição (0 a 3; 3 = Concluído).
- **Entrega** (`POST /cartoes/:id/entrega`, multipart): campos `link`, `texto`, `arquivo` (um arquivo, limite `LIMITE_UPLOAD_MB`). Somente projetista responsável; recusa se faltar item obrigatório, se o cartão não exige entrega, se já foi aprovada ou se a tarefa foi finalizada.
- **Conclusão**: `PATCH /cartoes/:id/mover` com `coluna: 3` e `POST /cartoes/:id/finalizar` usam a mesma regra (RN03 revisada). Entrega `enviada` é aprovada automaticamente ao finalizar.
- **Solicitações**: só em tarefa não finalizada; respondida uma vez, não muda mais. Prorrogação atendida com `novoPrazo` altera o prazo e registra "de X para Y" no histórico.
- **Biblioteca**: `disciplina` é o nome (criado se ainda não existir). `link` só `https://`. Vínculo ao dossiê: seção `legislacao` aceita itens do tipo `legislacao`; `jurisprudencia` aceita `decisao`, `sumula` e `entendimento`.
- **Backup**: `GET /backup` baixa `{versao: 1, geradoEm, tabelas}`; `POST /backup` (corpo no mesmo formato, até 60 MB) substitui os dados em uma transação, exige ao menos um bolsista ativo e valida as colunas. Os arquivos anexos são copiados à parte.
- **Usuários**: `POST /usuarios` exige `senha` (6 a 72 caracteres). Cadastro público: login único sem diferenciar maiúsculas; no máximo 50 cadastros pendentes ao mesmo tempo.
