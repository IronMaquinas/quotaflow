// routes/buscaFornecedores.js
//
// Busca ao vivo, cross-fornecedor, dos melhores preços pra um item do
// catálogo do comprador. Roda no momento em que o comprador está montando
// a RC — não depende de nenhum matching prévio feito no upload do CSV
// (que só faz upsert simples). Usa a função SQL buscar_fornecedores_para_item
// (PN normalizado primeiro, autoritativo; fallback por similaridade de
// texto só quando não há match de PN), chamada via supabase.rpc() — nunca
// via DB.raw(), pelo histórico conhecido de fragilidade daquele fallback.

const express = require('express');
const router = express.Router();
const { DB, supabase } = require('../db');
const { mapaFornecedoresDoTenant } = require('../services/fornecedoresVisiveis');
const IM = require('../services/itemMestre'); // Q13

// GET /api/busca-fornecedores/:catalogoItemId?limit=3
router.get('/:catalogoItemId', async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const catalogoItemId = parseInt(req.params.catalogoItemId, 10);
    const limite = Math.min(parseInt(req.query.limit, 10) || 3, 20);

    if (!catalogoItemId || isNaN(catalogoItemId)) {
      return res.status(400).json({ erro: 'ID de item de catálogo inválido' });
    }

    // Busca o item do catálogo DO PRÓPRIO tenant — isolamento crítico, um
    // comprador nunca pode disparar busca usando o id de item de outro
    // tenant como ponto de partida.
    const item = await DB.selectOne('catalogo_itens', { id: catalogoItemId }, tenantId);
    if (!item) {
      return res.status(404).json({ erro: 'Item de catálogo não encontrado' });
    }

    // fornecedor_produtos é um catálogo global: a função SQL devolve produtos de
    // QUALQUER fornecedor com catálogo — inclusive fornecedor local de outro tenant.
    // Regra (2026-10): o tenant só pode ver os locais dele + os globais ativos para ele.
    // Pede uma folga à função e filtra aqui, depois corta no limite pedido.
    const [rpc, visiveis] = await Promise.all([
      supabase.rpc('buscar_fornecedores_para_item', {
        p_pn: item.codigo || '',
        p_nome: item.nome || '',
        p_descricao: item.descricao || '',
        p_categoria: null, // Q14: a categoria da empresa não bate com a do fornecedor — filtrar por ela zerava a busca por nome
        p_limite: Math.min(limite * 5, 100)
      }),
      mapaFornecedoresDoTenant(DB, tenantId, { somenteAtivos: true }),
    ]);

    const { error } = rpc;
    if (error) throw new Error(error.message);
    // Q13: 🧩 primeiro o item padrão mestre (mesmo item em todos os fornecedores); a função SQL fica de reserva.
    let doMestre = { item_mestre_id: null, ofertas: [] };
    try { doMestre = await IM.ofertas({ catItem: item, visiveis }); } catch (e) { console.error('⚠️ [busca] item mestre:', e.message); }
    const jaTem = new Set(doMestre.ofertas.map((o) => String(o.fornecedor_produto_id)));
    const data = [
      ...doMestre.ofertas.map((o) => ({ ...o, nome_raw: o.nome_ofertado, confianca: 1 })),
      ...(rpc.data || []).filter(r => visiveis[String(r.fornecedor_id)] && !jaTem.has(String(r.fornecedor_produto_id))),
    ].slice(0, limite);

    res.json({
      catalogo_item_id: item.id,
      nome: item.nome,
      codigo: item.codigo,
      item_mestre_id: doMestre.item_mestre_id,
      resultados: data.map(r => ({
        fornecedor_produto_id: r.fornecedor_produto_id,
        fornecedor_id: r.fornecedor_id,
        fornecedor_nome: r.fornecedor_nome,
        nome_ofertado: r.nome_raw,
        preco_unitario: parseFloat(r.preco_unitario),
        unidade: r.unidade,
        tipo_match: r.tipo_match, // 'mestre' = mesmo item padrão (Q13), 'pn' = confirmado pelo código, 'descricao' = sugestão a confirmar
        confianca: parseFloat(r.confianca)
      }))
    });
  } catch (err) {
    console.error('❌ Erro na busca de fornecedores:', err.message);
    res.status(500).json({ erro: err.message });
  }
});

module.exports = router;