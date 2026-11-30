// services/termos.js — etapa L1: ⚖ Termos de Uso + Política de Privacidade (LGPD) e pedido de exclusão da conta
//   VERSAO: data da versão vigente dos textos (frontend/src/legal/textosLegais.js). Mudou o texto → mude TERMOS_VERSAO no Render
//   (ou a constante abaixo) e o admin de cada empresa aceita de novo no próximo acesso.
//   Aceite: grava quem, versão, quando, IP e navegador (aceites_termos) — no cadastro (obrigatório) e na atualização.
//   Exclusão: só o administrador pede; 15 dias para desistir; a plataforma é avisada por e-mail e executa (e confirma ao cliente).
const VERSAO = process.env.TERMOS_VERSAO || '2026-12-01';
const PRAZO_EXCLUSAO_DIAS = 15;

async function q(p) { const { data, error } = await p; if (error) throw new Error(error.message); return data || []; }
const txt = (v, n) => { const s = String(v ?? '').trim(); return s ? s.slice(0, n) : null; };
const semTabela = (e) => /aceites_termos|pedidos_exclusao|termos_versao/.test(String(e?.message || e));
const ipDe = (req) => (req ? String(req.ip || '').slice(0, 64) : null);
const uaDe = (req) => (req ? String(req.headers?.['user-agent'] || '').slice(0, 300) : null);

/** grava o aceite (falha silenciosa se a migration 144 ainda não rodou — o cadastro não pode quebrar por isso) */
async function registrarAceite(sb, { tenantId = null, fornecedorId = null, usuario = null, origem = 'cadastro', req = null }) {
  const agora = new Date().toISOString();
  try {
    await q(sb.from('aceites_termos').insert([{ tenant_id: tenantId, fornecedor_id: fornecedorId != null ? String(fornecedorId) : null, usuario_id: usuario?.id != null ? String(usuario.id) : null,
      usuario_nome: usuario?.nome || null, usuario_email: usuario?.email || null, documento: 'termos_e_privacidade', versao: VERSAO, origem, ip: ipDe(req), user_agent: uaDe(req), aceito_em: agora }]).select());
    if (tenantId != null) await q(sb.from('tenants').update({ termos_versao: VERSAO, termos_aceito_em: agora }).eq('id', tenantId).select());
    if (fornecedorId != null) await q(sb.from('fornecedores').update({ termos_versao: VERSAO, termos_aceito_em: agora }).eq('id', fornecedorId).select());
    return { ok: true, versao: VERSAO };
  } catch (e) { if (semTabela(e)) return { ok: false, aviso: 'migration 144 pendente' }; throw e; }
}

async function situacao(sb, tenantId, perfis = []) {
  const t = (await q(sb.from('tenants').select('*').eq('id', tenantId)))[0] || {};
  const podeAceitar = perfis.some((p) => ['admin', 'gestor'].includes(p));
  let exclusao = null;
  try { exclusao = (await q(sb.from('pedidos_exclusao').select('*').eq('tenant_id', tenantId))).filter((p) => p.status === 'pendente')[0] || null; } catch (e) { if (!semTabela(e)) throw e; }
  return { versao: VERSAO, aceita: t.termos_versao || null, aceito_em: t.termos_aceito_em || null, pendente: t.termos_versao !== VERSAO, pode_aceitar: podeAceitar,
    exclusao: exclusao ? { id: exclusao.id, executar_apos: exclusao.executar_apos, criado_em: exclusao.criado_em, por: exclusao.usuario_nome } : null };
}

async function aceitar(sb, tenantId, usuario, perfis, req) {
  if (!perfis.some((p) => ['admin', 'gestor'].includes(p))) return { status: 409, erro: 'Quem aceita pela empresa é o administrador ou o gestor.' };
  if (!req?.body?.aceito) return { status: 400, erro: 'Marque que leu e aceita os Termos de Uso e a Política de Privacidade.' };
  return registrarAceite(sb, { tenantId, usuario, origem: 'atualizacao', req });
}

async function pedirExclusao(sb, tenantId, usuario, perfis, b = {}) {
  if (!perfis.includes('admin')) return { status: 409, erro: 'Só o administrador da empresa pode pedir a exclusão da conta.' };
  const t = (await q(sb.from('tenants').select('*').eq('id', tenantId)))[0] || {};
  const nomeEmp = t.nome_fantasia || t.nome || '';
  if (String(b.confirmacao || '').trim().toLowerCase() !== String(nomeEmp).trim().toLowerCase()) return { status: 400, erro: `Para confirmar, digite o nome da empresa exatamente: ${nomeEmp}` };
  const ja = (await q(sb.from('pedidos_exclusao').select('*').eq('tenant_id', tenantId))).find((p) => p.status === 'pendente');
  if (ja) return { status: 409, erro: 'Já existe um pedido de exclusão em andamento.' };
  const agora = new Date(); const apos = new Date(agora.getTime() + PRAZO_EXCLUSAO_DIAS * 864e5).toISOString();
  const p = (await q(sb.from('pedidos_exclusao').insert([{ tenant_id: tenantId, usuario_id: String(usuario.id), usuario_nome: usuario.nome || null, usuario_email: usuario.email || null, motivo: txt(b.motivo, 1000), status: 'pendente', executar_apos: apos, criado_em: agora.toISOString() }]).select()))[0];
  try {
    const para = String(process.env.ADMIN_EMAIL || '').trim();
    if (para) await require('./emailService').enviarEmailFornecedor(para, `⚠ Pedido de exclusão de conta — ${nomeEmp}`,
      `<p>A empresa <b>${nomeEmp}</b> (id ${tenantId}, CNPJ ${t.cnpj || '—'}) pediu a exclusão da conta.</p><p>Pedido por ${usuario.nome || ''} (${usuario.email || ''}) em ${agora.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}.</p><p>Motivo: ${txt(b.motivo, 1000) || '—'}</p><p>Executar a partir de <b>${new Date(apos).toLocaleDateString('pt-BR')}</b> se não for cancelado (pedido nº ${p.id}). Antes de apagar, ofereça a exportação dos dados.</p>`);
  } catch (e) { console.error('⚠️ aviso de exclusão não enviado:', e.message); }
  return { ok: true, executar_apos: apos };
}

async function cancelarExclusao(sb, tenantId, perfis) {
  if (!perfis.includes('admin')) return { status: 409, erro: 'Só o administrador pode cancelar o pedido.' };
  const p = (await q(sb.from('pedidos_exclusao').select('*').eq('tenant_id', tenantId))).find((x) => x.status === 'pendente');
  if (!p) return { status: 404, erro: 'Não há pedido de exclusão em andamento.' };
  await q(sb.from('pedidos_exclusao').update({ status: 'cancelado', cancelado_em: new Date().toISOString() }).eq('tenant_id', tenantId).eq('id', p.id).select());
  return { ok: true };
}

module.exports = { VERSAO, PRAZO_EXCLUSAO_DIAS, registrarAceite, situacao, aceitar, pedirExclusao, cancelarExclusao };
