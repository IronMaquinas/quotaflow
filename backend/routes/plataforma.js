// backend/routes/plataforma.js
//
// Console da Plataforma (etapa 11b) — /api/plataforma/*
//
//   POST /login                         { email, senha }  (público)
//   GET  /me
//   GET  /visao-geral
//   GET  /pendentes                     transportadoras e fornecedores aguardando
//   GET  /transportadoras · /fornecedores   listas para consulta
//   POST /transportadoras/:id/aprovar · /recusar { motivo } · DELETE /transportadoras/:id
//   POST /fornecedores/:id/aprovar    · /recusar { motivo } · DELETE /fornecedores/:id
//   Q13 🧩 GET /itens-mestre/resumo · GET /itens-mestre?busca= · GET/POST /itens-mestre/revisoes(/:id {acao juntar|separar})
//        POST /itens-mestre/vincular-existentes { lote } · POST /fornecedores/:id/catalogo { produtos } (só global)
//   GET/POST /biblioteca/funcoes · PUT/DELETE /biblioteca/funcoes/:id   (etapa 12d.0 — modelos de função)
//   GET/POST /biblioteca/epi-tipos · PUT /biblioteca/epi-tipos/:id     (etapa 12d.1b — catálogo de EPI)
//   GET/POST /biblioteca/treinamentos · PUT/DELETE /biblioteca/treinamentos/:id  (etapa 12e.2a — conteúdo + prova)
//   POST/GET /biblioteca/treinamentos/material   (etapa 12e.2b — PDF de apoio no bucket privado)
//
// Login só para quem está em plataforma_admins (ativo) E na variável
// PLATAFORMA_ADMINS. Limite: 5 tentativas erradas por e-mail a cada 15 min.

const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const { DB } = require('../db');
const { plataformaMiddleware, gerarTokenPlataforma, emailAutorizado } = require('../middleware/plataformaMiddleware');
const C = require('../services/plataformaConsole');
const { supabase } = require('../db');
const F = require('../services/funcoes'); // etapa 12d.0
const E = require('../services/epi');     // etapa 12d.1b
const TR = require('../services/treinamentos'); // etapa 12e.2a
const INSP = require('../services/inspecoes'); // etapa 14a

const tentativas = new Map(); // email → { n, desde }
const JANELA_MS = 15 * 60 * 1000;
const MAX_TENTATIVAS = 5;

function bloqueado(email) {
  const t = tentativas.get(email);
  if (!t) return false;
  if (Date.now() - t.desde > JANELA_MS) { tentativas.delete(email); return false; }
  return t.n >= MAX_TENTATIVAS;
}
function falhou(email) {
  const t = tentativas.get(email);
  if (!t || Date.now() - t.desde > JANELA_MS) tentativas.set(email, { n: 1, desde: Date.now() });
  else t.n += 1;
}

router.post('/login', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const senha = String(req.body?.senha || '');
    if (!email || !senha) return res.status(400).json({ erro: 'Informe e-mail e senha.' });
    if (bloqueado(email)) return res.status(429).json({ erro: 'Muitas tentativas. Aguarde 15 minutos.' });

    const admin = await DB.selectOne('plataforma_admins', { email });
    const ok = admin && admin.ativo !== false && emailAutorizado(email) && bcrypt.compareSync(senha, admin.senha_hash);
    if (!ok) {
      falhou(email);
      return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
    }
    tentativas.delete(email);
    await DB.update('plataforma_admins', admin.id, { ultimo_login_em: new Date().toISOString() });
    await C.registrar(admin, 'login', null, null, { ip: req.ip || null });
    res.json({ ok: true, token: gerarTokenPlataforma(admin), admin: { id: admin.id, email: admin.email, nome: admin.nome } });
  } catch (err) {
    console.error('❌ POST /plataforma/login:', err.message);
    res.status(500).json({ erro: 'Erro ao entrar no console' });
  }
});

router.use(plataformaMiddleware);

const responder = (fn) => async (req, res) => {
  try {
    const r = await fn(req);
    if (r && r.erro) return res.status(r.status || 400).json({ erro: r.erro });
    res.json(r);
  } catch (err) {
    console.error(`❌ ${req.method} /plataforma${req.path}:`, err.message);
    res.status(500).json({ erro: err.message || 'Erro no console' });
  }
};

