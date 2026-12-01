// services/termos.js — etapas L1/L2: ⚖ Termos de Uso + Política de Privacidade (LGPD) e pedido de exclusão da conta
//   L2: o texto vigente fica em documentos_legais (editado no Console da Plataforma). Versão vigente = a última PUBLICADA;
//   sem nenhuma publicada, vale TERMOS_VERSAO do Render ou a constante (o texto-modelo do frontend). Publicar → admins aceitam de novo.
//   Aceite: grava quem, versão, quando, IP e navegador (aceites_termos) — no cadastro (obrigatório) e na atualização.
//   Exclusão: só o administrador pede; 15 dias para desistir; a plataforma é avisada por e-mail e executa (e confirma ao cliente).
const VERSAO = process.env.TERMOS_VERSAO || '2026-12-01'; // reserva quando ainda não há versão publicada no Console
const PRAZO_EXCLUSAO_DIAS = 15;

async function q(p) { const { data, error } = await p; if (error) throw new Error(error.message); return data || []; }
const txt = (v, n) => { const s = String(v ?? '').trim(); return s ? s.slice(0, n) : null; };
const semTabela = (e) => /aceites_termos|pedidos_exclusao|termos_versao|documentos_legais/.test(String(e?.message || e));

// ─── L2: texto vigente (com cache curto) ─────────────────────────────────────
let _cache = { em: 0, doc: undefined };
async function vigente(sb) {
  if (_cache.doc !== undefined && Date.now() - _cache.em < 60000) return _cache.doc;
  let doc = null;
  try { doc = (await q(sb.from('documentos_legais').select('*').eq('status', 'publicado'))).sort((a, b) => String(b.publicado_em || '').localeCompare(String(a.publicado_em || '')))[0] || null; }
  catch (e) { if (!semTabela(e)) throw e; }
  _cache = { em: Date.now(), doc }; return doc;
}
const limparCache = () => { _cache = { em: 0, doc: undefined }; };
async function versaoVigente(sb) { return (await vigente(sb))?.versao || VERSAO; }
/** público: texto vigente para as páginas #termos/#privacidade e para o aviso (null → o frontend usa o modelo dele) */
async function publico(sb) { const d = await vigente(sb); return d ? { versao: d.versao, dados: d.dados, termos: d.termos, privacidade: d.privacidade, publicado_em: d.publicado_em } : { versao: VERSAO, modelo: true }; }
const ipDe = (req) => (req ? String(req.ip || '').slice(0, 64) : null);
const uaDe = (req) => (req ? String(req.headers?.['user-agent'] || '').slice(0, 300) : null);

/** grava o aceite (falha silenciosa se a migration 144 ainda não rodou — o cadastro não pode quebrar por isso) */
async function registrarAceite(sb, { tenantId = null, fornecedorId = null, usuario = null, origem = 'cadastro', req = null }) {
  const agora = new Date().toISOString(); const versao = await versaoVigente(sb).catch(() => VERSAO);
  try {
    await q(sb.from('aceites_termos').insert([{ tenant_id: tenantId, fornecedor_id: fornecedorId != null ? String(fornecedorId) : null, usuario_id: usuario?.id != null ? String(usuario.id) : null,
      usuario_nome: usuario?.nome || null, usuario_email: usuario?.email || null, documento: 'termos_e_privacidade', versao, origem, ip: ipDe(req), user_agent: uaDe(req), aceito_em: agora }]).select());
    if (tenantId != null) await q(sb.from('tenants').update({ termos_versao: versao, termos_aceito_em: agora }).eq('id', tenantId).select());
    if (fornecedorId != null) await q(sb.from('fornecedores').update({ termos_versao: versao, termos_aceito_em: agora }).eq('id', fornecedorId).select());
    return { ok: true, versao };
  } catch (e) { if (semTabela(e)) return { ok: false, aviso: 'migration 144 pendente' }; throw e; }
}

