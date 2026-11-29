// services/rotinaTenants.js — etapa Q17: quem recebe aviso das ROTINAS automáticas (cron)
//
// Aviso de rotina (documento vencendo, férias, medição, BID, NC, fiscal, metas, analista mensal…) só sai para empresa que
// pode agir. Não sai para empresa:
//   • com o cadastro RECUSADO pela plataforma;
//   • só para consulta: teste grátis vencido, assinatura suspensa/cancelada, inadimplente há 30+ dias;
//   • sem o módulo da rotina no plano (quando a rotina é de um módulo).
// Avisos do contrato (fim do teste, inadimplência) não passam por aqui — esses têm de chegar justamente nesses casos.
const MOD = require('./modulos');

async function linha(supabase, tabela, campo, valor) {
  try { const { data, error } = await supabase.from(tabela).select('*').eq(campo, valor); if (error) return null; return (data || [])[0] || null; } catch { return null; }
}

/** filtro para UMA execução da rotina (guarda o que já leu). pode(tenantId, modulo?) → true/false */
function criarFiltro(supabase) {
  const memo = new Map();
  async function situacao(tenantId) {
    const k = String(tenantId);
    if (!memo.has(k)) memo.set(k, (async () => {
      const t = await linha(supabase, 'tenants', 'id', tenantId);
      if (!t) return { ok: false, motivo: 'sem_empresa' };
      if (t.aprovacao_status === 'recusado') return { ok: false, motivo: 'recusado' };
      const ASS = require('./assinaturas');
      if (ASS.testeAcabou(t)) return { ok: false, motivo: 'teste_vencido' };
      const a = await linha(supabase, 'tenant_assinaturas', 'tenant_id', tenantId);
      if (a && ['suspensa', 'cancelada'].includes(a.situacao)) return { ok: false, motivo: a.situacao };
      if (a?.situacao === 'inadimplente' && ASS.suspensaoEm(a) && ASS.suspensaoEm(a) <= new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)) return { ok: false, motivo: 'suspensa' };
      return { ok: true, modulos: Array.isArray(t.modulos) ? new Set(MOD.ativosDe(t)) : null };
    })());
    return memo.get(k);
  }
  return async function pode(tenantId, modulo = null) {
    const s = await situacao(tenantId);
    if (!s.ok) return false;
    if (modulo && s.modulos) return (Array.isArray(modulo) ? modulo : [modulo]).some((m) => s.modulos.has(m));
    return true;
  };
}

module.exports = { criarFiltro };
