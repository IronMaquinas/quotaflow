// services/fundadores.js — etapa Q41: 🎁 campanha de fundadores + teto de usuários por empresa
//   • Campanha (plataforma_campanhas): link #signup?promo=CODIGO, vagas, data final, teto de usuários, desconto.
//   • Quem cria a conta pelo link fica "pendente" (segura a vaga) até a plataforma aprovar no Console → vira "fundador".
//   • Desconto automático na assinatura: desconto_inicial (75%) nos primeiros meses_inicial (12) contados da 1ª cobrança
//     (início da assinatura ativa); depois desconto_depois (50%) para sempre. Cancelou → "encerrado": perde o desconto.
//   • Teto: tenants.max_usuarios (vem da campanha; o Console ajusta por empresa). Colaborador e locatário não contam.
const DIA = 864e5;
const hoje10 = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); // dia em Brasília
const data10 = (v) => (v ? String(v).slice(0, 10) : null);
const somarMeses = (iso, meses) => { const d = new Date(`${iso}T12:00:00Z`); const dia = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + meses); const ult = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); d.setUTCDate(Math.min(dia, ult)); return d.toISOString().slice(0, 10); };
const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sem146 = (e) => /plataforma_campanhas|campanha_|max_usuarios|does not exist|schema cache/i.test(String(e?.message || e));
const NAO_CONTAM = new Set(['colaborador', 'locatario']);
const OCUPAM_VAGA = ['pendente', 'fundador'];

async function q(p) { const { data, error } = await p; if (error) throw new Error(error.message); return data || []; }
let enviarEmail = async (para, assunto, html) => require('./emailService').enviarEmailFornecedor(para, assunto, html);
let avisarPlataforma = async (assunto, html) => { const ps = String(process.env.PLATAFORMA_ADMINS || process.env.PLATAFORMA_CONTATO_EMAIL || '').split(/[,;\s]+/).filter((x) => /@/.test(x)); for (const p of ps) await require('./emailService').enviarEmailFornecedor(p, assunto, html).catch(() => {}); };
function _definirEmail(fn) { enviarEmail = fn; }
function _definirAvisoPlataforma(fn) { avisarPlataforma = fn; }

const normCodigo = (c) => String(c || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 40);
const inteiro = (v, min, max) => { if (v === '' || v == null) return null; const n = parseInt(v, 10); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null; };
const pct = (v, padrao) => { if (v === '' || v == null) return padrao; const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : padrao; };

// ─── campanhas ───────────────────────────────────────────────────────────────
async function porCodigo(supabase, codigo) {
  const c = normCodigo(codigo); if (!c) return null;
  const todas = await q(supabase.from('plataforma_campanhas').select('*'));
  return todas.find((x) => normCodigo(x.codigo) === c) || null;
}
async function ocupadas(supabase, campanhaId) {
  const ts = await q(supabase.from('tenants').select('id,campanha_status').eq('campanha_id', campanhaId));
  return ts.filter((t) => OCUPAM_VAGA.includes(t.campanha_status)).length;
}
/** a campanha aceita adesão agora? { aberta, motivo, restantes } */
async function situacaoCampanha(supabase, camp) {
  if (!camp) return { aberta: false, motivo: 'Convite não encontrado.' };
  const usadas = await ocupadas(supabase, camp.id); const restantes = Math.max(0, (Number(camp.vagas) || 0) - usadas);
  if (!camp.ativa) return { aberta: false, motivo: 'Esta campanha foi encerrada.', restantes, usadas };
  if (camp.ate && data10(camp.ate) < hoje10()) return { aberta: false, motivo: 'O prazo desta campanha terminou.', restantes, usadas };
  if (restantes <= 0) return { aberta: false, motivo: 'As vagas desta campanha acabaram.', restantes: 0, usadas };
  return { aberta: true, restantes, usadas };
}
/** público (tela de cadastro): o que o convite oferece — sem dados internos */
async function publica(supabase, codigo) {
  let camp; try { camp = await porCodigo(supabase, codigo); } catch (e) { if (sem146(e)) return { status: 404, erro: 'Convite não encontrado.' }; throw e; }
  if (!camp) return { status: 404, erro: 'Convite não encontrado.' };
  const s = await situacaoCampanha(supabase, camp);
  return { codigo: normCodigo(camp.codigo), nome: camp.nome, desconto_inicial: Number(camp.desconto_inicial), meses_inicial: camp.meses_inicial, desconto_depois: Number(camp.desconto_depois),
    vagas: camp.vagas, vagas_restantes: s.restantes ?? 0, ate: data10(camp.ate), max_usuarios: camp.max_usuarios ?? null, aberta: s.aberta, motivo: s.motivo || null };
}

