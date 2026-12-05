import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { repositorios } from "../repositorios/index.js";
import { somarDias } from "../utils/datas.js";
import * as v from "../utils/validacao.js";
import { conflito, muitasTentativas, naoAutenticado, proibido } from "../utils/erros.js";
import { avisarBolsistas } from "./comum.js";

const CORES = ["#5b9a3a", "#7fb7d9", "#d98fb0", "#e0aa3e", "#b79be0", "#e08a5b"];
const MAX_PENDENTES = 50;
export const hashToken = (t) => crypto.createHash("sha256").update(t).digest("hex");
export const usuarioPublico = (u, { verLogin = true } = {}) => ({
  id: u.id,
  nome: u.nome,
  ...(verLogin ? { login: u.login } : {}),
  perfil: u.perfil,
  cor: u.cor,
  ativo: !!u.ativo,
  pendente: !!u.pendente,
});

export function servicoAuth({ db, config }) {
  const hashFalso = bcrypt.hashSync("senha-inexistente", config.bcryptCusto); // iguala o tempo de resposta quando o usuário não existe
  return {
    async entrar({ login, senha, ip }) {
      login = String(login ?? "")
        .trim()
        .slice(0, 40);
      ip = String(ip ?? "desconhecido");
      const r = repositorios(db);
      const falhas = await r.sessoes.falhasRecentes(login, ip, new Date(Date.now() - config.janelaLoginMin * 60_000));
      if (falhas.porLogin >= config.maxTentativasLogin || falhas.porIp >= config.maxTentativasLogin * 4) {
        throw muitasTentativas(`Muitas tentativas. Tente novamente em ${config.janelaLoginMin} minutos.`);
      }
      const u = await r.usuarios.porLogin(login);
      const confere = await bcrypt.compare(String(senha ?? "").slice(0, 72), u?.senha_hash ?? hashFalso);
      if (!u || !confere) {
        await r.sessoes.registrarAcesso({ usuarioId: u?.id, login, ip, sucesso: false });
        throw naoAutenticado("Usuário ou senha incorretos.");
      }
      if (u.pendente) throw proibido("Seu cadastro ainda aguarda a aprovação do bolsista.");
      if (!u.ativo) throw proibido("Usuário desativado.");
      await r.sessoes.registrarAcesso({ usuarioId: u.id, login, ip, sucesso: true });
      await r.sessoes.limparFalhas(login);
      const token = crypto.randomBytes(32).toString("hex");
      await r.sessoes.criar(hashToken(token), u.id, somarDias(new Date(), config.sessaoDias));
      if (Math.random() < 0.05) await r.sessoes.limparExpiradas();
      return { usuario: usuarioPublico(u), token };
    },
    sair: (token) => repositorios(db).sessoes.excluir(hashToken(token)),
    async autenticar(token) {
      if (!token) return null;
      const u = await repositorios(db).sessoes.usuarioDaSessao(hashToken(String(token)));
      return u && u.ativo && !u.pendente ? u : null;
    },
    // Autocadastro: sempre projetista e pendente de aprovação do bolsista (RF02). O perfil nunca vem do cliente.
    async cadastrar({ nome, login, senha }) {
      nome = v.texto(nome, "seu nome", { obrigatorio: true, max: 120 });
      login = v.login(login);
      senha = v.senha(senha);
      return db.transaction(async (tx) => {
        const r = repositorios(tx);
        if (await r.usuarios.porLogin(login)) throw conflito("Esse usuário já existe.");
        if ((await r.usuarios.contarPendentes()) >= MAX_PENDENTES)
          throw muitasTentativas("Há cadastros demais aguardando aprovação. Fale com o bolsista.");
        const id = await r.usuarios.criar({
          nome,
          login,
          senhaHash: await bcrypt.hash(senha, config.bcryptCusto),
          perfil: "projetista",
          cor: CORES[Date.now() % CORES.length],
          ativo: false,
          pendente: true,
        });
        await avisarBolsistas(r, { id: 0 }, null, `Novo cadastro aguardando aprovação: ${nome}`);
        return { id };
      });
    },
  };
}