async function situacao(sb, tenantId, perfis = []) {
  const t = (await q(sb.from('tenants').select('*').eq('id', tenantId)))[0] || {};
  const podeAceitar = perfis.some((p) => ['admin', 'gestor'].includes(p));
  let exclusao = null;
  try { exclusao = (await q(sb.from('pedidos_exclusao').select('*').eq('tenant_id', tenantId))).filter((p) => p.status === 'pendente')[0] || null; } catch (e) { if (!semTabela(e)) throw e; }
  const versao = await versaoVigente(sb);
  return { versao, aceita: t.termos_versao || null, aceito_em: t.termos_aceito_em || null, pendente: t.termos_versao !== versao, pode_aceitar: podeAceitar,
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

// ─── L2: Console da Plataforma — rascunho, publicação e histórico ─────────────
const secoesOk = (v) => Array.isArray(v) && v.length > 0 && v.length <= 60 && v.every((x) => x && typeof x.t === 'string' && x.t.trim() && Array.isArray(x.p) && x.p.every((y) => typeof y === 'string'));
const CAMPOS = ['marca', 'razao_social', 'cnpj', 'cidade_uf', 'email_privacidade', 'foro', 'hospedagem'];
async function consoleListar(sb) {
  const todos = await q(sb.from('documentos_legais').select('*'));
  const rascunho = todos.find((d) => d.status === 'rascunho') || null;
  const publicadas = todos.filter((d) => d.status === 'publicado').sort((a, b) => String(b.publicado_em || '').localeCompare(String(a.publicado_em || '')));
  return { rascunho, vigente: publicadas[0] || null, historico: publicadas.map(({ id, versao, publicado_em, publicado_por, nota }) => ({ id, versao, publicado_em, publicado_por, nota })) };
}
async function consoleSalvar(sb, quem, b = {}) {
  if (!secoesOk(b.termos) || !secoesOk(b.privacidade)) return { status: 400, erro: 'Cada seção precisa de título; o texto vai em parágrafos.' };
  const dados = Object.fromEntries(CAMPOS.map((k) => [k, String(b.dados?.[k] ?? '').slice(0, 300)]));
  const corpo = { dados, termos: b.termos, privacidade: b.privacidade, nota: String(b.nota || '').slice(0, 500) || null, atualizado_em: new Date().toISOString() };
  const r = (await q(sb.from('documentos_legais').select('*'))).find((d) => d.status === 'rascunho');
  if (r) return (await q(sb.from('documentos_legais').update(corpo).eq('id', r.id).select()))[0];
  return (await q(sb.from('documentos_legais').insert([{ ...corpo, status: 'rascunho', versao: null, criado_em: corpo.atualizado_em, criado_por: quem || null }]).select()))[0];
}
async function consolePublicar(sb, quem) {
  const todos = await q(sb.from('documentos_legais').select('*'));
  const r = todos.find((d) => d.status === 'rascunho'); if (!r) return { status: 404, erro: 'Salve um rascunho antes de publicar.' };
  const falta = CAMPOS.filter((k) => !String(r.dados?.[k] || '').trim() || /\[.*preencher.*\]/i.test(String(r.dados[k])));
  if (falta.length) return { status: 409, erro: `Preencha os dados da empresa antes de publicar: ${falta.join(', ')}.` };
  const hoje = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
  // Q42: a versão publicada nunca repete a do texto-modelo (quem aceitou o modelo precisa aceitar o texto publicado)
  let versao = hoje; let n = 2; const usadas = new Set([...todos.map((d) => d.versao).filter(Boolean), VERSAO]);
  while (usadas.has(versao)) versao = `${hoje}.${n++}`;
  const d = (await q(sb.from('documentos_legais').update({ status: 'publicado', versao, publicado_em: new Date().toISOString(), publicado_por: quem || null }).eq('id', r.id).select()))[0];
  limparCache(); return { ok: true, versao: d.versao };
}
async function consoleDescartar(sb) {
  const r = (await q(sb.from('documentos_legais').select('*'))).find((d) => d.status === 'rascunho'); if (!r) return { status: 404, erro: 'Não há rascunho.' };
  await q(sb.from('documentos_legais').delete().eq('id', r.id)); return { ok: true };
}

module.exports = { versaoVigente, publico, limparCache, consoleListar, consoleSalvar, consolePublicar, consoleDescartar, VERSAO, PRAZO_EXCLUSAO_DIAS, registrarAceite, situacao, aceitar, pedirExclusao, cancelarExclusao };