/** cadastro pelo link: segura a vaga (pendente) e aplica o teto. Nunca derruba o cadastro. → { ok, campanha } | { aviso } */
async function reservar(supabase, tenant, codigo) {
  if (!normCodigo(codigo) || !tenant?.id) return null;
  try {
    const camp = await porCodigo(supabase, codigo);
    const s = await situacaoCampanha(supabase, camp);
    if (!s.aberta) return { aviso: `${s.motivo} Sua conta foi criada normalmente, com o teste grátis.` };
    const upd = { campanha_id: camp.id, campanha_status: 'pendente', campanha_em: new Date().toISOString() };
    if (camp.max_usuarios != null) upd.max_usuarios = camp.max_usuarios;
    const { error } = await supabase.from('tenants').update(upd).eq('id', tenant.id); if (error) throw new Error(error.message);
    await avisarPlataforma(`🎁 ${tenant.nome || 'Empresa'} pediu vaga de fundador (${camp.nome})`,
      `<p><b>${esc(tenant.nome)}</b> (CNPJ ${esc(tenant.cnpj || '—')}) criou a conta pelo convite <b>${esc(normCodigo(camp.codigo))}</b>.</p><p>Vagas usadas: ${s.usadas + 1} de ${camp.vagas}. Aprove ou recuse em Console → 🎁 Fundadores.</p>`).catch(() => {});
    return { ok: true, campanha: { nome: camp.nome, status: 'pendente', desconto_inicial: Number(camp.desconto_inicial), meses_inicial: camp.meses_inicial, desconto_depois: Number(camp.desconto_depois) } };
  } catch (e) {
    console.error('⚠️ [fundadores] reserva:', e.message);
    return sem146(e) ? null : { aviso: 'Não foi possível registrar o convite agora. Sua conta foi criada normalmente — fale com a gente para confirmar a vaga.' };
  }
}

// ─── desconto automático ─────────────────────────────────────────────────────
/** desconto da fase atual. inicio = 1ª cobrança (YYYY-MM-DD) */
function faseDesconto(camp, inicio, hoje = hoje10()) {
  if (!camp || !inicio) return null;
  const muda_em = somarMeses(data10(inicio), Number(camp.meses_inicial) || 12);
  return hoje < muda_em ? { fase: 'inicial', pct: Number(camp.desconto_inicial), muda_em } : { fase: 'depois', pct: Number(camp.desconto_depois), muda_em };
}

