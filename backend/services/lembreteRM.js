// services/lembreteRM.js — Q7: 📦 tarefa "Gerar requisição de material" para a OS do plano de manutenção
//   prazo = data da OS − (maior lead time dos materiais + folga de compras). Lead time: aprendido → catálogo → fornecedor.
//   Material sem lead time conta só a folga (a tarefa avisa). Prazo já passado → vence hoje, prioridade alta.
//   A tarefa só se encerra na OS: conclui ao gerar a RM, cancela com a OS, muda de responsável com a OS.
const CH = require('./comprasHistorico');
const dataISO = (d) => new Date(d).toISOString().slice(0, 10);
const br = (iso) => String(iso).slice(0, 10).split('-').reverse().join('/');

async function calcular(DB, tenantId, materiais, dataOS) {
  const folga = await CH.folgaDe(DB, tenantId);
  const refs = await CH.referencias(DB, tenantId, materiais.map((m) => m.item_catalogo_id).filter(Boolean));
  let maior = 0; let quem = null; const semLead = [];
  for (const m of materiais) {
    const lt = m.item_catalogo_id ? CH.leadTimeDe(refs[String(m.item_catalogo_id)]) : { dias: null };
    if (lt.dias == null) { semLead.push(m.item_nome || 'material'); continue; }
    if (lt.dias > maior) { maior = lt.dias; quem = { nome: m.item_nome, origem: lt.origem }; }
  }
  const alvo = new Date(new Date(`${String(dataOS).slice(0, 10)}T12:00:00Z`).getTime() - (maior + folga) * 864e5);
  const hoje = dataISO(new Date());
  const prazo = dataISO(alvo) < hoje ? hoje : dataISO(alvo);
  return { prazo, atrasado: dataISO(alvo) < hoje, lead: maior, folga, quem, semLead };
}

/** cria a tarefa para uma OS recém-gerada pelo plano (só se tiver material) */
async function criarParaOS(supabase, DB, tenantId, os, materiais, { responsavelId = null, quem = null } = {}) {
  try {
    const mats = (materiais || []).filter((m) => m.tipo !== 'servico');
    if (!mats.length) return null;
    const c = await calcular(DB, tenantId, mats, os.data_inicio_prevista || os.origem_plano_data);
    const T = require('./tarefas');
    let ref = null;
    if (responsavelId != null) ref = (await T.pessoas(supabase, tenantId)).find((p) => String(p.usuario_id) === String(responsavelId))?.ref || null;
    const origemLead = { aprendido: 'aprendido nas compras', catalogo: 'do catálogo', fornecedor: 'informado pelo fornecedor' };
    const detalhe = [
      `OS ${os.numero} em ${br(os.data_inicio_prevista || os.origem_plano_data)}. Gere a requisição de material na OS a tempo de cotar e receber.`,
      c.quem ? `Maior lead time: ${c.lead} dia(s) — ${c.quem.nome} (${origemLead[c.quem.origem] || ''}) + ${c.folga} dia(s) de folga para cotação.` : `Sem lead time nos materiais — prazo só com a folga de ${c.folga} dia(s).`,
      c.semLead.length ? `⚠️ Sem lead time — confira: ${c.semLead.join(', ')}.` : null,
      c.atrasado ? '⏰ O prazo ideal já passou: gere a requisição o quanto antes.' : null,
    ].filter(Boolean).join('\n');
    const r = await T.criar(supabase, tenantId, quem || {}, { titulo: `📦 Gerar requisição de material da ${os.numero}`, detalhe, tipo: 'MT', prazo: c.prazo, prioridade: c.atrasado ? 'alta' : 'media',
      ...(ref ? { responsavel_ref: ref } : {}), vinculos: [{ tipo: 'os', id: os.id, numero: os.numero }], _sem_aviso: true });
    if (!r?.id) return null;
    await supabase.from('tarefas').update({ origem: 'rm_os', origem_ref: String(os.id) }).eq('id', r.id).eq('tenant_id', tenantId);
    try { await supabase.from('chamados').update({ rm_lembrete_tarefa_id: String(r.id) }).eq('id', os.id).eq('tenant_id', tenantId); } catch (_) { /* sem a 133 */ }
    return { id: r.id, prazo: c.prazo, atrasado: c.atrasado };
  } catch (e) { console.error('⚠️ [lembrete RM] criar:', e.message); return null; }
}

async function tarefasDaOS(supabase, tenantId, osId) {
  const { data } = await supabase.from('tarefas').select('*').eq('tenant_id', tenantId).eq('origem', 'rm_os').eq('origem_ref', String(osId));
  return (data || []).filter((t) => !['concluida', 'cancelada'].includes(t.status));
}
async function encerrar(supabase, tenantId, osId, status, texto) {
  try {
    for (const t of await tarefasDaOS(supabase, tenantId, osId)) {
      const hist = Array.isArray(t.historico) ? t.historico : [];
      await supabase.from('tarefas').update({ status,
        historico: [...hist, { em: new Date().toISOString(), por: 'Sistema', acao: 'status', campo: 'Situação', de: t.status, para: status === 'concluida' ? 'Concluída' : 'Cancelada', texto }] }).eq('id', t.id).eq('tenant_id', tenantId);
    }
  } catch (e) { console.error('⚠️ [lembrete RM] encerrar:', e.message); }
}
const concluirDaOS = (supabase, tenantId, osId, texto = 'Requisição de material gerada na OS') => encerrar(supabase, tenantId, osId, 'concluida', texto);
const cancelarDaOS = (supabase, tenantId, osId, texto = 'OS cancelada') => encerrar(supabase, tenantId, osId, 'cancelada', texto);
async function transferirDaOS(supabase, tenantId, osIds, paraUsuarioId) {
  try {
    const T = require('./tarefas');
    const p = (await T.pessoas(supabase, tenantId)).find((x) => String(x.usuario_id) === String(paraUsuarioId));
    if (!p) return;
    for (const id of osIds) for (const t of await tarefasDaOS(supabase, tenantId, id)) {
      await supabase.from('tarefas').update({ responsavel: p.nome, responsavel_usuario_id: p.usuario_id, responsavel_colaborador_id: p.colaborador_id }).eq('id', t.id).eq('tenant_id', tenantId);
    }
  } catch (e) { console.error('⚠️ [lembrete RM] transferir:', e.message); }
}

module.exports = { calcular, criarParaOS, concluirDaOS, cancelarDaOS, transferirDaOS };
