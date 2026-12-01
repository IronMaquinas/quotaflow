// backend/server.js
require("dotenv").config();
const express = require("express");
const fileUpload = require("express-fileupload");
const cors = require("cors");
const cron = require("node-cron");

const { DB, initializeDB } = require("./db");
const tenantMiddleware = require("./middleware/tenantMiddleware");
const fornecedorMiddleware = require("./middleware/fornecedorMiddleware");
const authRoutes = require("./routes/auth");
const cotacoesRoutes = require("./routes/cotacoes");
const fornecedoresRoutes = require("./routes/fornecedores");
const emailRoutes = require("./routes/email");
const cnpjRoutes = require("./routes/cnpj");
const usuariosRoutes = require("./routes/usuarios");
const equipamentosRouter = require('./routes/equipamentos');
const tarefasRoutes = require('./routes/tarefas');
const catalogoRoutes = require("./routes/catalogo");

const app = express();
// Q21: o Render fica na frente (1 proxy). Sem isto, req.ip era o IP do proxy: o limite de tentativas da prova / BID / AT / NPS
// valia para TODO MUNDO do mesmo link, e o IP gravado como evidência (aceite do BID, prova) era o do Render. TRUST_PROXY=0 desliga.
app.set('trust proxy', process.env.TRUST_PROXY === undefined ? 1 : (/^\d+$/.test(process.env.TRUST_PROXY) ? Number(process.env.TRUST_PROXY) : process.env.TRUST_PROXY));
const PORT = process.env.PORT || 3001;
const ordensVendaRoutes = require('./routes/ordensVenda');
const spotRoutes = require('./routes/spot');
const fornecedorRoutes = require('./routes/fornecedor');
const itensConsumoRoutes = require('./routes/estoque/itensConsumo');
const movimentacoesRoutes = require('./routes/estoque/movimentacoes');
const recompraRoutes = require('./routes/estoque/recompra');
const configEstoqueRoutes = require('./routes/estoque/configuracoes');
const solicitacoesRoutes = require('./routes/estoque/solicitacoes');
const ordemServicoRoutes = require('./routes/estoque/ordemServico');
const reservasRoutes = require('./routes/estoque/reservas');
const enderecosRoutes = require('./routes/estoque/enderecos'); // M4.4-etapa-6c
const fornecedorProdutosRouter = require('./routes/fornecedorProdutos');
const buscaFornecedoresRouter = require('./routes/buscaFornecedores');
const catalogoBuscaRouter = require('./routes/catalogoBusca');
const naoConformidadesRoutes = require('./routes/naoConformidades');
const configuracoesRoutes = require('./routes/configuracoes');
const fornecedorNCRoutes = require('./routes/fornecedorNC');
const recomendacoesRoutes = require('./routes/recomendacoes'); // e-mails Pro do Canal Spot (etapa 8)
const { enviarResumoDiario } = require('./services/recomendacoesEmail');

// ── Middlewares ──────────────────────────────
const allowedOrigins = [
  'https://kotuno.netlify.app',
  'https://quotaflow.netlify.app',
  'http://localhost:5173'
];

