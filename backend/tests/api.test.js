import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { SENHA, cliente, iniciar, temBanco } from "./ajuda.js";

describe("API · integração com o banco", { skip: !temBanco && "defina TEST_DB_NAME (ex.: jurisboard_teste)" }, () => {
  let ctx;
  const id = {};
  let adm, ana, bruno, leitor;

  const logar = async (login) => {
    const c = cliente(ctx.base),
      r = await c.chamar("POST", "/sessao", { login, senha: SENHA });
    assert.equal(r.status, 200, `login de ${login}`);
    return c;
  };
  const tarefa = async (extra = {}) => {
    const r = await adm.chamar("POST", "/cartoes", {
      quadroId: id.quadro,
      titulo: "Tarefa",
      responsaveis: [id.ana],
      ...extra,
    });
    assert.equal(r.status, 201, JSON.stringify(r.dados));
    return r.dados.id;
  };
  const ler = async (c, cartaoId) => (await c.chamar("GET", "/carga")).dados.cartoes.find((x) => x.id === cartaoId);
  const arquivo = (nome = "relatório.html", conteudo = "<h1>oi</h1>") => {
    const f = new FormData();
    f.append("link", "");
    f.append("texto", "");
    f.append("arquivo", new Blob([conteudo], { type: "text/html" }), nome);
    return f;
  };

  before(async () => {
    ctx = await iniciar();
    id.julio = await ctx.criarUsuario("Julio Bolsista", "julio", "bolsista");
    id.ana = await ctx.criarUsuario("Ana Projetista", "ana", "projetista");
    id.bruno = await ctx.criarUsuario("Bruno Projetista", "bruno", "projetista");
    id.profa = await ctx.criarUsuario("Profa Leitora", "profa", "leitor");
    [adm, ana, bruno, leitor] = await Promise.all(["julio", "ana", "bruno", "profa"].map(logar));
    id.quadro = (
      await adm.chamar("POST", "/quadros", { nome: "2026.2", participantes: [id.ana, id.bruno, id.profa] })
    ).dados.id;
  });
  after(() => ctx.fechar());

  it("exige login e recusa senha errada", async () => {
    assert.equal((await cliente(ctx.base).chamar("GET", "/carga")).status, 401);
    assert.equal((await cliente(ctx.base).chamar("POST", "/sessao", { login: "ana", senha: "errada" })).status, 401);
    assert.equal((await cliente(ctx.base).chamar("GET", "/sessao")).dados, null);
  });

  it("bloqueia após várias tentativas de login (429)", async () => {
    const c = cliente(ctx.base);
    for (let i = 0; i < ctx.config.maxTentativasLogin; i++)
      await c.chamar("POST", "/sessao", { login: "fantasma", senha: "x" });
    assert.equal((await c.chamar("POST", "/sessao", { login: "fantasma", senha: "x" })).status, 429);
  });

  it("cadastro fica pendente até o bolsista aprovar", async () => {
    const c = cliente(ctx.base);
    assert.equal(
      (await c.chamar("POST", "/cadastro", { nome: "Dani Souza", login: "dani", senha: "abc123", perfil: "bolsista" }))
        .status,
      201,
    );
    assert.equal((await c.chamar("POST", "/cadastro", { nome: "Outra", login: "DANI", senha: "abc123" })).status, 409);
    const t = await c.chamar("POST", "/sessao", { login: "dani", senha: "abc123" });
    assert.equal(t.status, 403);
    assert.match(t.dados.erro, /aprovação/);
    const lista = (await adm.chamar("GET", "/carga")).dados.usuarios;
    const dani = lista.find((u) => u.login === "dani");
    assert.equal(dani.perfil, "projetista");
    assert.equal(dani.pendente, true); // perfil nunca vem do cliente
    assert.equal(
      (await ana.chamar("GET", "/carga")).dados.usuarios.some((u) => u.nome === "Dani Souza"),
      false,
    );
    assert.equal((await ana.chamar("POST", `/usuarios/${dani.id}/aprovar`)).status, 403);
    assert.equal((await adm.chamar("POST", `/usuarios/${dani.id}/aprovar`)).status, 204);
    assert.equal((await c.chamar("POST", "/sessao", { login: "dani", senha: "abc123" })).status, 200);
  });

  it("projetista não mexe em cartão que não é dele; leitor só consulta", async () => {
    const c = await tarefa();
    assert.equal((await bruno.chamar("POST", `/cartoes/${c}/comentarios`, { texto: "oi" })).status, 403);
    assert.equal((await bruno.chamar("PATCH", `/cartoes/${c}/mover`, { coluna: 1 })).status, 403);
    assert.equal((await bruno.chamar("PUT", `/cartoes/${c}/dossie`, { resumo: "x" })).status, 403);
    assert.equal((await leitor.chamar("PATCH", `/cartoes/${c}/mover`, { coluna: 1 })).status, 403);
    assert.equal(
      (await leitor.chamar("POST", "/biblioteca", { tipo: "sumula", titulo: "x", disciplina: "Direito Penal" })).status,
      403,
    );
    assert.equal(
      (await ana.chamar("POST", "/cartoes", { quadroId: id.quadro, titulo: "x", responsaveis: [id.ana] })).status,
      403,
    );
    assert.equal((await ana.chamar("POST", `/cartoes/${c}/comentarios`, { texto: "feito!" })).status, 204);
    assert.equal((await ana.chamar("PATCH", `/cartoes/${c}/mover`, { coluna: 1 })).status, 204);
    assert.equal((await ana.chamar("PATCH", `/cartoes/${c}/mover`, { coluna: 3 })).status, 403); // só o bolsista conclui
    assert.equal((await ana.chamar("POST", `/cartoes/${c}/finalizar`)).status, 403);
  });

  it("finalizar com anexo enviado funciona e aprova a entrega (o erro do relato)", async () => {
    const c = await tarefa({ exigencias: [{ tipo: "arquivo", obrigatoria: true }] });
    const semEntrega = await adm.chamar("POST", `/cartoes/${c}/finalizar`);
    assert.equal(semEntrega.status, 400);
    assert.match(semEntrega.dados.erro, /não enviou a entrega/);
    const incompleto = new FormData();
    incompleto.append("link", "");
    incompleto.append("texto", "");
    assert.equal((await ana.chamar("POST", `/cartoes/${c}/entrega`, incompleto)).status, 400);
    assert.equal((await bruno.chamar("POST", `/cartoes/${c}/entrega`, arquivo())).status, 403);
    assert.equal((await ana.chamar("POST", `/cartoes/${c}/entrega`, arquivo())).status, 204);
    const enviado = await ler(ana, c);
    assert.equal(enviado.coluna, 2);
    assert.equal(enviado.entrega.status, "enviada");
    assert.equal(enviado.entrega.arquivoNome, "relatório.html");
    assert.equal((await adm.chamar("PATCH", `/cartoes/${c}/mover`, { coluna: 3 })).status, 204); // arrastar para Concluído
    const final = await ler(adm, c);
    assert.equal(final.coluna, 3);
    assert.equal(final.entrega.status, "aprovada");
    assert.ok(final.historico.some((h) => h.acao === "aprovou a entrega"));
    // download seguro do anexo
    const baixar = await adm.chamar("GET", `/anexos/${final.entrega.arquivoId}`);
    assert.equal(baixar.status, 200);
    assert.equal(baixar.dados, "<h1>oi</h1>");
    assert.match(baixar.headers.get("content-disposition"), /^attachment/);
    assert.equal(baixar.headers.get("content-type"), "application/octet-stream");
    assert.equal((await cliente(ctx.base).chamar("GET", `/anexos/${final.entrega.arquivoId}`)).status, 401);
  });

  it("entrega devolvida volta para Em andamento e impede finalizar até reenviar", async () => {
    const c = await tarefa({ exigencias: [{ tipo: "texto", obrigatoria: true }] });
    const f = new FormData();
    f.append("link", "");
    f.append("texto", "primeira versão");
    assert.equal((await ana.chamar("POST", `/cartoes/${c}/entrega`, f)).status, 204);
    assert.equal(
      (await adm.chamar("POST", `/cartoes/${c}/entrega/revisao`, { aprovar: false, comentario: "Cite a lei" })).status,
      204,
    );
    const dev = await ler(ana, c);
    assert.equal(dev.coluna, 1);
    assert.equal(dev.entrega.status, "devolvida");
    assert.equal(dev.entrega.comentarioRevisao, "Cite a lei");
    assert.match((await adm.chamar("POST", `/cartoes/${c}/finalizar`)).dados.erro, /devolvida/);
    const f2 = new FormData();
    f2.append("link", "");
    f2.append("texto", "segunda versão");
    assert.equal((await ana.chamar("POST", `/cartoes/${c}/entrega`, f2)).status, 204);
    assert.equal((await adm.chamar("POST", `/cartoes/${c}/finalizar`)).status, 204);
  });

  it("checklist: responsável marca, outro projetista não, e finalizada trava", async () => {
    const c = await tarefa({ checklist: ["Ler a lei", "Escrever resumo", "  "] });
    const antes = await ler(ana, c);
    assert.equal(antes.checklist.length, 2);
    const item = antes.checklist[0].id;
    assert.equal((await bruno.chamar("POST", `/cartoes/${c}/checklist/${item}/alternar`)).status, 403);
    assert.equal((await ana.chamar("POST", `/cartoes/${c}/checklist/${item}/alternar`)).status, 204);
    assert.equal((await ler(ana, c)).checklist[0].feito, true);
    assert.equal((await adm.chamar("POST", `/cartoes/${c}/finalizar`)).status, 204);
    assert.equal((await ana.chamar("POST", `/cartoes/${c}/checklist/${item}/alternar`)).status, 400);
    assert.equal((await adm.chamar("POST", `/cartoes/${c}/finalizar`)).status, 400);
  });

  it("solicitação de prorrogação só muda o prazo quando atendida", async () => {
    const c = await tarefa({ prazo: "2030-01-10" });
    const s = (
      await ana.chamar("POST", `/cartoes/${c}/solicitacoes`, {
        tipo: "Prorrogação de prazo",
        descricao: "Preciso de mais tempo",
      })
    ).dados.id;
    assert.equal((await ler(ana, c)).prazo, "2030-01-10");
    assert.equal((await ana.chamar("POST", `/cartoes/${c}/solicitacoes/${s}/resposta`, { atender: true })).status, 403);
    assert.equal(
      (
        await adm.chamar("POST", `/cartoes/${c}/solicitacoes/${s}/resposta`, {
          atender: true,
          resposta: "ok",
          novoPrazo: "2030-02-20",
        })
      ).status,
      204,
    );
    const depois = await ler(ana, c);
    assert.equal(depois.prazo, "2030-02-20");
    assert.equal(depois.solicitacoes[0].status, "atendida");
    assert.ok(depois.historico.some((h) => /10\/01\/2030 para 20\/02\/2030/.test(h.acao)));
    assert.equal(
      (await adm.chamar("POST", `/cartoes/${c}/solicitacoes/${s}/resposta`, { atender: false })).status,
      400,
    );
  });

  it("gera um único aviso de prazo vencido por cartão (RN08)", async () => {
    const c = await tarefa({ prazo: "2000-01-01", titulo: "Atrasada" });
    const contar = async () =>
      (await ana.chamar("GET", "/carga")).dados.notificacoes.filter(
        (n) => n.cartaoId === c && /vencido/.test(n.mensagem),
      ).length;
    assert.equal(await contar(), 1);
    assert.equal(await contar(), 1);
    const n = (await ana.chamar("GET", "/carga")).dados.notificacoes.find((x) => x.cartaoId === c);
    assert.equal((await ana.chamar("POST", `/notificacoes/${n.id}/lida`)).status, 204);
    assert.equal((await ana.chamar("GET", "/carga")).dados.notificacoes.find((x) => x.id === n.id).lida, true);
  });

  it("biblioteca e dossiê: edição por autor/bolsista e seção compatível", async () => {
    const novo = await ana.chamar("POST", "/biblioteca", {
      tipo: "legislacao",
      titulo: "LEP art. 126",
      disciplina: "Execução Penal",
      link: "https://planalto.gov.br",
    });
    assert.equal(novo.status, 201);
    const item = novo.dados.id;
    assert.equal(
      (
        await ana.chamar("POST", "/biblioteca", {
          tipo: "sumula",
          titulo: "x",
          disciplina: "Penal",
          link: "javascript:alert(1)",
        })
      ).status,
      400,
    );
    assert.equal(
      (
        await bruno.chamar("PUT", `/biblioteca/${item}`, {
          tipo: "legislacao",
          titulo: "invadido",
          disciplina: "Execução Penal",
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await adm.chamar("PUT", `/biblioteca/${item}`, {
          tipo: "legislacao",
          titulo: "LEP art. 126 (revisado)",
          disciplina: "Execução Penal",
        })
      ).status,
      200,
    );
    assert.equal((await bruno.chamar("POST", `/biblioteca/${item}/favorito`)).status, 204);
    assert.equal(
      (await bruno.chamar("POST", `/biblioteca/${item}/notas`, { texto: "Ver também art. 127" })).status,
      204,
    );
    const c = await tarefa();
    assert.equal(
      (await ana.chamar("POST", `/cartoes/${c}/dossie/itens`, { itemId: item, secao: "jurisprudencia" })).status,
      400,
    );
    assert.equal(
      (await ana.chamar("POST", `/cartoes/${c}/dossie/itens`, { itemId: item, secao: "legislacao" })).status,
      204,
    );
    assert.equal(
      (await ana.chamar("PUT", `/cartoes/${c}/dossie`, { resumo: "Remição pelo estudo", doutrina: "", anotacoes: "" }))
        .status,
      204,
    );
    const d = (await ler(leitor, c)).dossie; // leitor consegue consultar
    assert.equal(d.resumo, "Remição pelo estudo");
    assert.deepEqual(d.itens, [{ itemId: item, secao: "legislacao" }]);
    const b = (await ana.chamar("GET", "/carga")).dados.biblioteca.find((x) => x.id === item);
    assert.equal(b.titulo, "LEP art. 126 (revisado)");
    assert.deepEqual(b.favoritos, [id.bruno]);
    assert.equal(b.notas.length, 1);
    assert.equal((await ana.chamar("DELETE", `/cartoes/${c}/dossie/itens/${item}?secao=legislacao`)).status, 204);
    assert.deepEqual((await ler(ana, c)).dossie.itens, []);
  });

  it("administração: criar, desativar (derruba a sessão) e redefinir senha", async () => {
    const novo = await adm.chamar("POST", "/usuarios", {
      nome: "Carla Souza",
      login: "carla",
      perfil: "projetista",
      senha: "inicial1",
    });
    assert.equal(novo.status, 201);
    const c = cliente(ctx.base);
    assert.equal((await c.chamar("POST", "/sessao", { login: "carla", senha: "inicial1" })).status, 200);
    assert.equal(
      (await ana.chamar("POST", "/usuarios", { nome: "X", login: "xx1", perfil: "bolsista", senha: "123456" })).status,
      403,
    );
    assert.equal((await adm.chamar("POST", `/usuarios/${novo.dados.id}/senha`, { senha: "nova-senha" })).status, 204);
    assert.equal((await c.chamar("GET", "/carga")).status, 401); // senha nova encerra sessões antigas
    assert.equal((await adm.chamar("POST", `/usuarios/${id.julio}/alternar-ativo`)).status, 400); // não desativa a si mesmo
    assert.equal((await adm.chamar("POST", `/usuarios/${novo.dados.id}/alternar-ativo`)).status, 204);
    assert.equal(
      (await cliente(ctx.base).chamar("POST", "/sessao", { login: "carla", senha: "nova-senha" })).status,
      403,
    );
  });

  it("backup: exporta, restaura e invalida sessões", async () => {
    assert.equal((await ana.chamar("GET", "/backup")).status, 403);
    const copia = await adm.chamar("GET", "/backup");
    assert.equal(copia.status, 200);
    assert.equal(copia.dados.versao, 1);
    const extra = await tarefa({ titulo: "Criada depois do backup" });
    assert.ok(await ler(adm, extra));
    assert.equal((await adm.chamar("POST", "/backup", { versao: 1, tabelas: { usuarios: [] } })).status, 400);
    assert.equal(
      (
        await adm.chamar("POST", "/backup", {
          versao: 1,
          tabelas: { ...copia.dados.tabelas, cartoes: [{ id: 1, "x`; DROP TABLE usuarios; --": 1 }] },
        })
      ).status,
      400,
    );
    assert.equal((await adm.chamar("POST", "/backup", copia.dados)).status, 204);
    assert.equal((await adm.chamar("GET", "/carga")).status, 401); // restauração encerra as sessões
    const novo = await logar("julio");
    assert.equal(await ler(novo, extra), undefined);
    assert.ok((await novo.chamar("GET", "/carga")).dados.cartoes.length > 0);
  });
});
