import bcrypt from "bcryptjs";
import { repositorios } from "../repositorios/index.js";
import { PERFIS } from "../../../compartilhado/constantes.js";
import { exigirBolsista } from "../../../compartilhado/regras.js";
import * as v from "../utils/validacao.js";
import { conflito, invalido, naoEncontrado } from "../utils/erros.js";

export function servicoUsuarios({ db, config }) {
  const alvo = async (r, id) =>
    (await r.usuarios.porId(v.inteiro(id, "usuário"))) ??
    (() => {
      throw naoEncontrado("Usuário não encontrado.");
    })();
  return {
    async criar(u, d) {
      exigirBolsista(u);
      const nome = v.texto(d.nome, "o nome", { obrigatorio: true, max: 120 }),
        login = v.login(d.login),
        senha = v.senha(d.senha);
      const perfil = v.enumerado(d.perfil, PERFIS, "perfil"),
        cor = v.cor(d.cor);
      return db.transaction(async (tx) => {
        const r = repositorios(tx);
        if (await r.usuarios.porLogin(login)) throw conflito("Esse usuário já existe.");
        const id = await r.usuarios.criar({
          nome,
          login,
          senhaHash: await bcrypt.hash(senha, config.bcryptCusto),
          perfil,
          cor,
          ativo: true,
          pendente: false,
        });
        await r.quadros.adicionarUsuarioATodos(id);
        return { id };
      });
    },
    async alternarAtivo(u, id) {
      exigirBolsista(u);
      return db.transaction(async (tx) => {
        const r = repositorios(tx),
          alvoU = await alvo(r, id);
        if (alvoU.id === u.id) throw invalido("Você não pode desativar a si mesmo.");
        if (alvoU.pendente) throw invalido("Aprove ou recuse o cadastro pendente.");
        await r.usuarios.definirSituacao(alvoU.id, { ativo: !alvoU.ativo, pendente: false });
        if (alvoU.ativo) await r.sessoes.excluirDoUsuario(alvoU.id); // desativar encerra as sessões abertas
      });
    },
    async aprovar(u, id) {
      exigirBolsista(u);
      return db.transaction(async (tx) => {
        const r = repositorios(tx),
          alvoU = await alvo(r, id);
        if (!alvoU.pendente) throw invalido("Este cadastro não está pendente.");
        await r.usuarios.definirSituacao(alvoU.id, { ativo: true, pendente: false });
        await r.quadros.adicionarUsuarioATodos(alvoU.id);
      });
    },
    async recusar(u, id) {
      exigirBolsista(u);
      if ((await repositorios(db).usuarios.excluirPendente(v.inteiro(id, "usuário"))) === 0)
        throw naoEncontrado("Cadastro pendente não encontrado.");
    },
    async redefinirSenha(u, id, senha) {
      exigirBolsista(u);
      const hash = await bcrypt.hash(v.senha(senha), config.bcryptCusto);
      return db.transaction(async (tx) => {
        const r = repositorios(tx),
          alvoU = await alvo(r, id);
        await r.usuarios.definirSenha(alvoU.id, hash);
        await r.sessoes.excluirDoUsuario(alvoU.id);
      });
    },
  };
}
