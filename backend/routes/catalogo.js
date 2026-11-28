// backend/routes/catalogo.js
const express = require('express');
const router = express.Router();
const CatalogoService = require('../services/CatalogoService');
const tenantMiddleware = require('../middleware/tenantMiddleware');
const { DB } = require('../db');

// GET /api/catalogo/admin/:id - Detalhes do item com fornecedores
router.get('/admin/:id', tenantMiddleware, async (req, res) => {

  try {
    const service = new CatalogoService(DB);
    const item = await service.buscarItemCompleto(req.tenantId, req.params.id);
    res.json({ ok: true, item });
  } catch (err) {
    console.error('Erro ao buscar detalhes:', err.message);
    res.status(500).json({ erro: err.message });
  }
});

// Q7: ⏱ GET /api/catalogo/admin/:id/compras — lead time informado, última compra e aprendizado por fornecedor
router.get('/admin/:id/compras', tenantMiddleware, async (req, res) => {
  try {
    const item = await DB.selectOne('catalogo_itens', { id: req.params.id }, req.tenantId);
    if (!item) return res.status(404).json({ erro: 'Item não encontrado' });
    const CH = require('../services/comprasHistorico');
    const ref = (await CH.referencias(DB, req.tenantId, [item.id]))[String(item.id)] || null;
    const forn = {};
    for (const fid of Object.keys(ref?.por_fornecedor || {})) { const f = await DB.selectOne('fornecedores', { id: fid }).catch(() => null); forn[fid] = f?.nome_fantasia || f?.nome || `Fornecedor #${fid}`; }
    res.json({ ok: true, item_id: item.id, lead_time_dias: item.lead_time_dias ?? null, referencia: ref, fornecedores: forn, lead_time_planejamento: CH.leadTimeDe(ref), folga_dias: await CH.folgaDe(DB, req.tenantId),
      pode_editar: require('../middleware/exigirPerfil').perfisDe(req).some((p) => ['admin', 'gestor', 'comprador'].includes(p)) });
  } catch (err) { console.error('❌ [catálogo] compras:', err.message); res.status(500).json({ erro: 'Erro ao carregar o histórico de compras' }); }
});
// Q7: PUT /api/catalogo/admin/:id/lead-time { lead_time_dias } — admin, gestor ou comprador
router.put('/admin/:id/lead-time', tenantMiddleware, require('../middleware/exigirPerfil').exigirPerfil(['admin', 'gestor', 'comprador'], 'alterar o lead time'), async (req, res) => {
  try {
    const item = await DB.selectOne('catalogo_itens', { id: req.params.id }, req.tenantId);
    if (!item) return res.status(404).json({ erro: 'Item não encontrado' });
    const b = req.body?.lead_time_dias; const v = b === null || b === '' || b === undefined ? null : parseInt(b, 10);
    if (v !== null && !(v >= 0 && v <= 730)) return res.status(400).json({ erro: 'Lead time entre 0 e 730 dias' });
    try { await DB.update('catalogo_itens', item.id, { lead_time_dias: v }, req.tenantId); }
    catch (e) { if (/lead_time_dias/.test(e.message)) return res.status(409).json({ erro: 'Rode a migration 133 antes (lead time)' }); throw e; }
    res.json({ ok: true, lead_time_dias: v, mensagem: v == null ? 'Lead time removido' : `Lead time: ${v} dia(s)` });
  } catch (err) { console.error('❌ [catálogo] lead time:', err.message); res.status(500).json({ erro: 'Erro ao salvar o lead time' }); }
});

// ────────────────────────────────────────────────────────────────
// GET /api/catalogo/admin - Listar itens
// ────────────────────────────────────────────────────────────────
router.get('/admin', tenantMiddleware, async (req, res) => {
  try {
    const service = new CatalogoService(DB);
    const itens = await service.buscarItens(req.tenantId, {});
    
    // Q7: era DB.raw com JOIN — o fallback só filtra por tenant e cada item mostrava fornecedores de OUTROS itens.
    // Agora: vínculos do tenant (fornecedor_itens) + nome do fornecedor, nos dois formatos de campo que as telas usam.
    const vinculos = ((await DB.select('fornecedor_itens', { tenant_id: req.tenantId }, req.tenantId).catch(() => [])) || []).filter((v) => v.ativo !== false);
    const fornIds = [...new Set(vinculos.map((v) => String(v.fornecedor_id)))];
    const fornPorId = {};
    for (const fid of fornIds) { const f = await DB.selectOne('fornecedores', { id: fid }).catch(() => null); if (f) fornPorId[fid] = f; }
    const itensComFornecedores = itens.map((item) => ({
      ...item,
      fornecedores: vinculos.filter((v) => String(v.item_catalogo_id) === String(item.id)).map((v) => {
        const f = fornPorId[String(v.fornecedor_id)] || {};
        return { id: v.fornecedor_id, nome: f.nome_fantasia || f.nome || null, fornecedorNome: f.nome_fantasia || f.nome || null, preco_unitario: v.preco_unitario, precoUnitario: v.preco_unitario,
          estoque_status: v.estoque_status, estoqueStatus: v.estoque_status, tempo_entrega_dias: v.tempo_entrega_dias, tempoEntrega: v.tempo_entrega_dias };
      }),
    }));
    
    res.json({ ok: true, itens: itensComFornecedores });
  } catch (err) {
    console.error('❌ Erro:', err.message);
    res.status(500).json({ erro: err.message });
  }
});

