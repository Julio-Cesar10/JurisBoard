// Persistência do modo demonstração: localStorage, com reserva em memória se o navegador o bloquear.
const CHAVE = "jurisboard-mock-v3";
let reserva = null;
let armazenamentoIndisponivel = false;

export function lerEstado(criarSemente) {
  if (armazenamentoIndisponivel) return reserva ?? criarSemente();
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE));
    if (salvo?.cartoes) return salvo;
  } catch (erro) {
    console.warn("JurisBoard: não foi possível ler o localStorage; usando a memória.", erro);
    armazenamentoIndisponivel = true;
    return reserva ?? criarSemente();
  }
  return criarSemente();
}

export function gravarEstado(estado) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(estado));
  } catch (erro) {
    console.warn("JurisBoard: localStorage indisponível; os dados duram só até fechar a página.", erro);
    armazenamentoIndisponivel = true;
    reserva = estado;
  }
}

export function limparEstado() {
  reserva = null;
  armazenamentoIndisponivel = false;
  try {
    localStorage.removeItem(CHAVE);
  } catch (erro) {
    console.warn("JurisBoard: não foi possível limpar o localStorage.", erro);
  }
}
