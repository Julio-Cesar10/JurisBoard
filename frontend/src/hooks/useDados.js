import { useCallback, useState } from "react";
import { api } from "../services";

const VAZIO = { usuarios: [], quadros: [], cartoes: [], notificacoes: [], biblioteca: [], disciplinas: [] };

// Dados da tela e a forma única de alterá-los: executar(acao) roda a ação, recarrega e mostra o erro se houver.
export function useDados(aoExpirarSessao) {
  const [dados, setDados] = useState(VAZIO);

  const recarregar = useCallback(async () => setDados(await api.carregar()), []);

  const executar = useCallback(
    async (acao) => {
      try {
        await acao();
        await recarregar();
        return true;
      } catch (erro) {
        if (erro.status === 401) aoExpirarSessao();
        alert(erro.message);
        return false;
      }
    },
    [recarregar, aoExpirarSessao],
  );

  return { dados, recarregar, executar };
}
