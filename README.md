# JurisBoard — Assistência Jurídica na Colônia Penal Agrícola (UFCG)

## Estado atual
- `frontend/` — React + Vite, **pronto**. Funciona sozinho com dados simulados no navegador.
- `docs/API.md` — contrato que o backend deve implementar.
- `backend/` e `database/` — a criar (Node.js + Express + MySQL, camadas rotas → serviços → repositórios).

## Rodar o front-end
```
cd frontend
npm install
npm run dev        # http://localhost:5173 (modo demonstração)
```

## Ligar ao backend depois
1. Implementar as rotas de `docs/API.md` na porta 3001 (o Vite já faz proxy de `/api`).
2. Copiar `.env.example` para `.env` e trocar para `VITE_API=http`.
3. Nenhuma tela precisa mudar: só `src/services/httpApi.js` fala com o servidor.

## Estrutura do front-end
- `src/services/index.js` escolhe `mockApi` ou `httpApi` (mesmos métodos).
- `src/services/mockApi.js` guarda as regras de negócio simuladas (referência para os testes do backend).
- `src/App.jsx` telas: login, quadro Kanban, cartão, nova tarefa, notificações.

## Fora desta etapa
Dossiê jurídico e biblioteca de jurisprudência (Fase 2), tela de administração de usuários, backup.