// ────────────────────────────────────────────────────────────────
// POST /api/catalogo/admin - Criar item
// ────────────────────────────────────────────────────────────────
router.post('/admin', tenantMiddleware, async (req, res) => {
  try {
    const item = await CatalogoService.criar(req.tenantId, req.body);
    res.status(201).json({ ok: true, item });
  } catch (err) {
    console.error('❌ Erro criar item:', err.message);
    res.status(500).json({ erro: err.message });
  }
});

// ────────────────────────────────────────────────────────────────
// GET /api/catalogo/categorias - Facet
// ────────────────────────────────────────────────────────────────
router.get('/categorias', tenantMiddleware, async (req, res) => {
  try {
    const service = new CatalogoService(DB);  // ✅ Instanciar
    const categorias = await service.obterCategorias(req.tenantId);
    res.json({ ok: true, categorias });
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

router.get('/marcas', tenantMiddleware, async (req, res) => {
  try {
    const service = new CatalogoService(DB);  // ✅ Instanciar
    const marcas = await service.obterMarcas(req.tenantId);
    res.json({ ok: true, marcas });
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

// ────────────────────────────────────────────────────────────────
// POST /api/catalogo/importar-fornecedor - Importar CSV ⭐
// ────────────────────────────────────────────────────────────────
router.post('/importar-fornecedor', tenantMiddleware, async (req, res) => {
  try {
    const { fornecedor_id } = req.body;
    const arquivo = req.files?.arquivo;

    if (!fornecedor_id || !arquivo) {
      return res.status(400).json({ erro: 'fornecedor_id e arquivo são obrigatórios' });
    }

    const csvText = arquivo.data.toString('utf8');
    
    const service = new CatalogoService(DB);  // ✅ Instanciar
    const resultado = await service.importarFornecedor(req.tenantId, fornecedor_id, csvText);

    res.json({ ok: true, dados: resultado });
  } catch (err) {
    console.error('Erro ao importar:', err.message);
    res.status(400).json({ erro: err.message });
  }
});

// ────────────────────────────────────────────────────────────────
// POST /api/catalogo/vincular-fornecedor - Vincular fornecedor a item
// ────────────────────────────────────────────────────────────────
router.post('/vincular-fornecedor', tenantMiddleware, async (req, res) => {
  try {
    const { itemId, fornecedorId, precoUnitario, estoqueStatus, tempoEntrega } = req.body;

    if (!itemId || !fornecedorId || !precoUnitario) {
      return res.status(400).json({ erro: 'itemId, fornecedorId e precoUnitario são obrigatórios' });
    }

    // Verificar se já existe vinculação
    const jaExiste = await DB.selectOne('fornecedor_itens', {
      item_catalogo_id: itemId,
      fornecedor_id: fornecedorId
    }, req.tenantId);

    if (jaExiste) {
      // Atualizar se já existe
      await DB.update('fornecedor_itens', jaExiste.id, {
        preco_unitario: parseFloat(precoUnitario),
        estoque_status: estoqueStatus,
        tempo_entrega_dias: parseInt(tempoEntrega),
        ativo: 1
      }, req.tenantId);
    } else {
      // Inserir novo
      await DB.insert('fornecedor_itens', {
        tenant_id: req.tenantId,
        item_catalogo_id: parseInt(itemId),
        fornecedor_id: parseInt(fornecedorId),
        preco_unitario: parseFloat(precoUnitario),
        estoque_status: estoqueStatus,
        tempo_entrega_dias: parseInt(tempoEntrega),
        ativo: 1
      }, req.tenantId);
    }

    res.json({ ok: true, mensagem: 'Fornecedor vinculado com sucesso' });
  } catch (err) {
    console.error('❌ Erro ao vincular fornecedor:', err.message);
    res.status(500).json({ erro: err.message });
  }
});

module.exports = router;