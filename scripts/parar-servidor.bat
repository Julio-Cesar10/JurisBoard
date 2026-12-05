@echo off
REM Encerra o JurisBoard (processo que escuta na porta 3001; ajuste se mudou PORT no .env).
for /f "tokens=5" %%p in ('netstat -ano ^| findstr :3001 ^| findstr LISTENING') do taskkill /PID %%p /F
