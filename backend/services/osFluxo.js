// services/osFluxo.js — Q6: regras da OS que mexem em estoque e compras
//   • devolverRetirada: linha da RM já APROVADA (saldo baixado) que volta ao estoque (não aplicado / OS cancelada)
//   • pendenciasParaCancelar: o que impede cancelar/excluir a OS (material aplicado, retirada aprovada sem baixa)
//   • cancelarDerivados: RM pendente → cancelada; RC fora de cotação → cancelada; RC em cotação → 🔔 comprador
const { somarEndereco } = require('./estoqueEnderecos');
const n = (v) => parseFloat(v) || 0;
const r4 = (v) => Math.round(v * 10000) / 10000;

/** RMs (cabeçalho + linhas) geradas por esta OS */
async function retiradasDaOS(DB, tenantId, osId) {
  const rms = ((await DB.select('solicitacoes_retirada', { tenant_id: tenantId }, tenantId)) || []).filter((r) => String(r.origem_os_id) === String(osId));
  if (!rms.length) return [];
  const linhas = (await DB.select('solicitacao_retirada_itens', { tenant_id: tenantId }, tenantId)) || [];
  return rms.map((rm) => ({ rm, linhas: linhas.filter((l) => String(l.solicitacao_retirada_id) === String(rm.id)) }));
}

/** Devolve ao estoque a quantidade de uma linha de RM aprovada (saldo, endereço e movimentação de entrada) */
async function devolverRetirada(DB, tenantId, { rm, linha, motivo, usuario }) {
  if (rm.status !== 'aprovado' || !linha.item_consumo_id || n(linha.quantidade) <= 0) return null;
  const ic = await DB.selectOne('itens_consumo', { id: linha.item_consumo_id }, tenantId);
  if (!ic) return null;
  const q = n(linha.quantidade);
  await DB.update('itens_consumo', ic.id, { saldo_atual: r4(n(ic.saldo_atual) + q), atualizado_em: new Date() }, tenantId);
  // invariante do M4.4: soma dos endereços = saldo. Volta para o endereço com mais saldo (item sem endereço: só o total)
  const ends = ((await DB.select('itens_consumo_enderecos', { item_consumo_id: ic.id, tenant_id: tenantId }, tenantId)) || []).sort((a, b) => n(b.saldo) - n(a.saldo));
  if (ends.length) await somarEndereco(DB, tenantId, ic.id, q, ends[0].endereco);
  await DB.insert('movimentacoes_estoque', { tenant_id: tenantId, item_consumo_id: ic.id, tipo: 'entrada', quantidade: q,
    responsavel_id: usuario?.id || null, observacao: `Devolução da ${rm.numero_solicitacao || 'RM'} — ${motivo}${ends.length ? ` [endereço: ${ends[0].endereco} ${q}]` : ''}`,
    aprovado_por: usuario?.id || null, aprovado_em: new Date(), status: 'aprovado', numero_solicitacao: rm.numero_solicitacao || null }, tenantId);
  return { item: ic.nome || linha.item_nome, quantidade: q };
}

/** O que impede cancelar (ou excluir) a OS — devolve lista de textos */
async function pendenciasParaCancelar(DB, tenantId, os, itens) {
  const p = [];
  const mats = itens.filter((i) => i.tipo === 'material' && i.status !== 'cancelado');
  for (const m of mats) if (n(m.quantidade_aplicada) > 0) p.push(`${m.item_nome}: ${n(m.quantidade_aplicada)} aplicado — reverta a aplicação antes`);
  return p;
}

