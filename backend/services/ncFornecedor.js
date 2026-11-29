// services/ncFornecedor.js — Q4
// Tudo o que liga a NC ao fornecedor fora da tela da NC:
//   • NCs em aberto de um fornecedor (para avisar na cotação e travar a OC sem ciência)
//   • efeito no estoque quando a NC fecha pela resolução do fornecedor ou pela contestação aceita
//   • avisos 🔔 do fluxo (comprador / responsável / executante) — nunca ao admin, nunca a quem agiu
const ENCERRADAS = ['resolvida', 'cancelada'];

/** { [fornecedor_id]: [{ id, numero_nc, status, criado_em }] } — só NCs em aberto do tenant */
async function ncsAbertas(DB, tenantId, fornecedorIds) {
  const ids = [...new Set((fornecedorIds || []).filter((x) => x != null).map(String))];
  const mapa = {};
  if (!ids.length) return mapa;
  const todas = await DB.select('nao_conformidades', { tenant_id: tenantId }, tenantId).catch(() => []);
  for (const nc of todas || []) {
    if (nc.fornecedor_id == null || ENCERRADAS.includes(nc.status)) continue;
    const k = String(nc.fornecedor_id);
    if (!ids.includes(k)) continue;
    (mapa[k] = mapa[k] || []).push({ id: nc.id, numero_nc: nc.numero_nc, status: nc.status, criado_em: nc.criado_em || null });
  }
  return mapa;
}

/**
 * Emitir OC para fornecedor com NC em aberto: exige ciência com justificativa (mín. 15 caracteres) por fornecedor.
 * A justificativa fica registrada no histórico de CADA NC aberta dele (quem, quando, qual cotação).
 * Devolve null (pode seguir) ou o corpo do 409 { codigo: 'nc_aberta', fornecedores: [...] }.
 */
async function exigirCienciaNC(DB, tenantId, quem, { referencia, fornecedores, liberacoes = {} }) {
  const abertas = await ncsAbertas(DB, tenantId, fornecedores.map((f) => f.fornecedor_id));
  const faltam = [];
  const registrar = [];
  for (const f of fornecedores) {
    const lista = abertas[String(f.fornecedor_id)];
    if (!lista?.length) continue;
    const just = String(liberacoes?.[f.fornecedor_id] ?? liberacoes?.[String(f.fornecedor_id)] ?? '').trim();
    if (just.length < 15) faltam.push({ fornecedor_id: f.fornecedor_id, nome: f.nome || `Fornecedor #${f.fornecedor_id}`, ncs: lista.map((n) => n.numero_nc || `#${n.id}`) });
    else registrar.push({ lista, just, nome: f.nome });
  }
  if (faltam.length) {
    return { status: 409, codigo: 'nc_aberta', contexto: 'oc',
      erro: `Fornecedor com não conformidade em aberto: ${faltam.map((f) => `${f.nome} (${f.ncs.join(', ')})`).join('; ')}. Para emitir a OC, registre a justificativa (mín. 15 caracteres).`,
      fornecedores: faltam };
  }
  for (const r of registrar) {
    for (const nc of r.lista) {
      await DB.insert('nao_conformidade_eventos', { tenant_id: tenantId, nc_id: nc.id, tipo: 'oc_com_nc_aberta',
        descricao: `Ciência registrada para emitir OC com esta NC em aberto (${referencia}) — justificativa: ${r.just.slice(0, 500)}`,
        dados: { referencia, justificativa: r.just.slice(0, 1000) }, criado_por: quem?.id || null, criado_por_nome: quem?.nome || null,
        visivel_fornecedor: false, autor_tipo: 'comprador' }, tenantId).catch((e) => console.error('⚠️ [NC] ciência OC:', e.message));
    }
  }
  return null;
}

// Resolução do fornecedor → o que acontece com o material retido
//   o material fica conosco (crédito, ressarcimento, aceite com ressalva) → entra no estoque
//   o material volta ao fornecedor (substituição, devolução, reparo dele) → item da OC volta a aguardar / sai do estoque
const DISPOSICAO_DA_RESOLUCAO = {
  aceite_com_ressalva: 'uso_como_esta', credito: 'uso_como_esta', ressarcimento: 'uso_como_esta',
  substituicao: 'devolucao', devolucao_estorno: 'devolucao', reparo: 'devolucao',
};
function disposicaoDaResolucao(tipoResolucao) { return DISPOSICAO_DA_RESOLUCAO[tipoResolucao] || null; }

/** NC retendo material (do recebimento ou já no estoque) ainda sem movimento feito */
function reteMaterial(nc) { return !nc.estoque_movimentado_em && (!!nc.ordem_venda_id || (!!nc.material_no_estoque && !!nc.item_consumo_id)); }