router.get('/me', (req, res) => res.json({ admin: req.plataformaAdmin }));
// L2: ⚖ Termos de Uso e Política de Privacidade — editar, publicar e histórico (texto vigente vai para #termos/#privacidade sem deploy)
const TL = require('../services/termos');
const quemConsole = (req) => String(req.plataformaAdmin?.email || req.plataformaAdmin?.nome || req.plataformaAdmin || 'console');
router.get('/legal', responder(() => TL.consoleListar(supabase)));
router.put('/legal/rascunho', responder((req) => TL.consoleSalvar(supabase, quemConsole(req), req.body || {})));
router.delete('/legal/rascunho', responder(() => TL.consoleDescartar(supabase)));
router.post('/legal/publicar', responder((req) => TL.consolePublicar(supabase, quemConsole(req))));
// Q41: 🎁 campanha de fundadores e teto de usuários por empresa
const FUN = require('../services/fundadores');
router.get('/fundadores', responder(() => FUN.consoleListar(supabase)));
router.post('/campanhas', responder((req) => FUN.consoleSalvarCampanha(supabase, null, req.body || {}, quemConsole(req))));
router.put('/campanhas/:id', responder((req) => FUN.consoleSalvarCampanha(supabase, req.params.id, req.body || {}, quemConsole(req))));
router.post('/fundadores/:tenantId/decidir', responder((req) => FUN.consoleDecidir(supabase, req.params.tenantId, { aprovar: req.body?.aprovar === true, motivo: req.body?.motivo }, quemConsole(req))));
router.put('/empresas/:tenantId/max-usuarios', responder((req) => FUN.consoleTeto(supabase, req.params.tenantId, req.body?.max_usuarios)));
// Q42: 🌐 página inicial — contato e campanha em destaque
const SITE = require('../services/site');
router.get('/site', responder(() => SITE.consoleLer(supabase)));
router.put('/site', responder((req) => SITE.consoleSalvar(supabase, req.body || {}, quemConsole(req))));
router.get('/visao-geral', responder(() => C.visaoGeral()));
router.get('/pendentes', responder(() => C.pendentes()));
router.get('/transportadoras', responder(() => C.listarTransportadoras()));
router.get('/fornecedores', responder(() => C.listarFornecedores()));

router.post('/transportadoras/:id/aprovar', responder((req) => C.aprovarTransportadora(req.params.id, req.plataformaAdmin)));
router.post('/transportadoras/:id/recusar', responder((req) => C.recusarTransportadora(req.params.id, req.body?.motivo, req.plataformaAdmin)));
// 14d.5: troca de CNPJ só pela plataforma, com motivo (o gatilho do banco grava em tenant_alteracoes) + histórico da empresa
const PERFIL = require('../services/perfilEmpresa');
router.post('/transportadoras/:id/cnpj', responder(async (req) => { const r = await PERFIL.alterarCnpjPlataforma(supabase, req.params.id, req.plataformaAdmin, req.body || {}); if (!r.erro) await C.registrar(req.plataformaAdmin, 'cnpj_alterar', 'tenant', req.params.id, { antes: r.antes, depois: r.depois, motivo: String(req.body?.motivo || '').slice(0, 500) }).catch(() => {}); return r; }));
// 18j: 🧩 módulos e planos-modelo
const MOD = require('../services/modulos');
router.get('/modulos', responder(() => MOD.catalogo()));
router.get('/planos', responder(() => MOD.listarPlanos(supabase)));
router.post('/planos', responder(async (req) => { const r = await MOD.salvarPlano(supabase, null, req.body || {}); if (!r.erro) await C.registrar(req.plataformaAdmin, 'plano_criado', 'plano', r.plano.id, { nome: r.plano.nome }); return r; }));
router.put('/planos/:id', responder(async (req) => { const r = await MOD.salvarPlano(supabase, req.params.id, req.body || {}); if (!r.erro) await C.registrar(req.plataformaAdmin, 'plano_editado', 'plano', req.params.id, { nome: r.plano.nome }); return r; }));
router.delete('/planos/:id', responder(async (req) => { const r = await MOD.excluirPlano(supabase, req.params.id); await C.registrar(req.plataformaAdmin, 'plano_excluido', 'plano', req.params.id); return r; }));
router.put('/transportadoras/:id/modulos', responder(async (req) => { const r = await MOD.definirDaEmpresa(supabase, req.params.id, req.body || {}); if (!r.erro) await C.registrar(req.plataformaAdmin, 'modulos_alterados', 'tenant', req.params.id, { plano: r.plano_nome, de: r.antes, para: r.ativos }); return r; }));
// 18v: 💳 assinatura por empresa
const ASS = require('../services/assinaturas');
router.get('/transportadoras/:id/assinatura', responder((req) => ASS.daEmpresa(supabase, req.params.id)));
router.put('/transportadoras/:id/assinatura', responder(async (req) => { const r = await ASS.salvar(supabase, req.params.id, req.body || {}, req.plataformaAdmin?.email || req.plataformaAdmin?.nome || null); if (!r.erro) await C.registrar(req.plataformaAdmin, 'assinatura_alterada', 'tenant', req.params.id, { situacao: r.situacao, plano: r.assinatura?.plano_nome, valor: r.assinatura?.valor }); return r; }));
router.get('/pedidos-plano', responder(() => ASS.pendentes(supabase))); // 18w
router.get('/financeiro', responder(() => ASS.financeiro(supabase))); // 18x: 💰 painel financeiro
router.post('/transportadoras/:id/pedidos/:pid/:acao', responder(async (req) => { const confirmar = req.params.acao === 'confirmar'; if (!confirmar && req.params.acao !== 'recusar') return { status: 400, erro: 'Ação inválida' };
  const r = await ASS.decidirPedido(supabase, req.params.id, req.params.pid, { confirmar, motivo: req.body?.motivo }, req.plataformaAdmin?.email || req.plataformaAdmin?.nome || null);
  if (!r.erro) await C.registrar(req.plataformaAdmin, confirmar ? 'pedido_plano_confirmado' : 'pedido_plano_recusado', 'tenant', req.params.id, { pedido: req.params.pid }); return r; }));
