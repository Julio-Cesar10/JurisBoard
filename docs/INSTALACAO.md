# Manual de instalação e operação (RNF11)

Roteiro para Windows. Em Linux, os comandos de `npm` são os mesmos.

## 1. Pré-requisitos
- **Node.js 20 ou superior** (LTS) — nodejs.org
- **MySQL 8** (ou MariaDB 10.5+) — dev.mysql.com/downloads/mysql
- **Git** — git-scm.com

## 2. Banco de dados
No cliente MySQL (como administrador), crie um usuário só para o sistema:

```sql
CREATE USER 'jurisboard'@'localhost' IDENTIFIED BY 'troque-por-uma-senha-forte';
GRANT ALL PRIVILEGES ON `jurisboard`.* TO 'jurisboard'@'localhost';
-- opcional, só para rodar os testes automatizados:
GRANT ALL PRIVILEGES ON `jurisboard\_teste`.* TO 'jurisboard'@'localhost';
```

## 3. Backend
```powershell
cd backend
copy .env.example .env
notepad .env                 # preencha DB_USER, DB_PASSWORD etc.
npm install
npm run banco:criar          # cria o banco e as tabelas
npm run criar-bolsista -- "Nome Completo" seu.login SuaSenhaForte
```

## 4. Interface e execução (um único servidor)
```powershell
cd ..\frontend
npm install
npm run build                # gera frontend\dist
cd ..\backend
npm start                    # http://localhost:3001
```
Com `frontend\dist` presente, o backend serve a interface e a API na mesma porta. Entre com o bolsista criado no passo 3; ele cria quadros, aprova cadastros e cadastra usuários na aba **Administração**.

## 5. Desenvolvimento (dois terminais)
```powershell
cd backend ; npm run dev                                    # API em :3001
cd frontend ; $env:VITE_API="http" ; npm run dev            # interface em :5180
```
Sem `VITE_API=http`, a interface roda em modo demonstração (dados no navegador, senha dos usuários de exemplo: 123456).

## 6. Rede interna da faculdade
1. Peça ao setor de TI um **IP fixo** para o computador servidor.
2. Libere a porta (`PORT`, padrão 3001) no Firewall do Windows para a rede interna.
3. Os usuários acessam `http://IP-DO-SERVIDOR:3001`.
4. Atenção: sem HTTPS as senhas trafegam sem criptografia na rede. Em rede local isolada o risco é menor; se possível, use HTTPS.

## 7. Servidor público na internet
- Coloque um proxy reverso (Nginx ou Caddy) com **HTTPS** na frente do Node.
- No `.env`: `COOKIE_SECURE=true`, `CONFIAR_PROXY=true` e `ORIGENS_PERMITIDAS=https://seu-dominio`.
- Mantenha o limite de tentativas de login ativo e atualize o sistema com frequência. A regra de não registrar dados de pessoas assistidas (LGPD) é ainda mais crítica neste cenário.

## 8. Iniciar com o computador e ligar/desligar
- **Atalho simples**: `scripts\iniciar-servidor.bat` liga e `scripts\parar-servidor.bat` desliga.
- **Iniciar com o Windows**: Agendador de Tarefas → Criar Tarefa → Disparador "Na inicialização" → Ação: executar `scripts\iniciar-servidor.bat` → marque "Executar estando o usuário conectado ou não".
- Alternativa: `npm install -g pm2`, `pm2 start src/server.js --name jurisboard` (dentro de `backend`) e `pm2 save`.

## 9. Backup e restauração (RNF08)
O backup tem duas partes e **as duas são necessárias**:
1. **Banco**: aba Administração → *Exportar cópia (JSON)*. Para restaurar: *Importar* (substitui todos os dados e encerra as sessões). Opcionalmente, `mysqldump -u jurisboard -p jurisboard > backup.sql`.
2. **Arquivos anexados**: copie a pasta `backend\storage\anexos`.

Combine quem faz o backup e com que frequência (sugestão: semanal e antes de cada atualização), e guarde cópias fora do computador servidor.

## 10. Atualizar o sistema
```powershell
git pull
cd backend ; npm install ; npm run banco:criar      # aplica mudanças novas do banco
cd ..\frontend ; npm install ; npm run build
# reinicie o servidor (parar-servidor.bat e iniciar-servidor.bat)
```

## 11. Testes e qualidade
```powershell
npm install ; npm run lint ; npm run format:check    # na raiz do repositório

cd backend
npm test                                             # regras puras (sempre)
$env:TEST_DB_NAME="jurisboard_teste" ; npm test      # inclui os testes de integração com o banco

cd ..\frontend
npm test
```
Os testes de integração **apagam e recriam** o banco informado em `TEST_DB_NAME` (precisa terminar em `_teste`).

## 12. Problemas comuns
| Sintoma | Causa provável |
|---|---|
| "Não foi possível conectar ao MySQL" ao iniciar | MySQL parado ou `.env` com usuário/senha errados |
| Tela de login sem a opção de demonstração | Correto: em modo real não há usuários de exemplo; crie o bolsista (passo 3) |
| "Origem não permitida" | Acesso por endereço que não está em `ORIGENS_PERMITIDAS` (somente em desenvolvimento com proxy) |
| Porta em uso | Outro programa usa a porta; mude `PORT` no `.env` ou pare o outro programa |
| Upload recusado | Arquivo acima de `LIMITE_UPLOAD_MB` (padrão 100) |
