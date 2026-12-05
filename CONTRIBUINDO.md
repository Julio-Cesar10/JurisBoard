# Como contribuir

## Fluxo com Git
- `main` é sempre a versão estável. Não se faz commit direto nela.
- Cada tarefa vira uma branch: `feat/nome-curto`, `fix/nome-curto`, `docs/...`, `refactor/...`.
- Abra um Pull Request para `main`; o CI (lint, formatação, testes e build) precisa passar e outra pessoa da equipe revisa.
- Commits no padrão *Conventional Commits*, em português e no imperativo: `feat: adiciona botão de finalizar tarefa`, `fix: corrige aprovação de entrega`, `docs: atualiza manual de instalação`, `refactor: ...`, `test: ...`.

## Padrões de código (clean code)
- **Nomes que revelam intenção**, em português do domínio (`planejarConclusao`, `podeAtuar`). Evite abreviações.
- **Funções pequenas e com uma responsabilidade.** Se precisa de "e" para descrever, divida.
- **Sem números e textos mágicos**: use `COLUNA.CONCLUIDO`, `STATUS_ENTREGA.APROVADA` etc. de `compartilhado/constantes.js`.
- **Cada regra em um só lugar**: regra de negócio entra em `compartilhado/regras.js` e é usada pelo backend e pelo front-end. Não copie regra para tela ou para o `mockApi`.
- **Camadas respeitadas** no backend: rotas → serviços → repositórios; SQL só nos repositórios; HTTP só nas rotas.
- **Nada de `catch` vazio**: trate, registre ou comente por que ignorar.
- **Componentes React pequenos**: um por arquivo; a tela compõe, o componente apresenta.
- **Comentários explicam o porquê**, não o que o código já diz.
- **Formatação automática**: `npm run format` (Prettier, 120 colunas). O ESLint roda no CI.

## Testes
- Regra nova ou bug corrigido ganha teste. Regras puras: `backend/tests/regras.test.js`. Fluxos da API: `backend/tests/api.test.js`. Interface e demonstração: `frontend/src/**/*.test.*`.
- Veja os comandos em `README.md`.

## Segurança e LGPD
- Nunca envie `.env`, senhas, backups ou anexos reais ao repositório.
- Não use dados reais de pessoas assistidas em exemplos, testes ou capturas de tela.