router.get('/transportadoras/:id/alteracoes', responder((req) => PERFIL.alteracoes(supabase, req.params.id)));
// 14e: 🛡 CNPJs — fornecedores da plataforma irregulares, tenants com processo, revisão (revisar / suspender / reativar)
const MCNPJ = require('../services/monitorCnpj');
router.get('/cnpjs', responder(() => MCNPJ.painelPlataforma(supabase)));
router.post('/cnpjs/:fornecedorId/revisar', responder(async (req) => { const r = await MCNPJ.revisarPlataforma(supabase, req.params.fornecedorId, req.plataformaAdmin, req.body || {}); if (!r.erro) await C.registrar(req.plataformaAdmin, `cnpj_${req.body?.acao}`, 'fornecedor', req.params.fornecedorId, { nota: String(req.body?.nota || '').slice(0, 500) }).catch(() => {}); return r; }));
router.post('/cnpjs/verificar/:documento', responder((req) => MCNPJ.verificar(supabase, req.params.documento, { forcar: true })));
router.post('/cnpjs/rodar', responder((req) => MCNPJ.rodarCiclo(supabase, { lote: Math.min(Number(req.body?.lote) || 50, 300) })));
router.delete('/transportadoras/:id', responder((req) => C.excluirTransportadora(req.params.id, req.plataformaAdmin)));

router.post('/fornecedores/:id/aprovar', responder((req) => C.aprovarFornecedor(req.params.id, req.plataformaAdmin)));
router.post('/fornecedores/:id/recusar', responder((req) => C.recusarFornecedor(req.params.id, req.body?.motivo, req.plataformaAdmin)));
router.delete('/fornecedores/:id', responder((req) => C.excluirFornecedor(req.params.id, req.plataformaAdmin)));