/** aplica o desconto de fundador na assinatura (e encerra se cancelou). Chamado ao salvar a assinatura e pela rotina diária. */
async function aplicar(supabase, tenantId, quem = 'automático — fundador') {
  let t; try { t = (await q(supabase.from('tenants').select('*').eq('id', tenantId)))[0]; } catch (e) { if (sem146(e)) return null; throw e; }
  if (!t || t.campanha_status !== 'fundador' || !t.campanha_id) return null;
  const camp = (await q(supabase.from('plataforma_campanhas').select('*').eq('id', t.campanha_id)))[0]; if (!camp) return null;
  let a; try { a = (await q(supabase.from('tenant_assinaturas').select('*').eq('tenant_id', tenantId)))[0]; } catch { return null; }
  if (!a) return null;
  if (a.situacao === 'cancelada') {
    await supabase.from('tenants').update({ campanha_status: 'encerrado', campanha_obs: 'Assinatura cancelada — perdeu o desconto de fundador' }).eq('id', tenantId);
    await supabase.from('tenant_assinatura_historico').insert([{ tenant_id: tenantId, evento: 'fundador_encerrado', detalhe: { motivo: 'assinatura cancelada' }, quem }]);
    return { encerrado: true };
  }
  if (a.situacao === 'teste' || !a.inicio) return null;
  const f = faseDesconto(camp, a.inicio);
  if (Number(a.desconto_pct) === f.pct) return { fase: f.fase, pct: f.pct, mudou: false };
  const de = a.desconto_pct ?? null;
  const { error } = await supabase.from('tenant_assinaturas').update({ desconto_pct: f.pct }).eq('id', a.id); if (error) throw new Error(error.message);
  await supabase.from('tenant_assinatura_historico').insert([{ tenant_id: tenantId, evento: 'fundador_desconto', detalhe: { desconto_pct: { de, para: f.pct }, fase: f.fase }, quem }]);
  try { require('./assinaturas').limparCache?.(tenantId); } catch { /* ok */ }
  // passou para a 2ª fase (já tinha o desconto inicial): avisa a empresa
  if (f.fase === 'depois' && Number(de) === Number(camp.desconto_inicial)) {
    const N = require('./notificacoes');
    await N.avisarPerfis(supabase, tenantId, ['gestor'], { tipo: 'fundador_fase', chave: `fundador:depois:${f.muda_em}`, titulo: `🎁 Seu desconto de fundador agora é de ${f.pct}% — para sempre`, texto: `O 1º ano com ${Number(camp.desconto_inicial)}% terminou. Enquanto a assinatura estiver ativa, o desconto de ${f.pct}% continua. Obrigado por ser fundador!`, link: { tela: 'meu_plano' } }).catch(() => {});
    const para = t.email_admin || t.email;
    if (para) await enviarEmail(para, `🎁 Seu desconto de fundador agora é de ${f.pct}% — para sempre`, `<p>Olá!</p><p>O primeiro ano da <b>${esc(t.nome)}</b> como fundadora, com ${Number(camp.desconto_inicial)}% de desconto, terminou.</p><p>A partir de agora o desconto é de <b>${f.pct}%</b> — e ele vale <b>para sempre</b>, enquanto a assinatura estiver ativa.</p><p>Obrigado por ajudar a construir o sistema desde o começo!</p>`).catch((e) => console.error('⚠️ [fundadores] e-mail:', e.message));
  }
  return { fase: f.fase, pct: f.pct, mudou: true };
}

/** cron diário */
async function rotina(supabase) {
  let ts; try { ts = await q(supabase.from('tenants').select('id').eq('campanha_status', 'fundador')); } catch (e) { if (sem146(e)) return { aplicados: 0 }; throw e; }
  const res = { aplicados: 0, encerrados: 0 };
  for (const t of ts) { try { const r = await aplicar(supabase, t.id); if (r?.mudou) res.aplicados++; if (r?.encerrado) res.encerrados++; } catch (e) { console.error('⚠️ [fundadores] rotina:', t.id, e.message); } }
  return res;
}

// ─── teto de usuários ────────────────────────────────────────────────────────
/** null = pode; senão { status: 409, erro }. semId: o usuário sendo reativado não conta duas vezes */
async function conferirTeto(supabase, tenantId, { semId = null, perfil = null } = {}) {
  if (perfil && NAO_CONTAM.has(perfil)) return null;
  let t; try { t = (await q(supabase.from('tenants').select('*').eq('id', tenantId)))[0]; } catch { return null; }
  const teto = t?.max_usuarios; if (teto == null || teto === '') return null;
  const us = await q(supabase.from('usuarios').select('id,perfil,ativo').eq('tenant_id', tenantId));
  const ativos = us.filter((u) => u.ativo && !NAO_CONTAM.has(u.perfil) && String(u.id) !== String(semId ?? '')).length;
  if (ativos < Number(teto)) return null;
  return { status: 409, erro: `O plano da sua empresa permite até ${teto} usuário(s) ativo(s). Desative alguém ou fale com a gente para ampliar.`, teto: Number(teto), ativos };
}