/** Ao cancelar a OS: RM pendente cancelada; RM aprovada devolvida ao estoque; RC sem cotação cancelada; RC em cotação → avisa o comprador */
async function cancelarDerivados(DB, tenantId, os, usuario, motivo) {
  const feito = { rmCanceladas: [], devolvidos: [], rcCanceladas: [], rcEmCotacao: [] };
  for (const { rm, linhas } of await retiradasDaOS(DB, tenantId, os.id)) {
    if (rm.status === 'pendente') {
      await DB.update('solicitacoes_retirada', rm.id, { status: 'cancelado', observacao_aprovacao: `OS ${os.numero} cancelada: ${motivo}` }, tenantId);
      for (const l of linhas) if (l.status !== 'cancelado') await DB.update('solicitacao_retirada_itens', l.id, { status: 'cancelado', motivo_cancelamento: `OS ${os.numero} cancelada` }, tenantId);
      feito.rmCanceladas.push(rm.numero_solicitacao);
    } else if (rm.status === 'aprovado') {
      for (const l of linhas) {
        if (l.status === 'cancelado') continue;
        const d = await devolverRetirada(DB, tenantId, { rm, linha: l, motivo: `OS ${os.numero} cancelada`, usuario });
        await DB.update('solicitacao_retirada_itens', l.id, { status: 'cancelado', motivo_cancelamento: `OS ${os.numero} cancelada — devolvido ao estoque` }, tenantId);
        if (d) feito.devolvidos.push(`${d.quantidade} ${d.item}`);
      }
    }
  }
  const rcs = ((await DB.select('chamados', { tenant_id: tenantId }, tenantId)) || []).filter((c) => String(c.origem_os_id) === String(os.id) && (c.tipo_documento || 'os') === 'requisicao_material' && !c.cancelada_em);
  for (const rc of rcs) {
    if (rc.bloqueado_em) { feito.rcEmCotacao.push(rc); continue; }
    const its = (await DB.select('chamado_itens', { chamado_id: rc.id, tenant_id: tenantId }, tenantId)) || [];
    for (const it of its) if (it.status !== 'cancelado') await DB.update('chamado_itens', it.id, { status: 'cancelado' }, tenantId);
    await DB.update('chamados', rc.id, { status: 'cancelada', cancelada_em: new Date().toISOString(), cancelada_por: usuario?.id || null, cancelada_por_nome: usuario?.nome || null, motivo_cancelamento: `OS ${os.numero} cancelada: ${motivo}` }, tenantId);
    feito.rcCanceladas.push(rc.numero);
  }
  // Q7b: reservas de estoque desta OS são liberadas (senão o saldo ficava "preso" para outras OS)
  try {
    const res = ((await DB.select('estoque_reservas', { chamado_id: os.id, tenant_id: tenantId }, tenantId)) || []).filter((r) => !r.liberado_em);
    for (const r of res) await DB.update('estoque_reservas', r.id, { liberado_em: new Date(), liberado_motivo: 'os_cancelada' }, tenantId);
    feito.reservasLiberadas = res.length;
  } catch (_) { /* sem a tabela de reservas */ }
  await require('./lembreteRM').cancelarDaOS(require('../db').supabase, tenantId, os.id, `OS ${os.numero} cancelada: ${motivo}`); // Q7
  if (feito.rcEmCotacao.length) {
    try {
      const { supabase } = require('../db'); const N = require('./notificacoes');
      const compradores = await N.usuariosComPerfis(supabase, tenantId, ['comprador']).catch(() => []);
      for (const rc of feito.rcEmCotacao) {
        await N.avisarPerfis(supabase, tenantId, compradores.length ? ['comprador'] : ['gestor'], { tipo: 'rc_os_cancelada', chave: `rc:${rc.id}:os-cancelada`,
          titulo: `⚠️ ${os.numero} cancelada — ${rc.numero} está em cotação`, texto: `Avalie remover os itens da cotação ou cancelar a compra. Motivo: ${String(motivo).slice(0, 100)}`, link: { tela: 'compradora' } }, { exceto: usuario?.id ?? null });
      }
    } catch (e) { console.error('⚠️ [OS] aviso RC em cotação:', e.message); }
  }
  return feito;
}

/** Excluir só OS "vazia": sem sessão, aplicação, RM ou RC derivada */
async function podeExcluir(DB, tenantId, os) {
  const its = (await DB.select('chamado_itens', { chamado_id: os.id, tenant_id: tenantId }, tenantId)) || [];
  const ids = new Set(its.map((i) => String(i.id)));
  const aps = ((await DB.select('chamado_apontamentos', { tenant_id: tenantId }, tenantId)) || []).filter((a) => ids.has(String(a.chamado_item_id)) && a.status === 'ativo');
  const apl = ((await DB.select('chamado_material_aplicacoes', { chamado_id: os.id, tenant_id: tenantId }, tenantId)) || []);
  const rms = await retiradasDaOS(DB, tenantId, os.id);
  const rcs = ((await DB.select('chamados', { tenant_id: tenantId }, tenantId)) || []).filter((c) => String(c.origem_os_id) === String(os.id));
  const motivos = [];
  if (os.concluida_em) motivos.push('está concluída');
  if (os.bloqueado_em) motivos.push('está em cotação');
  if (aps.length) motivos.push(`tem ${aps.length} sessão(ões) de horas`);
  if (apl.length) motivos.push('tem aplicação de material');
  if (rms.length) motivos.push(`gerou ${rms.map((x) => x.rm.numero_solicitacao).join(', ')}`);
  if (rcs.length) motivos.push(`gerou ${rcs.map((c) => c.numero).join(', ')}`);
  return motivos;
}

module.exports = { retiradasDaOS, devolverRetirada, pendenciasParaCancelar, cancelarDerivados, podeExcluir };