// ─── Biblioteca de funções (etapa 12d.0) ──────────────────────────────────
// Q13: 🧩 item padrão mestre — importar catálogo de fornecedor global, fila "possíveis iguais", ligar o que já existe
const IM = require('../services/itemMestre');
router.get('/itens-mestre/resumo', responder(() => IM.resumo()));
router.get('/itens-mestre', responder((req) => IM.buscarMestres(req.query.busca)));
router.get('/itens-mestre/revisoes', responder((req) => IM.listarRevisoes({ status: req.query.status || 'pendente' })));
router.post('/itens-mestre/revisoes/:id', responder(async (req) => { const r = await IM.resolverRevisao(req.params.id, req.body?.acao, req.plataformaAdmin); if (!r.erro) await C.registrar(req.plataformaAdmin, `item_mestre_${req.body?.acao}`, 'item_mestre_revisao', req.params.id).catch(() => {}); return r; }));
router.get('/itens-mestre/conferencia', responder(() => IM.conferenciaPlataforma())); // Q14: aprovar | corrigir | ignorar
router.post('/itens-mestre/conferencia/:id', responder(async (req) => { const r = await IM.resolverPlataforma(req.params.id, req.body || {}, req.plataformaAdmin); if (!r.erro) await C.registrar(req.plataformaAdmin, `catalogo_${req.body?.acao}`, 'fornecedor_produto', req.params.id).catch(() => {}); return r; }));
router.post('/itens-mestre/vincular-existentes', responder((req) => IM.vincularExistentes({ lote: req.body?.lote })));
router.post('/fornecedores/:id/catalogo', responder(async (req) => {
  const produtos = req.body?.produtos;
  if (!Array.isArray(produtos) || !produtos.length) return { status: 400, erro: 'Nenhum produto enviado.' };
  if (produtos.length > 20000) return { status: 400, erro: 'Lote grande demais (máximo 20000 linhas). Divida a planilha.' };
  const f = await DB.selectOne('fornecedores', { id: req.params.id });
  if (!f) return { status: 404, erro: 'Fornecedor não encontrado.' };
  if (f.tipo !== 'global') return { status: 409, erro: 'Só fornecedor global tem catálogo importado pela plataforma. O fornecedor local sobe a própria lista no portal.' };
  const r = await IM.gravarProdutos(DB, f.id, produtos, { etapa: 'plataforma' }); // Q14: sem fornecedor para conferir → vem para cá
  await C.registrar(req.plataformaAdmin, 'catalogo_importar', 'fornecedor', f.id, { linhas: produtos.length, criados: r.criados, atualizados: r.atualizados, erros: r.erros, item_mestre: r.item_mestre }).catch(() => {});
  return r;
}));

router.get('/biblioteca/funcoes', responder(() => F.bibliotecaConsole(supabase)));
router.post('/biblioteca/funcoes', responder(async (req) => { const r = await F.criarModelo(supabase, req.body); if (!r.erro) await C.registrar(req.plataformaAdmin, 'funcao_criar', 'funcao', r.modelo.id, { nome: r.modelo.nome }).catch(() => {}); return r; }));
router.put('/biblioteca/funcoes/:id', responder(async (req) => { const r = await F.editarModelo(supabase, req.params.id, req.body); if (!r.erro) await C.registrar(req.plataformaAdmin, 'funcao_editar', 'funcao', req.params.id, { versao_subiu: r.versao_subiu }).catch(() => {}); return r; }));
router.delete('/biblioteca/funcoes/:id', responder(async (req) => { const r = await F.desativarModelo(supabase, req.params.id); if (!r.erro) await C.registrar(req.plataformaAdmin, 'funcao_desativar', 'funcao', req.params.id, null).catch(() => {}); return r; }));

// ─── Catálogo de tipos de EPI (etapa 12d.1b) ──────────────────────────────
router.get('/biblioteca/epi-tipos', responder(async () => {
  const todos = await (async () => { const { data, error } = await supabase.from('epi_tipos').select('*').is('tenant_id', null); if (error) throw new Error(error.message); return data || []; })();
  return { tipos: todos.sort((a, b) => (a.ordem - b.ordem) || String(a.nome).localeCompare(String(b.nome))), grades: E.GRADES };
}));
router.post('/biblioteca/epi-tipos', responder(async (req) => { const r = await E.criarTipoCatalogo(supabase, req.body); if (!r.erro) await C.registrar(req.plataformaAdmin, 'epi_tipo_criar', 'epi_tipo', r.tipo.id, { nome: r.tipo.nome }).catch(() => {}); return r; }));
router.put('/biblioteca/epi-tipos/:id', responder(async (req) => { const r = await E.editarTipoCatalogo(supabase, req.params.id, req.body); if (!r.erro) await C.registrar(req.plataformaAdmin, 'epi_tipo_editar', 'epi_tipo', req.params.id, null).catch(() => {}); return r; }));

