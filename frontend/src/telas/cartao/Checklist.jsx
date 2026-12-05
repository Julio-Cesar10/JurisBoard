export default function Checklist({ itens, editavel, aoAlternar }) {
  if (itens.length === 0) return null;
  const feitos = itens.filter((i) => i.feito).length;

  return (
    <div className="sec">
      <h3>
        O que deve ser feito ({feitos}/{itens.length})
      </h3>
      {itens.map((item) => (
        <label key={item.id} className="item-checklist">
          <input type="checkbox" checked={item.feito} disabled={!editavel} onChange={() => aoAlternar(item.id)} />
          <span className={item.feito ? "feito" : ""}>{item.texto}</span>
        </label>
      ))}
    </div>
  );
}
