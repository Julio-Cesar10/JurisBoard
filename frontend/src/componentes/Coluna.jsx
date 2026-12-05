import { useState } from "react";
import CartaoResumo from "./CartaoResumo.jsx";
import { COLUNA } from "../constants.js";

export default function Coluna({ posicao, nome, cartoes, usuarios, podeMover, aoAbrir, aoSoltar }) {
  const [sobre, setSobre] = useState(false);
  const classes = ["col", posicao === COLUNA.CONCLUIDO && "fin", sobre && "over"].filter(Boolean).join(" ");

  const soltar = (e) => {
    e.preventDefault();
    setSobre(false);
    const id = Number(e.dataTransfer.getData("text/plain"));
    if (id) aoSoltar(id);
  };

  return (
    <section
      className={classes}
      onDragOver={(e) => {
        e.preventDefault();
        setSobre(true);
      }}
      onDragLeave={() => setSobre(false)}
      onDrop={soltar}
    >
      <h3>
        {nome}
        <span className="meta">{cartoes.length}</span>
      </h3>
      {cartoes.map((c) => (
        <CartaoResumo key={c.id} cartao={c} usuarios={usuarios} arrastavel={podeMover(c)} aoAbrir={aoAbrir} />
      ))}
    </section>
  );
}
