export default function Abas({ ativa, aoMudar, bolsista, pendentes }) {
  const abas = [
    ["quadro", "Quadro"],
    ["minhas", bolsista ? "Pendências" : "Minhas tarefas"],
    ["biblioteca", "Biblioteca"],
    ...(bolsista
      ? [
          ["nova", "+ Nova tarefa"],
          ["admin", pendentes ? `Administração (${pendentes})` : "Administração"],
        ]
      : []),
  ];

  return (
    <nav className="tabs">
      {abas.map(([chave, rotulo]) => (
        <button key={chave} className={ativa === chave ? "on" : ""} onClick={() => aoMudar(chave)}>
          {rotulo}
        </button>
      ))}
    </nav>
  );
}
