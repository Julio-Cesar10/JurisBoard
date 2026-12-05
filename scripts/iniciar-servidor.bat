@echo off
REM Inicia o JurisBoard (backend + interface já compilada). Use no Agendador de Tarefas para iniciar com o Windows.
cd /d "%~dp0..\backend"
node src\server.js
