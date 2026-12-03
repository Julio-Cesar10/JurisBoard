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