// ─── Biblioteca de treinamentos (etapa 12e.2a) ────────────────────────────
router.get('/biblioteca/treinamentos', responder(() => TR.bibliotecaConsole(supabase)));
router.post('/biblioteca/treinamentos/material', responder((req) => TR.subirMaterial(supabase, 'biblioteca', { base64: req.body?.base64, nome: req.body?.nome }))); // 12e.2b — PDF de apoio
router.get('/biblioteca/treinamentos/material', responder((req) => TR.linkMaterialGestor(supabase, req.query.path, ['biblioteca/'])));
router.post('/biblioteca/treinamentos', responder(async (req) => { const r = await TR.criarModelo(supabase, req.body); if (!r.erro) await C.registrar(req.plataformaAdmin, 'treinamento_criar', 'treinamento', r.modelo.id, { nome: r.modelo.nome }).catch(() => {}); return r; }));
router.put('/biblioteca/treinamentos/:id', responder(async (req) => { const r = await TR.editarModelo(supabase, req.params.id, req.body); if (!r.erro) await C.registrar(req.plataformaAdmin, 'treinamento_editar', 'treinamento', req.params.id, { versao_subiu: r.versao_subiu }).catch(() => {}); return r; }));
router.delete('/biblioteca/treinamentos/:id', responder(async (req) => { const r = await TR.desativarModelo(supabase, req.params.id); if (!r.erro) await C.registrar(req.plataformaAdmin, 'treinamento_desativar', 'treinamento', req.params.id, null).catch(() => {}); return r; }));

// ─── Biblioteca de modelos de inspeção (etapa 14a) ────────────────────────
router.get('/biblioteca/inspecoes', responder(() => INSP.bibliotecaConsole(supabase)));
// 14d — biblioteca de modelos de contrato
const CMOD = require('../services/contratoModelos');
router.get('/biblioteca/contratos', responder(() => CMOD.bibliotecaConsole(supabase)));
router.post('/biblioteca/contratos', responder((req) => CMOD.criarBib(supabase, req.body || {})));
router.put('/biblioteca/contratos/:id', responder((req) => CMOD.editarBib(supabase, req.params.id, req.body || {})));
router.post('/biblioteca/inspecoes/imagem', responder((req) => INSP.subirImagemModelo(supabase, 'biblioteca', req.body || {})));
router.post('/biblioteca/inspecoes', responder(async (req) => { const r = await INSP.criarModeloBib(supabase, req.body); if (!r.erro) await C.registrar(req.plataformaAdmin, 'inspecao_modelo_criar', 'inspecao_modelo', r.modelo.id, { nome: r.modelo.nome }).catch(() => {}); return r; }));
router.put('/biblioteca/inspecoes/:id', responder(async (req) => { const r = await INSP.editarModeloBib(supabase, req.params.id, req.body); if (!r.erro) await C.registrar(req.plataformaAdmin, 'inspecao_modelo_editar', 'inspecao_modelo', req.params.id, { versao_subiu: r.versao_subiu }).catch(() => {}); return r; }));
router.get('/biblioteca/inspecoes/:id/imagens', responder(async (req) => { const { data } = await supabase.from('inspecao_modelos').select('*').is('tenant_id', null).eq('id', req.params.id); return { imagens: data?.[0] ? await INSP.linksImagens(supabase, data[0]) : {} }; }));

// B2.0: 👋 perguntas que a Beta ainda não sabe (todas as empresas)
// B5.0: 💲 custo da IA por empresa + interruptores da voz e teto
const CIA = require('../services/custoIa');
router.get('/ia-custos', plataformaMiddleware, async (req, res) => { try { res.json(await CIA.painel(supabase, String(req.query.mes || ''))); } catch (err) { res.status(500).json({ erro: err.message }); } });
router.put('/transportadoras/:id/ia-config', plataformaMiddleware, async (req, res) => { try { const r = await CIA.salvarConfig(supabase, req.params.id, req.body || {}); await C.registrar(req.plataformaAdmin, 'ia_config', 'tenant', req.params.id, r.config).catch(() => {}); res.json(r); } catch (err) { if (/ia_config/.test(String(err.message))) return res.status(409).json({ erro: 'Falta rodar a migration 111.' }); res.status(500).json({ erro: err.message }); } });
const BP = require('../services/betaPendentes');
router.get('/beta-pendentes', plataformaMiddleware, async (req, res) => { try { res.json(await BP.listar(supabase, { status: req.query.status || 'pendente' })); } catch (err) { if (/beta_pendentes/.test(String(err.message))) return res.json({ itens: [], totais: {}, aviso: 'Falta rodar a migration 110.' }); res.status(500).json({ erro: err.message }); } });
router.put('/beta-pendentes/:id', plataformaMiddleware, async (req, res) => { try { const r = await BP.resolver(supabase, req.params.id, req.body || {}); if (r.erro) return res.status(r.status || 400).json(r); res.json(r); } catch (err) { res.status(500).json({ erro: err.message }); } });

module.exports = router;
