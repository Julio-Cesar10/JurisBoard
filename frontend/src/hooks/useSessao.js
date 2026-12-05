import { useCallback, useEffect, useState } from "react";
import { api } from "../services";

// Usuário logado. Ao abrir o site, retoma a sessão existente (cookie) se houver.
export function useSessao() {
  const [usuario, setUsuario] = useState(null);
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    api
      .sessao()
      .then((u) => u && setUsuario(u))
      .catch(() => {}) // sem sessão ou servidor indisponível: mostra a tela de login
      .finally(() => setPronto(true));
  }, []);

  const encerrarLocalmente = useCallback(() => setUsuario(null), []);
  const sair = useCallback(async () => {
    await api.sair();
    setUsuario(null);
  }, []);

  return { usuario, pronto, entrar: setUsuario, sair, expirou: encerrarLocalmente };
}