// ─── Console ─────────────────────────────────────────────────────────────────
async function consoleListar(supabase) {
  let campanhas; try { campanhas = await q(supabase.from('plataforma_campanhas').select('*')); } catch (e) { if (sem146(e)) return { status: 409, erro: 'Falta rodar a migration 146 no Supabase (campanha de fundadores).' }; throw e; }
  const ts = (await q(supabase.from('tenants').select('*'))).filter((t) => t.campanha_id != null);
  let as = []; try { as = await q(supabase.from('tenant_assinaturas').select('*')); } catch { /* sem a 077 */ }
  const porT = new Map(as.map((a) => [String(a.tenant_id), a]));
  const usuarios = await q(supabase.from('usuarios').select('tenant_id,perfil,ativo'));
  const contar = (id) => usuarios.filter((u) => String(u.tenant_id) === String(id) && u.ativo && !NAO_CONTAM.has(u.perfil)).length;
  const out = [];
  for (const c of campanhas.sort((x, y) => Date.parse(y.criado_em) - Date.parse(x.criado_em))) {
    const s = await situacaoCampanha(supabase, c);
    const empresas = ts.filter((t) => String(t.campanha_id) === String(c.id)).map((t) => {
      const a = porT.get(String(t.id)); const f = t.campanha_status === 'fundador' && a?.inicio && a.situacao !== 'teste' ? faseDesconto(c, a.inicio) : null;
      return { id: t.id, nome: t.nome, cnpj: t.cnpj, email: t.email_admin, status: t.campanha_status, desde: t.campanha_em, decidido_em: t.campanha_decidido_em, obs: t.campanha_obs,
        max_usuarios: t.max_usuarios ?? null, usuarios: contar(t.id), assinatura: a ? a.situacao : (t.plano === 'teste' ? 'teste' : 'ativa'), primeira_cobranca: data10(a?.inicio), desconto: a?.desconto_pct ?? null, fase: f };
    }).sort((x, y) => Date.parse(y.desde || 0) - Date.parse(x.desde || 0));
    out.push({ ...c, codigo: normCodigo(c.codigo), vagas_restantes: s.restantes ?? 0, aberta: s.aberta, motivo: s.motivo || null, empresas });
  }
  return { campanhas: out };
}

async function consoleSalvarCampanha(supabase, id, b = {}, quem = null) {
  const codigo = normCodigo(b.codigo); const nome = String(b.nome || '').trim().slice(0, 80);
  if (!codigo) return { status: 400, erro: 'Informe o código do convite (letras e números, ex.: FUNDADORES).' };
  if (!nome) return { status: 400, erro: 'Informe o nome da campanha.' };
  const linha = { codigo, nome, desconto_inicial: pct(b.desconto_inicial, 75), meses_inicial: inteiro(b.meses_inicial, 1, 120) ?? 12, desconto_depois: pct(b.desconto_depois, 50),
    vagas: inteiro(b.vagas, 1, 10000) ?? 15, max_usuarios: inteiro(b.max_usuarios, 1, 100000), ate: data10(b.ate) || null, ativa: b.ativa !== false };
  try {
    const outra = await porCodigo(supabase, codigo);
    if (outra && String(outra.id) !== String(id ?? '')) return { status: 409, erro: `Já existe uma campanha com o código ${codigo}.` };
    const r = id ? await supabase.from('plataforma_campanhas').update(linha).eq('id', id).select() : await supabase.from('plataforma_campanhas').insert([{ ...linha, criado_por: quem }]).select();
    if (r.error) throw new Error(r.error.message);
    if (id && !(r.data || []).length) return { status: 404, erro: 'Campanha não encontrada.' };
  } catch (e) { if (sem146(e)) return { status: 409, erro: 'Falta rodar a migration 146 no Supabase (campanha de fundadores).' }; throw e; }
  return consoleListar(supabase);
}

