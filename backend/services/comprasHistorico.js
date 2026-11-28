// services/comprasHistorico.js — Q7: ⏱ o sistema aprende com as compras (por item × fornecedor)
//   aprenderRecebimento → na 1ª entrega de um item da OC: último valor pago e lead time (aprovação da OC → 1ª entrega)
//   referencias         → para o comprador (RC/cotação) e o catálogo: lead time informado, última compra, preço de referência
//   leadTimeDe          → lead time para planejar (aprendido mais recente → catálogo → informado pelo fornecedor)
//   folgaDe             → folga para cotar (tenants.folga_compra_dias; padrão 7)
// Tudo tolerante: sem a migration 133 não quebra nada (só não aprende / não mostra).
const FOLGA_PADRAO = 7;
const n = (v) => (v == null || v === '' ? null : Number(v));
const sem133 = (e) => /compras_item_fornecedor|lead_time_dias|folga_compra_dias|aprovada_em|does not exist|schema cache/i.test(String(e?.message || e));
const dias = (a, b) => Math.max(0, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 864e5));

async function linhasDe(DB, tenantId, filtro = {}) {
  try { return (await DB.select('compras_item_fornecedor', { tenant_id: tenantId, ...filtro }, tenantId)) || []; }
  catch (e) { if (sem133(e)) return []; throw e; }
}

/** 1ª entrega de um item de OC: grava/atualiza o aprendizado. `antes` = quantidade_recebida antes desta entrada. */
async function aprenderRecebimento(DB, tenantId, item, { antes = 0, quando = new Date() } = {}) {
  try {
    if ((parseFloat(antes) || 0) > 0 || !item?.item_catalogo_id || !item.ordem_venda_id) return null;
    const ov = await DB.selectOne('ordens_venda', { id: item.ordem_venda_id }, tenantId);
    if (!ov?.fornecedor_id) return null;
    const desde = ov.aprovada_em || ov.atualizado_em || ov.criado_em; // OC antiga sem aprovada_em: aproximação
    const lead = desde ? dias(desde, quando) : null;
    const forn = await DB.selectOne('fornecedores', { id: ov.fornecedor_id }).catch(() => null);
    const valor = n(item.valor_unitario);
    const dados = { fornecedor_nome: forn?.nome_fantasia || forn?.nome || null, ultimo_valor: valor, ultimo_lead_time_dias: lead,
      ultima_aprovacao_em: desde || null, ultimo_recebimento_em: new Date(quando).toISOString(), ordem_venda_id: String(ov.id), numero_oc: ov.numero || null, atualizado_em: new Date().toISOString() };
    const ja = (await linhasDe(DB, tenantId, { item_catalogo_id: String(item.item_catalogo_id), fornecedor_id: String(ov.fornecedor_id) }))[0];
    if (ja) {
      const novaOC = String(ja.ordem_venda_id) !== String(ov.id);
      await DB.update('compras_item_fornecedor', ja.id, { ...dados, compras: (parseInt(ja.compras, 10) || 1) + (novaOC ? 1 : 0) }, tenantId);
    } else {
      await DB.insert('compras_item_fornecedor', { tenant_id: tenantId, item_catalogo_id: String(item.item_catalogo_id), fornecedor_id: String(ov.fornecedor_id), compras: 1, ...dados }, tenantId);
    }
    return { lead_time_dias: lead, valor };
  } catch (e) { if (!sem133(e)) console.error('⚠️ [compras] aprender:', e.message); return null; }
}

/** { [item_catalogo_id]: { lead_time_informado, ultima, por_fornecedor: { [fid]: {...} }, preco_referencia } } */
async function referencias(DB, tenantId, itemIds) {
  const ids = [...new Set((itemIds || []).filter((x) => x != null).map(String))];
  const out = {};
  if (!ids.length) return out;
  const hist = (await linhasDe(DB, tenantId)).filter((h) => ids.includes(String(h.item_catalogo_id)));
  const vinc = ((await DB.select('fornecedor_itens', { tenant_id: tenantId }, tenantId).catch(() => [])) || []).filter((v) => ids.includes(String(v.item_catalogo_id)) && v.ativo !== false);
  for (const id of ids) {
    const cat = await DB.selectOne('catalogo_itens', { id }, tenantId).catch(() => null);
    const hs = hist.filter((h) => String(h.item_catalogo_id) === id).sort((a, b) => String(b.ultimo_recebimento_em || '').localeCompare(String(a.ultimo_recebimento_em || '')));
    const vs = vinc.filter((v) => String(v.item_catalogo_id) === id);
    const ultima = hs[0] ? { fornecedor_id: hs[0].fornecedor_id, fornecedor_nome: hs[0].fornecedor_nome, valor: n(hs[0].ultimo_valor), lead_time_dias: n(hs[0].ultimo_lead_time_dias), em: hs[0].ultimo_recebimento_em, numero_oc: hs[0].numero_oc } : null;
    const porF = {};
    for (const h of hs) porF[String(h.fornecedor_id)] = { valor: n(h.ultimo_valor), lead_time_dias: n(h.ultimo_lead_time_dias), em: h.ultimo_recebimento_em, compras: h.compras || 1, numero_oc: h.numero_oc };
    for (const v of vs) {
      const k = String(v.fornecedor_id); porF[k] = { ...(porF[k] || {}), preco_catalogo: n(v.preco_unitario), preco_catalogo_em: v.atualizado_em || v.criado_em || null, lead_time_informado: n(v.tempo_entrega_dias) };
    }
    // preço de referência: o MAIS RECENTE entre a última compra e o preço de catálogo do fornecedor; sem data no catálogo, vale a compra
    const cats = vs.filter((v) => n(v.preco_unitario) != null).map((v) => ({ valor: n(v.preco_unitario), em: v.atualizado_em || v.criado_em || null, origem: 'catalogo', fornecedor_id: v.fornecedor_id }))
      .sort((a, b) => String(b.em || '').localeCompare(String(a.em || '')));
    let ref = null;
    if (ultima?.valor != null) ref = { valor: ultima.valor, em: ultima.em, origem: 'ultima_compra', fornecedor_nome: ultima.fornecedor_nome };
    if (cats[0] && (!ref || (cats[0].em && String(cats[0].em) > String(ref.em || '')))) ref = cats[0];
    out[id] = { lead_time_informado: n(cat?.lead_time_dias), ultima, por_fornecedor: porF, preco_referencia: ref };
  }
  return out;
}

/** lead time para planejar um item: aprendido (compra mais recente) → catálogo → maior informado pelos fornecedores */
function leadTimeDe(ref) {
  if (!ref) return { dias: null, origem: null };
  if (ref.ultima?.lead_time_dias != null) return { dias: ref.ultima.lead_time_dias, origem: 'aprendido' };
  if (ref.lead_time_informado != null) return { dias: ref.lead_time_informado, origem: 'catalogo' };
  const forn = Object.values(ref.por_fornecedor || {}).map((f) => f.lead_time_informado).filter((x) => x != null);
  if (forn.length) return { dias: Math.max(...forn), origem: 'fornecedor' };
  return { dias: null, origem: null };
}

async function folgaDe(DB, tenantId) {
  try { const t = await DB.selectOne('tenants', { id: tenantId }); const f = parseInt(t?.folga_compra_dias, 10); return Number.isFinite(f) && f >= 0 ? f : FOLGA_PADRAO; }
  catch { return FOLGA_PADRAO; }
}

module.exports = { aprenderRecebimento, referencias, leadTimeDe, folgaDe, FOLGA_PADRAO };
