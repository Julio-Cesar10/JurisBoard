import { repositorios } from "../repositorios/index.js";
import { hojeLocal, paraIso } from "../utils/datas.js";
import { montarCartoes } from "./montagem.js";
import { usuarioPublico } from "./auth.js";

// Tudo que a interface precisa em uma chamada (GET /carga), já filtrado pelo perfil do usuário.
export function servicoCarga({ db, config }) {
  return {
    async carregar(u) {
      const r = repositorios(db),
        bolsista = u.perfil === "bolsista";
      await r.notificacoes.gerarAvisosDePrazo(hojeLocal(config.fusoHorario)); // RN08
      const quadrosVisiveis = await r.quadros.visiveis(u);
      const ids = quadrosVisiveis.map((q) => q.id);
      const [participantes, linhas, usuarios, notificacoes, itens, favoritos, notas, disciplinas] = await Promise.all([
        r.quadros.participantes(ids),
        r.cartoes.porQuadros(ids),
        r.usuarios.listar(),
        r.notificacoes.listar(u.id),
        r.biblioteca.itens(),
        r.biblioteca.favoritos(),
        r.biblioteca.notas(),
        r.biblioteca.disciplinas(),
      ]);
      const cartoes = await montarCartoes(r, linhas);
      return {
        usuarios: usuarios
          .filter((x) => bolsista || (x.ativo && !x.pendente))
          .map((x) => usuarioPublico(x, { verLogin: bolsista })),
        quadros: quadrosVisiveis.map((q) => ({
          id: q.id,
          nome: q.nome,
          descricao: q.descricao,
          arquivado: !!q.arquivado,
          participantes: participantes.filter((p) => p.quadro_id === q.id).map((p) => p.usuario_id),
        })),
        cartoes,
        notificacoes: notificacoes.map((n) => ({ ...n, lida: !!n.lida })),
        biblioteca: itens.map((i) => ({
          ...i,
          dataDecisao: i.dataDecisao ?? "",
          favoritos: favoritos.filter((f) => f.item_id === i.id).map((f) => f.usuario_id),
          notas: notas
            .filter((n) => n.item_id === i.id)
            .map((n) => ({ usuarioId: n.usuario_id, texto: n.texto, em: paraIso(n.criada_em) })),
        })),
        disciplinas,
      };
    },
    marcarLida: (u, id) => repositorios(db).notificacoes.marcarLida(Number(id), u.id),
  };
}