/** 🔔 do fluxo da NC: ids explícitos, senão perfis; sem admin e sem quem agiu */
async function avisarNC(tenantId, nc, { ids = [], perfis = [], titulo, texto = null, chave }, quem) {
  try {
    const { supabase } = require('../db'); const N = require('./notificacoes');
    const aviso = { tipo: 'nc_fluxo', chave: chave || `nc:${nc.id}`, titulo, texto, link: { tela: 'nao_conformidades', id: nc.id } };
    const alvo = ids.filter((x) => x != null && String(x) !== '');
    if (alvo.length) return await N.avisarUsuarios(supabase, tenantId, alvo, aviso, { exceto: quem?.id ?? null });
    if (perfis.length) return await N.avisarPerfis(supabase, tenantId, perfis, aviso, { exceto: quem?.id ?? null });
  } catch (e) { console.error('⚠️ [NC] 🔔:', e?.message || e); }
  return 0;
}
/** Quem cuida da NC do lado da empresa: comprador que registrou/inspecionou, senão o responsável, senão compradores/gestores */
async function avisarComprador(tenantId, nc, aviso, quem) {
  const ids = [nc.inspetor_id, nc.responsavel_id].filter((x) => x != null);
  if (ids.length) return avisarNC(tenantId, nc, { ...aviso, ids }, quem);
  const { supabase } = require('../db'); const N = require('./notificacoes');
  const compradores = await N.usuariosComPerfis(supabase, tenantId, ['comprador']).catch(() => []);
  return avisarNC(tenantId, nc, { ...aviso, perfis: compradores.length ? ['comprador'] : ['gestor'] }, quem);
}

// ⏰ rotina diária (7h): ação do plano vencida → responsável; NC com o fornecedor há 7+ dias sem resposta → comprador.
// Cada aviso sai uma vez (chave fixa por item) — o sino não repete todo dia.
async function avisosDiarios(supabase, { agora = new Date(), diasSemResposta = 7 } = {}) {
  const q = async (p) => { const { data, error } = await p; if (error) throw new Error(error.message); return data || []; };
  const N = require('./notificacoes');
  const hoje = agora.toISOString().slice(0, 10);
  const jaAvisou = async (chave) => (await q(supabase.from('notificacoes').select('*').eq('chave', chave)).catch(() => [])).length > 0; // lido ou não: uma vez só
  let planos = 0, semResposta = 0;
  const pend = await q(supabase.from('nao_conformidade_plano_acao').select('*')).catch(() => []);
  const ncsPorId = new Map();
  const ncDe = async (id) => { if (!ncsPorId.has(String(id))) { const r = await q(supabase.from('nao_conformidades').select('*').eq('id', id)).catch(() => []); ncsPorId.set(String(id), r[0] || null); } return ncsPorId.get(String(id)); };
  const pode = require('./rotinaTenants').criarFiltro(supabase); // Q17
  for (const pa of pend) {
    if (!pa.prazo || String(pa.prazo).slice(0, 10) >= hoje || ['concluida', 'cancelada'].includes(pa.status) || !pa.responsavel_id) continue;
    const nc = await ncDe(pa.nc_id); if (!nc || ENCERRADAS.includes(nc.status) || !(await pode(nc.tenant_id, 'nao_conformidades')) || await jaAvisou(`ncplano:${pa.id}:vencido`)) continue;
    planos += await N.avisarUsuarios(supabase, nc.tenant_id, [pa.responsavel_id], { tipo: 'nc_prazo', chave: `ncplano:${pa.id}:vencido`, titulo: `⏰ Ação da ${nc.numero_nc || 'NC'} vencida`, texto: `${String(pa.acao || '').slice(0, 100)} — prazo ${String(pa.prazo).slice(0, 10).split('-').reverse().join('/')}`, link: { tela: 'nao_conformidades', id: nc.id } });
  }
  const limite = new Date(agora.getTime() - diasSemResposta * 864e5).toISOString();
  const comForn = await q(supabase.from('nao_conformidades').select('*').in('fornecedor_tratativa_status', ['enviado', 'visualizado', 'devolvida'])).catch(() => []);
  for (const nc of comForn) {
    if (!(await pode(nc.tenant_id, 'nao_conformidades'))) continue;
    if (ENCERRADAS.includes(nc.status) || String(nc.atualizado_em || nc.criado_em || '') > limite || await jaAvisou(`nc:${nc.id}:sem-resposta:${nc.rodada || 1}`)) continue;
    semResposta += await avisarComprador(nc.tenant_id, nc, { titulo: `⏳ ${nc.numero_nc || 'NC'}: fornecedor sem resposta há ${diasSemResposta}+ dias`, texto: `${nc.fornecedor_nome || 'Fornecedor'} — cobre ou reenvie a notificação`, chave: `nc:${nc.id}:sem-resposta:${nc.rodada || 1}` }, null);
  }
  return { planos, semResposta };
}

module.exports = { avisosDiarios, ncsAbertas, exigirCienciaNC, disposicaoDaResolucao, reteMaterial, avisarNC, avisarComprador, ENCERRADAS };