/** aprovar → fundador (e-mail de boas-vindas); recusar → segue como cliente normal, sem desconto (libera a vaga) */
async function consoleDecidir(supabase, tenantId, { aprovar, motivo = null } = {}, quem = null) {
  const t = (await q(supabase.from('tenants').select('*').eq('id', tenantId)))[0];
  if (!t || !t.campanha_id) return { status: 404, erro: 'Empresa não está em campanha.' };
  if (aprovar && t.campanha_status === 'fundador') return consoleListar(supabase);
  if (aprovar && t.campanha_status !== 'pendente') return { status: 409, erro: 'Só dá para aprovar quem está aguardando.' };
  if (aprovar) {
    const camp = (await q(supabase.from('plataforma_campanhas').select('*').eq('id', t.campanha_id)))[0];
    const usadas = (await q(supabase.from('tenants').select('id,campanha_status').eq('campanha_id', t.campanha_id))).filter((x) => x.campanha_status === 'fundador').length;
    if (camp && usadas >= Number(camp.vagas)) return { status: 409, erro: `As ${camp.vagas} vagas de fundador já estão preenchidas. Aumente as vagas da campanha para aprovar.` };
  }
  const upd = { campanha_status: aprovar ? 'fundador' : 'recusado', campanha_decidido_em: new Date().toISOString(), campanha_obs: String(motivo || '').trim().slice(0, 300) || null };
  const { error } = await supabase.from('tenants').update(upd).eq('id', tenantId); if (error) throw new Error(error.message);
  try { await supabase.from('tenant_assinatura_historico').insert([{ tenant_id: tenantId, evento: aprovar ? 'fundador_aprovado' : 'fundador_recusado', detalhe: { motivo: upd.campanha_obs }, quem }]); } catch { /* sem a 077 */ }
  if (aprovar) {
    const camp = (await q(supabase.from('plataforma_campanhas').select('*').eq('id', t.campanha_id)))[0] || {};
    const para = t.email_admin || t.email;
    if (para) await enviarEmail(para, `🎁 ${t.nome || 'Sua empresa'} é fundadora!`, `<p>Olá!</p><p>A <b>${esc(t.nome)}</b> foi aprovada como <b>fundadora</b> (${esc(camp.nome || '')}).</p><p>Ao contratar um plano, você paga com <b>${Number(camp.desconto_inicial)}% de desconto nos primeiros ${camp.meses_inicial} meses</b> (contados da primeira cobrança) e <b>${Number(camp.desconto_depois)}% para sempre</b> depois disso, enquanto a assinatura estiver ativa.</p><p>O teste grátis continua valendo normalmente. Obrigado por construir o sistema com a gente!</p>`).catch((e) => console.error('⚠️ [fundadores] e-mail:', e.message));
    await aplicar(supabase, tenantId, quem || 'console').catch(() => {});
  }
  return consoleListar(supabase);
}

/** teto de usuários de qualquer empresa (null = sem teto) */
async function consoleTeto(supabase, tenantId, valor) {
  const max = valor === '' || valor == null ? null : inteiro(valor, 1, 100000);
  if (valor !== '' && valor != null && max == null) return { status: 400, erro: 'Informe um número de usuários (ou deixe vazio para sem limite).' };
  const { data, error } = await supabase.from('tenants').update({ max_usuarios: max }).eq('id', tenantId).select();
  if (error) { if (sem146(error)) return { status: 409, erro: 'Falta rodar a migration 146 no Supabase.' }; throw new Error(error.message); }
  if (!(data || []).length) return { status: 404, erro: 'Empresa não encontrada.' };
  return { ok: true, max_usuarios: max };
}

/** ⭐ Meu plano: o selo e as datas do desconto */
async function doCliente(supabase, tenantId, assinatura = null) {
  try {
    const t = (await q(supabase.from('tenants').select('*').eq('id', tenantId)))[0];
    if (!t) return null;
    const base = { max_usuarios: t.max_usuarios ?? null };
    if (!t.campanha_id || !['pendente', 'fundador'].includes(t.campanha_status)) return { ...base, fundador: null };
    const c = (await q(supabase.from('plataforma_campanhas').select('*').eq('id', t.campanha_id)))[0]; if (!c) return { ...base, fundador: null };
    const f = t.campanha_status === 'fundador' && assinatura?.inicio && assinatura.situacao !== 'teste' ? faseDesconto(c, assinatura.inicio) : null;
    return { ...base, fundador: { status: t.campanha_status, campanha: c.nome, desconto_inicial: Number(c.desconto_inicial), meses_inicial: c.meses_inicial, desconto_depois: Number(c.desconto_depois), fase: f?.fase || null, desconto_atual: f?.pct ?? null, muda_em: f?.muda_em || null } };
  } catch { return null; }
}

module.exports = { publica, reservar, aplicar, rotina, conferirTeto, faseDesconto, consoleListar, consoleSalvarCampanha, consoleDecidir, consoleTeto, doCliente, normCodigo, _definirEmail, _definirAvisoPlataforma, DIA };