app.use(cors({
  origin: function (origin, callback) {
    // Permite requisições sem origin (ex: Postman) ou se origin estiver na lista
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));
app.use(express.json({ limit: '15mb' }));
app.use(fileUpload());

// M4.6: reescreve PATCH → PUT. O front (apiService.js) chama PATCH em
// várias rotas (chamados, cotacoes, fornecedores, equipamentos, tarefas),
// mas o backend registra tudo como PUT. Normaliza o método ANTES do router.
app.use((req, res, next) => {
  if (req.method === 'PATCH') {
    req.method = 'PUT';
  }
  next();
});

// ── Rotas ────────────────────────────────────
const { exigirModulo } = require('./middleware/exigirModulo'); // etapa 18k: 🧩 módulo não contratado → 409
app.use("/api/auth",         authRoutes);
// 18v: 💳 teste grátis terminou sem contratar → SÓ LEITURA (GET liberado; o resto 409 com "Escolha um plano em ⭐ Meu plano")
app.use('/api', require('./services/assinaturas').somenteLeituraNoFimDoTeste(() => require('./db').supabase));
// 18s: 🧩 bloqueio na API — Requisição/OS (/chamados) com Compras, Manutenção ou Estoque; cotação com Compras ou Cotações;
//   o que vai ao fornecedor (enviar, adicionar, reenviar, renegociar, revalidar) só com "Cotações e Canal Spot".
const COTACAO_FORNECEDOR = /^\/(enviar|[^/]+\/(fornecedores|adicionar-fornecedores|fornecedor\/[^/]+\/renegociar|fornecedores\/[^/]+\/(reenviar-email|revalidar)))(\/|$)/;
const modChamados = exigirModulo(['compras', 'manutencao', 'estoque']); const modCotacao = exigirModulo(['compras', 'cotacoes_spot']); const modCotFornecedor = exigirModulo('cotacoes_spot');
app.use("/api/cotacoes", tenantMiddleware, (req, res, next) => (req.path.startsWith('/chamados') ? modChamados : req.method !== 'GET' && COTACAO_FORNECEDOR.test(req.path) ? modCotFornecedor : modCotacao)(req, res, next), cotacoesRoutes);
app.use("/api/catalogo",     tenantMiddleware, catalogoRoutes);
app.use("/api/fornecedores", tenantMiddleware, fornecedoresRoutes); // Fornecedor do Cliente
app.use("/api/email",        tenantMiddleware, emailRoutes);
app.use("/api/cnpj",         tenantMiddleware, cnpjRoutes);
app.use("/api/usuarios",     tenantMiddleware, usuariosRoutes);
app.use('/api/equipamentos', tenantMiddleware, equipamentosRouter);
app.use('/api/tarefas',      tenantMiddleware, tarefasRoutes);
app.use('/api', require('./routes/portalFornecedor'));
app.use('/api/ordens-venda', tenantMiddleware, exigirModulo(['compras', 'estoque']), ordensVendaRoutes);
app.use('/api/fornecedor', fornecedorRoutes); // Fornecedor anunciante com perfil de fornecedor exclusivo
app.use('/api/fornecedor', fornecedorProdutosRouter); // Upload/listagem de produtos do fornecedor (mesmo domínio de fornecedorRoutes)
app.use('/api/fornecedor/nao-conformidades', fornecedorNCRoutes);
app.use('/api/busca-fornecedores', tenantMiddleware, buscaFornecedoresRouter);
app.use('/api/catalogo', tenantMiddleware, catalogoBuscaRouter);
app.use('/api/estoque/itens', tenantMiddleware, exigirModulo(['estoque', 'compras', 'manutencao']), itensConsumoRoutes);
app.use('/api/estoque/movimentacoes', tenantMiddleware, exigirModulo(['estoque', 'compras', 'epi']), movimentacoesRoutes);
app.use('/api/estoque/recompra', tenantMiddleware, exigirModulo('estoque'), recompraRoutes);
app.use('/api/estoque/configuracoes', tenantMiddleware, exigirModulo('estoque'), configEstoqueRoutes);
app.use('/api/estoque/solicitacoes', tenantMiddleware, solicitacoesRoutes);
// M4.4-etapa-6c: catálogo de endereços (CRUD)
app.use('/api/estoque/enderecos', tenantMiddleware, exigirModulo('estoque'), enderecosRoutes);
app.use('/api/estoque', solicitacoesRoutes);
app.use('/api/estoque/ordem-servico', tenantMiddleware, ordemServicoRoutes);
app.use('/api/estoque', tenantMiddleware, reservasRoutes);
app.use('/api/nao-conformidades', tenantMiddleware, exigirModulo(['nao_conformidades', 'manutencao']), naoConformidadesRoutes);
app.use('/api/configuracoes', tenantMiddleware, configuracoesRoutes);

// Etapa 10c: esta rota era PÚBLICA (sem login) e listava todas as demandas abertas
// com o nome da empresa compradora. Agora exige fornecedor logado e verificado
// (global) — mesma regra do Canal Spot (services/acessoSpot.js).
app.get('/api/spot/publicas', fornecedorMiddleware, require('./services/acessoSpot').exigirAcessoSpot, async (req, res) => {
  try {
    const demandasAbertas = await DB.select('demandas_spot', { status: 'aberta' });

    const demandas = await Promise.all(demandasAbertas.map(async (ds) => {
      const tenant = await DB.selectOne('tenants', { id: ds.tenant_id });
      return {
        id: ds.id,
        tenant_id: ds.tenant_id,
        descricao_equipamento: ds.descricao_equipamento,
        marca_modelo: ds.marca_modelo,
        componente: ds.componente,
        part_number: ds.part_number,
        quantidade: ds.quantidade,
        comentarios: ds.comentarios,
        urgencia: ds.urgencia,
        criado_em: ds.criado_em,
        empresa_nome: tenant?.nome ?? null
      };
    }));

    demandas.sort((a, b) => new Date(b.criado_em) - new Date(a.criado_em));

    res.json(demandas);
  } catch (err) {
    console.error('❌ Erro ao listar demandas públicas:', err.message);
    res.status(500).json({ erro: err.message });
  }
});

// Rotas protegidas (exigem autenticação)
// 18s: 🧩 Canal Spot do comprador só com o módulo "Cotações e Canal Spot" (o lado do fornecedor segue pelo acesso dele)
const modSpot = exigirModulo('cotacoes_spot');
app.use('/api/spot', (req, res, next) => (/^\/(demandas|config|indicador-atencao)(\/|$)/.test(req.path) ? tenantMiddleware(req, res, () => modSpot(req, res, next)) : next()), spotRoutes);
app.use('/api/atuacao', require('./routes/atuacao'));
// Sem middleware: resumo-diario exige x-cron-secret; descadastro usa token do e-mail
app.use('/api/recomendacoes', recomendacoesRoutes);
app.use('/api/plataforma', require('./routes/plataforma')); // Console da Plataforma (etapa 11b) — autenticação própria
app.use('/api/manutencao', tenantMiddleware, exigirModulo('manutencao'), require('./routes/manutencao')); // Calendário de manutenção (etapa 12a) — só leitura
// 18t: 🧩 abas de Pessoas por módulo — /epi, /multas e /treinamentos exigem o próprio módulo (o resto, Colaboradores, como antes)
const modPessoas = { epi: exigirModulo('epi'), multas: exigirModulo('multas'), treinamentos: exigirModulo('treinamentos') };
app.use('/api/patio', tenantMiddleware, exigirModulo('patio_cliente'), require('./routes/patio')); // 18z: 📦 propriedade do cliente
app.use('/api/pessoas/gestao', tenantMiddleware, exigirModulo('sgq')); // Q15: 📘 documentos do sistema de gestão = módulo SGQ
app.use('/api/pessoas', tenantMiddleware, exigirModulo('colaboradores', { somenteEscrita: true }), (req, res, next) => { const k = (req.path.match(/^\/(epi|multas|treinamentos)(\/|$)/) || [])[1]; return k ? modPessoas[k](req, res, next) : next(); }, require('./routes/pessoas')); // Colaboradores e documentos com vencimento (etapa 12c)
app.use('/api/meus-treinamentos', tenantMiddleware, exigirModulo('treinamentos'), require('./routes/meusTreinamentos'));
app.use('/api/meus-procedimentos', tenantMiddleware, require('./routes/meusProcedimentos'));
app.use('/api/valor-gerado', tenantMiddleware, require('./routes/valorGerado'));
app.use('/api/suprimentos', tenantMiddleware, require('./routes/suprimentos')); // R1: 📊 Suprimentos com dados reais
app.use('/api/nps', tenantMiddleware, exigirModulo('nps'), require('./routes/nps')); // N1: ⭐ NPS
app.use('/api/auditorias', tenantMiddleware, exigirModulo('sgq'), require('./routes/auditorias')); // A1: 🔎 auditorias do sistema de gestão
app.use('/api/analise-critica', tenantMiddleware, exigirModulo('sgq'), require('./routes/analiseCritica')); // R2: 🧭 análise crítica pela direção (ISO 9.3)
app.use('/api/foto-cartao', tenantMiddleware, exigirModulo('inspecao_campo'), require('./routes/fotoCartao')); // E1: 📸 foto com cartão (ex.: etiqueta de ultrassom de pá eólica)
app.use('/api/turismo', tenantMiddleware, exigirModulo('turismo'), require('./routes/turismo')); // T1: 🚌 viagens e embarque
app.use('/api/sala-controle', tenantMiddleware, require('./routes/salaControle'));
app.use('/api/metas', tenantMiddleware, require('./routes/metas'));
app.use('/api/beta', tenantMiddleware, require('./routes/beta'));
app.use('/api/ausencias', tenantMiddleware, require('./routes/ausencias'));
app.use('/api/tipos-equipamento', tenantMiddleware, require('./routes/tiposEquipamento')); // B2.0: 🚛 tipos de equipamento da empresa // B1.15: 🏖 ausências (férias) para AT, OS, tarefas, turmas e busca de pessoas // B1 — 👋 Beta (assistente por texto, só consulta) // SC2 — 🎯 metas do negócio // SC1 — 🛰 Início por perfil // 5a — 💰 valor gerado (ganhos medidos) // 18zz.2 — 📘 colaborador lê os procedimentos
app.use('/api/minhas-viagens', tenantMiddleware, exigirModulo('transporte'), require('./routes/minhasViagens')); // etapa 17a — 🚛 motorista logado // etapa 12e.2b — colaborador logado
app.use('/api/prova', require('./routes/provaPublica')); // etapa 12e.2b — link externo da prova (público, CPF + nascimento)
app.use('/api/autuacoes', tenantMiddleware, exigirModulo('nao_conformidades'), require('./routes/autuacoes')); // etapa 12i — autuações da empresa (requisito legal)
app.use('/api/inspecoes', tenantMiddleware, exigirModulo(['inspecoes', 'contratos_locacao', 'manutencao']), require('./routes/inspecoes')); // etapa 14a — inspeções de equipamento
app.use('/api/inspecao-link', require('./routes/inspecaoLink')); // etapa 14b.1 — inspeção de terceiros (link público)
app.use('/api/contratos', tenantMiddleware, exigirModulo('contratos_locacao'), require('./routes/contratos')); // etapa 14b.3 — contratos de locação (empresa)
app.use('/api/monitor-cnpj', tenantMiddleware, exigirModulo('fornecedores'), require('./routes/monitorCnpj')); // etapa 14e — 🛡 Monitor de CNPJs
app.use('/api/comercial', tenantMiddleware, exigirModulo('crm_bid'), require('./routes/comercial')); // etapa 15a — 📈 Comercial (mini-CRM + BID)
app.use('/api/programacao', tenantMiddleware, exigirModulo('transporte'), require('./routes/programacao')); // etapa 16a — 🚛 Programação (execuções / AT)
app.use('/api/nps-link', require('./routes/npsLink')); // N1: ⭐ link público da pesquisa de satisfação
app.use('/api/bid-link', require('./routes/bidLink')); // etapa 15b — link do cliente para o BID (público, token)
app.use('/api/at-link', require('./routes/atLink')); // etapa 16c — link do motorista para a AT (público, token)
app.use('/api/reserva-link', require('./routes/reservaLink')); // T2 — 🔗 link de cadastro da reserva de turismo (público, token)
app.use('/api/parceria-convite', require('./routes/parceriaConvite')); // T4 — 🤝 convite da agência para a empresa de ônibus (público, token)
app.get('/api/site', async (req, res) => { // Q42: 🌐 página inicial (público)
  try { res.json(await require('./services/site').publico(require('./db').supabase)); }
  catch (e) { console.error('⚠️ /api/site:', e.message); res.json({ whatsapp: null, email: null, campanha: null }); }
});
app.get('/api/campanha/:codigo', async (req, res) => { // Q41: 🎁 convite de fundadores (público — tela de cadastro)
  try { const r = await require('./services/fundadores').publica(require('./db').supabase, req.params.codigo); if (r.erro) return res.status(r.status || 400).json({ erro: r.erro }); res.json(r); }
  catch (e) { console.error('⚠️ /api/campanha:', e.message); res.status(500).json({ erro: 'Não foi possível consultar o convite agora.' }); }
});
app.get('/api/legal', async (req, res) => { try { res.json(await require('./services/termos').publico(require('./db').supabase)); } catch (e) { console.error('ERR legal', e.message); res.status(500).json({ erro: 'Erro interno' }); } }); // L2 — ⚖ texto vigente (público)
app.use('/api/termos', tenantMiddleware, require('./routes/termos')); // L1 — ⚖ termos de uso, privacidade (LGPD) e exclusão da conta
app.use('/api/turismo-parceiro', tenantMiddleware, exigirModulo(['turismo_parceiro', 'turismo']), require('./routes/turismoParceiro')); // T4 — 🤝 a empresa de ônibus nas viagens em que é parceira
app.use('/api/notificacoes', tenantMiddleware, require('./routes/notificacoes').usuario); // etapa 18n: 🔔 Central de Notificações
app.use('/api/notificacoes-fornecedor', fornecedorMiddleware, require('./routes/notificacoes').fornecedor); // etapa 18n
app.use('/api/ocorrencias', tenantMiddleware, exigirModulo('ocorrencias'), require('./routes/ocorrencias')); // etapa 18h — ⚠️ ocorrências / sinistros (SIN)
app.use('/api/locatario', tenantMiddleware, exigirModulo('contratos_locacao'), require('./routes/locatario')); // etapa 14b.3 — área do locatário

// Rota de saúde (Railway usa para verificar se o servidor está rodando)
app.get("/health", (req, res) => res.json({ status: "ok", timestamp: new Date().toISOString() }));

app.get("/api/cotacao/:token", async (req, res) => {
  try {
    const { token } = req.params;

    const cf = await DB.selectOne('cotacao_fornecedores', { token });
    if (!cf) {
      return res.status(404).json({ erro: "Cotação não encontrada ou link inválido." });
    }

    const cotacao = await DB.selectOne('cotacoes', { id: cf.cotacao_id });
    const chamado = cotacao ? await DB.selectOne('chamados', { id: cotacao.chamado_id }) : null;
    const tenant = await DB.selectOne('tenants', { id: cf.tenant_id });

    res.json({
      id: cf.id,
      tenant_id: cf.tenant_id,
      cotacao_id: cf.cotacao_id,
      fornecedor_nome: cf.fornecedor_nome,
      fornecedor_email: cf.fornecedor_email,
      token: cf.token,
      status: cf.status,
      valor: cf.valor,
      prazo: cf.prazo,
      frete: cf.frete,
      valor_frete: cf.valor_frete,
      obs: cf.obs,
      data_resposta: cf.data_resposta,
      enviado_em: cf.enviado_em,
      chamado_id: chamado?.id ?? null,
      chamado_status: cotacao?.status ?? null,
      numero: chamado?.numero ?? null,
      peca: chamado?.peca ?? null,
      codigo: chamado?.codigo ?? null,
      urgencia: chamado?.urgencia ?? null,
      empresa_nome: tenant?.nome ?? null
    });
  } catch (err) {
    console.error("❌ Erro ao buscar cotação:", err.message);
    res.status(500).json({ erro: err.message });
  }
});

// FIX (2026-09, mesmo problema): a query original usava
// "UPDATE cotacao_fornecedores SET ... WHERE token = $6" via DB.raw() — sem
// nenhum "FROM", então nem cai no fallback genérico de SELECT, quebra com
// "Raw query não suportada". Reescrito sem raw(): busca o registro pelo
// token de verdade (DB.selectOne) e atualiza só aquela linha.
app.post("/api/cotacao/:token/responder", async (req, res) => {
  try {
    const { token } = req.params;
    const { valor, prazo, frete, valorFrete, obs } = req.body;

    const cot = await DB.selectOne('cotacao_fornecedores', { token });
    if (!cot) {
      return res.status(404).json({ erro: "Link inválido." });
    }

    if (cot.status === "respondido") {
      return res.status(400).json({ erro: "Esta cotação já foi respondida." });
    }

    const atualizado = await DB.update('cotacao_fornecedores', cot.id, {
      status: 'respondido',
      valor,
      prazo,
      frete: frete || "CIF",
      valor_frete: valorFrete || 0,
      obs: obs || "",
      data_resposta: new Date()
    });

    // Notificar comprador por e-mail
    const { enviarEmailRespostaRecebida } = require("./services/emailService");
    enviarEmailRespostaRecebida(atualizado).catch(console.error);

    res.json({ ok: true, mensagem: "Proposta recebida! Um e-mail de confirmação foi enviado.", cotacao: atualizado });
  } catch (err) {
    console.error("❌ Erro ao responder cotação:", err.message);
    res.status(500).json({ erro: err.message });
  }
});

// ── Job: monitoramento mensal de CNPJs ───────
// Roda no dia 1 de cada mês às 8h
// cron.schedule("0 8 1 * *", () => {
//   console.log("[CRON] Iniciando verificação mensal de CNPJs...");
//   verificarCNPJsFornecedores().catch(console.error);
// }); // COMENTAR POR ENQUANTO

// ── Job: resumo diário de recomendações do Canal Spot (plano Pro) ───
// Só liga com CRON_INTERNO=1 — use quando o servidor fica sempre ligado
// (Render pago). No Render grátis o servidor dorme: o disparo vem do Supabase
// (pg_cron chamando POST /api/recomendacoes/resumo-diario).
if (process.env.CRON_INTERNO === '1') {
  // etapa 18n: 📱 regra contra excesso das notificações no celular — a cada 5 min (o canal Telegram/app liga depois)
  cron.schedule('*/5 * * * *', () => {
    require('./services/notificacoes').avaliarPush(require('./db').supabase).then((r) => { if (r.registradas || r.enviadas) console.log('📱 [notificacoes] celular:', JSON.stringify(r)); }).catch((e) => console.error('⚠️ [notificacoes] regra:', e.message));
  }, { timezone: 'America/Sao_Paulo' });
  cron.schedule('*/5 * * * *', () => { // 18q: ✉️ conversa 4 h sem ler → e-mail (uma vez por assunto)
    require('./services/notificacoes').avaliarEmail(require('./db').supabase).then((r) => { if (r.enviados || r.falhou) console.log('✉️ [notificacoes] e-mail 4 h:', JSON.stringify(r)); }).catch((e) => console.error('⚠️ [notificacoes] e-mail 4 h:', e.message));
  }, { timezone: 'America/Sao_Paulo' });
  cron.schedule('0 9 * * *', () => { // 18v: 🎁 aviso "faltam 3 dias" do teste grátis
    require('./services/assinaturas').avisarFimDoTeste(require('./db').supabase).then((r) => { if (r.avisados) console.log('🎁 [assinaturas] avisos de fim de teste:', r.avisados); }).catch((e) => console.error('⚠️ [assinaturas] fim do teste:', e.message));
    require('./services/assinaturas').rotinaInadimplencia(require('./db').supabase).then((r) => { if (r.suspensas || r.avisadas) console.log('⚠️ [assinaturas] inadimplência:', JSON.stringify(r)); }).catch((e) => console.error('⚠️ [assinaturas] inadimplência:', e.message)); // Q16
    require('./services/fundadores').rotina(require('./db').supabase).then((r) => { if (r.aplicados || r.encerrados) console.log('🎁 [fundadores]:', JSON.stringify(r)); }).catch((e) => console.error('⚠️ [fundadores] rotina:', e.message)); // Q41
  }, { timezone: 'America/Sao_Paulo' });
  cron.schedule('0 7 1 * *', () => { // 18zj/18zk: 🧠 relatório mensal do analista da rotina de inspeção → gestores (parecer da IA se ligada)
    require('./services/analistaMensal').enviarMensal(require('./db').supabase).then((r) => console.log('[CRON] Analista mensal:', JSON.stringify(r))).catch(console.error);
  }, { timezone: 'America/Sao_Paulo' });
  cron.schedule('10 7 * * *', () => { // SC2.4: 🎯 fecha o mês das metas + avisa (dia 1 e 5) o dono das metas próprias sem valor
    require('./services/metas').rotinaDiaria(require('./db').supabase).then((r) => { if (r.fechadas || r.avisos) console.log('[CRON] Metas:', JSON.stringify(r)); }).catch(console.error);
  }, { timezone: 'America/Sao_Paulo' });
  cron.schedule('0 3 * * *', () => { // 18n.3: 🧹 notificações lidas há +30 dias / não lidas há +90 dias
    require('./services/notificacoes').limpar(require('./db').supabase).then((r) => { if (r.apagadas) console.log('🧹 [notificacoes] apagadas:', r.apagadas); }).catch((e) => console.error('⚠️ [notificacoes] limpeza:', e.message));
  }, { timezone: 'America/Sao_Paulo' });
  cron.schedule('0 7 * * *', () => {
    console.log('[CRON] Resumo diário de recomendações do Canal Spot...');
    enviarResumoDiario().catch(console.error);
    // etapa 12c.1: avisos de vencimento de documentos (30/15/5 dias e vencido)
    require('./services/avisosVencimento').enviarAvisosVencimento().catch(console.error);
    require('./services/avisosFerias').enviar(require('./db').supabase).catch(console.error);
    require('./services/betaPendentes').resumoDiario(require('./db').supabase).catch(console.error); // B2.2: ✉ perguntas novas da Beta → admin da plataforma // B1.14: 🏖 férias a 60/30 dias do limite → gestor e funcionário
    // etapa 14e: Monitor de CNPJs — ciclo quinzenal (01 e 15), um lote por dia até 100%
    require('./services/monitorCnpj').rodarCiclo(require('./db').supabase).then((r) => console.log('[CRON] Monitor de CNPJs:', JSON.stringify(r))).catch(console.error);
    // etapa 15b: BID com validade vencendo em 2 dias → e-mail ao responsável
    require('./services/bidsCliente').avisosDiarios(require('./db').supabase).then((r) => console.log('[CRON] Avisos de BID:', JSON.stringify(r))).catch(console.error);
    // etapa 18d: 📏 lembretes ao locatário — medição do ciclo e inspeção atrasada (toggles do contrato)
    require('./services/medicoes').avisosDiarios(require('./db').supabase).catch(console.error);
    // etapa 18zc: 📤 envio automático da medição (contratos com o toggle ligado) + aviso de véspera ao gestor
    require('./services/medicoes').envioAutomatico(require('./db').supabase).catch(console.error);
    // etapa 18g.2d: ⏰ tarefa fiscal com prazo vencido → e-mail ao gestor e ao fiscal
    require('./services/tarefasFiscais').avisosPrazoVencido(require('./db').supabase).then((r) => console.log('[CRON] Prazo fiscal vencido:', JSON.stringify(r))).catch(console.error);
    // Q4: ⏰ não conformidade — ação do plano vencida → responsável; fornecedor sem resposta há 7+ dias → comprador
    require('./services/ncFornecedor').avisosDiarios(require('./db').supabase).then((r) => { if (r.planos || r.semResposta) console.log('[CRON] NC:', JSON.stringify(r)); }).catch(console.error);
  }, { timezone: 'America/Sao_Paulo' });
}

// ── Start ────────────────────────────────────
// Inicializar banco de dados e depois iniciar servidor
initializeDB().then(() => {
  app.listen(PORT, () => {
    console.log(`✅ QuotaFlow backend rodando na porta ${PORT}`);
    console.log(`   Ambiente: ${process.env.NODE_ENV || "development"}`);
  });
}).catch(err => {
  console.error("❌ Falha ao inicializar banco de dados:", err.message);
  process.exit(1);
});