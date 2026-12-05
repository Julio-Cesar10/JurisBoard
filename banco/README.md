# Banco de dados

- `01_esquema.sql`: tabelas, chaves e índices (MySQL 8 ou MariaDB 10.5+).
- `02_dados_iniciais.sql`: dados de referência (disciplinas). Não contém usuários nem senhas.

Criar tudo a partir do backend (não precisa do cliente `mysql`):

```
cd backend
npm run banco:criar
npm run criar-bolsista -- "Nome Completo" login senha
```

Modelo: ver `docs/ARQUITETURA.md`. Alterações futuras no esquema entram como novos arquivos numerados (`03_...sql`), nunca editando os já aplicados em produção.
