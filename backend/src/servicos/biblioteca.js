import { repositorios } from "../repositorios/index.js";
import { TIPOS_BIBLIOTECA } from "../../../compartilhado/constantes.js";
import { ehBolsista, exigirNaoLeitor } from "../../../compartilhado/regras.js";
import * as v from "../utils/validacao.js";
import { naoEncontrado, proibido } from "../utils/erros.js";

export function servicoBiblioteca({ db }) {
  return {
    async salvarItem(u, d, id = null) {
      exigirNaoLeitor(u);
      const campos = {
        tipo: v.enumerado(d.tipo, TIPOS_BIBLIOTECA, "tipo"),
        titulo: v.texto(d.titulo, "o título do item", { obrigatorio: true, max: 250 }),
        orgao: v.texto(d.orgao, "órgão", { max: 120 }),
        numero: v.texto(d.numero, "número", { max: 60 }),
        dataDecisao: v.dataISO(d.dataDecisao, "data"),
        ementa: v.texto(d.ementa, "ementa", { max: 5000 }),
        link: v.link(d.link),
        assunto: v.texto(d.assunto, "assunto", { max: 120 }),
      };
      const disciplina = v.texto(d.disciplina, "a disciplina", { obrigatorio: true, max: 80 });
      return db.transaction(async (tx) => {
        const r = repositorios(tx);
        campos.disciplinaId = await r.biblioteca.garantirDisciplina(disciplina);
        if (id === null) return { id: await r.biblioteca.criarItem({ ...campos, criadoPor: u.id }) };
        const item = await r.biblioteca.itemPorId(v.inteiro(id, "item"));
        if (!item) throw naoEncontrado("Item não encontrado.");
        if (!ehBolsista(u) && item.criadoPor !== u.id)
          throw proibido("Somente quem criou o item ou o bolsista pode editar."); // RN12
        await r.biblioteca.atualizarItem(item.id, campos);
        return { id: item.id };
      });
    },
    async alternarFavorito(u, id) {
      const r = repositorios(db);
      if (!(await r.biblioteca.itemPorId(v.inteiro(id, "item")))) throw naoEncontrado("Item não encontrado.");
      await r.biblioteca.alternarFavorito(Number(id), u.id);
    },
    async adicionarNota(u, id, texto) {
      exigirNaoLeitor(u);
      const t = v.texto(texto, "a anotação", { obrigatorio: true, max: 2000 });
      const r = repositorios(db);
      if (!(await r.biblioteca.itemPorId(v.inteiro(id, "item")))) throw naoEncontrado("Item não encontrado.");
      await r.biblioteca.adicionarNota(Number(id), u.id, t);
    },
  };
}
