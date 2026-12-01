// services/site.js — etapa Q42: 🌐 página inicial (landing) — contato (WhatsApp/e-mail) e campanha de fundadores em destaque
//   Guardado em plataforma_config (chave 'site'); editado no Console → 🌐 Página inicial. GET /api/site é público.
const CHAVE = 'site';
const sem147 = (e) => /plataforma_config|does not exist|schema cache/i.test(String(e?.message || e));
let cache = null; let cacheEm = 0;

async function ler(supabase) {
  if (cache && Date.now() - cacheEm < 60e3) return cache;
  let v = {};
  try { const { data, error } = await supabase.from('plataforma_config').select('*').eq('chave', CHAVE); if (error) throw new Error(error.message); v = data?.[0]?.valor || {}; }
  catch (e) { if (!sem147(e)) throw e; }
  cache = v; cacheEm = Date.now(); return v;
}
const soDigitos = (v) => String(v || '').replace(/\D/g, '');

/** público: o que a landing precisa (sem dados internos) */
async function publico(supabase) {
  const v = await ler(supabase);
  let campanha = null;
  try {
    const F = require('./fundadores');
    let codigo = v.campanha_codigo || null;
    if (!codigo) { // a mais recente aberta
      const { data } = await supabase.from('plataforma_campanhas').select('*');
      const ativas = (data || []).filter((c) => c.ativa).sort((a, b) => Date.parse(b.criado_em) - Date.parse(a.criado_em));
      for (const c of ativas) { const p = await F.publica(supabase, c.codigo); if (p.aberta) { campanha = p; break; } }
    } else { const p = await F.publica(supabase, codigo); if (p.aberta) campanha = p; }
  } catch { campanha = null; }
  return { whatsapp: soDigitos(v.whatsapp) || null, email: v.email || null, campanha };
}

async function consoleLer(supabase) {
  try { const { error } = await supabase.from('plataforma_config').select('chave').limit(1); if (error) throw new Error(error.message); }
  catch (e) { if (sem147(e)) return { status: 409, erro: 'Falta rodar a migration 147 no Supabase (página inicial).' }; throw e; }
  cache = null; const v = await ler(supabase);
  return { whatsapp: v.whatsapp || '', email: v.email || '', campanha_codigo: v.campanha_codigo || '' };
}

async function consoleSalvar(supabase, b = {}, quem = null) {
  const whatsapp = String(b.whatsapp || '').trim().slice(0, 30); const email = String(b.email || '').trim().toLowerCase().slice(0, 120);
  const campanha_codigo = String(b.campanha_codigo || '').trim().toUpperCase().slice(0, 40);
  if (whatsapp && soDigitos(whatsapp).length < 10) return { status: 400, erro: 'WhatsApp com DDD e, de preferência, o código do país (ex.: 55 11 99999-9999).' };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { status: 400, erro: 'E-mail inválido.' };
  const linha = { chave: CHAVE, valor: { whatsapp, email, campanha_codigo }, atualizado_em: new Date().toISOString(), atualizado_por: quem };
  const ja = await supabase.from('plataforma_config').select('chave').eq('chave', CHAVE);
  if (ja.error) { if (sem147(ja.error)) return { status: 409, erro: 'Falta rodar a migration 147 no Supabase (página inicial).' }; throw new Error(ja.error.message); }
  const r = (ja.data || []).length ? await supabase.from('plataforma_config').update(linha).eq('chave', CHAVE) : await supabase.from('plataforma_config').insert([linha]);
  if (r.error) throw new Error(r.error.message);
  cache = null; return consoleLer(supabase);
}

module.exports = { publico, consoleLer, consoleSalvar };
