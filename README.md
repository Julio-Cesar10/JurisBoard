# JurisBoard

Quadro Kanban do projeto de extensão **Assistência Jurídica na Colônia Penal Agrícola** (Faculdade de Direito · UFCG). O projetista bolsista distribui tarefas, marca cada uma com a etiqueta do responsável e define o que deve ser entregue (arquivo, link ou resposta escrita). O projetista só atua nos cartões atribuídos a ele, e **somente o bolsista finaliza** a tarefa.

## Estrutura

| Pasta | Conteúdo |
|---|---|
| `frontend/` | Interface (React + Vite). Roda sozinha em modo demonstração ou ligada à API |
| `backend/` | API (Node.js + Express) em camadas: rotas → serviços → repositórios; testes |
| `compartilhado/` | Regras de negócio puras e constantes do domínio, usadas pelo backend e pelo front-end |
| `banco/` | Esquema e dados iniciais do MySQL, aplicados por `npm run banco:criar` |
| `docs/` | Arquitetura, instalação, API, rastreabilidade e a documentação original (PDF) |
| `scripts/` | Atalhos para ligar e desligar o servidor no Windows |
| `.github/workflows/` | Integração contínua (lint, testes e build) |

## Começar rápido (desenvolvimento)

Modo demonstração (sem banco): usuários `julio` (bolsista), `ana`, `bruno`, `carla` (projetistas) e `profa` (leitor), senha `123456`.
```powershell
cd frontend
npm install
npm run dev          # http://localhost:5180
```

Modo real (com MySQL): siga `docs/INSTALACAO.md` (banco, `.env`, `npm run banco:criar`, `npm run criar-bolsista`).

## Funcionalidades
- Login com autocadastro (aprovado pelo bolsista), perfis bolsista, projetista e leitor
- Quadros e colunas; tela de nova tarefa com prazo, prioridade, responsáveis, checklist e entrega exigida
- Entrega com revisão (aprovar ou devolver), solicitações ao bolsista (inclusive prorrogação de prazo), comentários e histórico
- Botão **Finalizar tarefa** (só bolsista), notificações e avisos de prazo
- Dossiê jurídico por cartão e biblioteca de jurisprudência e legislação
- Administração de usuários e quadros, backup e restauração

## Qualidade
```powershell
npm install                  # na raiz: instala ESLint e Prettier
npm run lint                 # ESLint em todo o repositório
npm run format:check         # Prettier (use `npm run format` para corrigir)

cd backend
npm test                                             # regras puras
$env:TEST_DB_NAME="jurisboard_teste" ; npm test      # + testes de integração com o banco
npm run test:cobertura                               # cobertura (mesmas variáveis)

cd ../frontend
npm test                     # Vitest: utilitários, demonstração e telas
npm run test:cobertura
```
Veja `docs/RASTREABILIDADE.md` (requisitos, código e testes), `docs/ARQUITETURA.md` (decisões de projeto) e `CONTRIBUINDO.md` (padrões de código e fluxo de trabalho com Git).

## Atenção (LGPD)
Não registre nome, documentos ou qualquer dado que identifique pessoas assistidas em cartões, comentários, dossiês ou biblioteca. A biblioteca aceita somente material público.
