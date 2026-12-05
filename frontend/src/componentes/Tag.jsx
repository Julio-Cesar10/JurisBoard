import { primeiroNome } from "../utils/formatacao.js";

// Etiqueta colorida com o nome do responsável.
export default function Tag({ usuario }) {
  return (
    <span className="tag" style={{ background: usuario?.cor }}>
      {primeiroNome(usuario)}
    </span>
  );
}
