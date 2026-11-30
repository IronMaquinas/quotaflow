// services/turismoLink.js — etapa T2: 🔗 link de cadastro por reserva · 🪪 crachás com QR · 📄 documentos do ônibus de terceiro
//
// LINK DA RESERVA (público, sem login — #reserva?t=…): o responsável da reserva abre no celular e preenche os dados de cada
//   passageiro (documento, nascimento, telefone, emergência, saúde) e a foto (quando a viagem pede foto para o crachá).
//   • só os passageiros DAQUELA reserva; não cria nem apaga passageiro (lugares são vendidos pela empresa)
//   • não mostra valores nem outras reservas; o link vale até a saída da viagem e a empresa pode desativar/renovar
// CRACHÁS: cada passageiro ganha um qr_token (o Modo Embarque da T3 lê) · marca o que já foi impresso.
// DOCUMENTOS DO ÔNIBUS: CRLV do veículo e CNH do motorista anexados na própria viagem (ônibus de terceiro / agência sem frota);
//   vencido na data da saída = pendência vermelha.
const crypto = require('crypto');
const D = require('./documentos');

async function q(p) { const { data, error } = await p; if (error) throw new Error(error.message); return data || []; }
const novoToken = () => crypto.randomBytes(24).toString('hex');
const txt = (v, n) => { const s = String(v ?? '').trim(); return s ? s.slice(0, n) : null; };
const dataISO = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : null);
const TIPOS_SANGUE = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const ENCERRADAS = ['cancelada', 'concluida', 'encerrada'];

// ─── link da reserva (lado da empresa) ─────────────────────────────────────
async function reservaDoTenant(sb, tenantId, id) { return (await q(sb.from('viagem_reservas').select('*').eq('tenant_id', tenantId).eq('id', id)))[0] || null; }

async function gerarLink(sb, tenantId, reservaId, { renovar = false } = {}) {
  const r = await reservaDoTenant(sb, tenantId, reservaId); if (!r) return { status: 404, erro: 'Reserva não encontrada.' };
  const token = r.link_token && !renovar ? r.link_token : novoToken();
  const linha = (await q(sb.from('viagem_reservas').update({ link_token: token, link_ativo: true, ...(renovar ? { link_aberto_em: null } : {}), atualizado_em: new Date().toISOString() }).eq('tenant_id', tenantId).eq('id', r.id).select()))[0];
  return { token, link: `#reserva?t=${token}`, reserva: linha, renovado: renovar || undefined };
}
async function desativarLink(sb, tenantId, reservaId) {
  const r = await reservaDoTenant(sb, tenantId, reservaId); if (!r) return { status: 404, erro: 'Reserva não encontrada.' };
  await q(sb.from('viagem_reservas').update({ link_ativo: false }).eq('tenant_id', tenantId).eq('id', r.id).select());
  return { ok: true, mensagem: 'Link desativado — quem tem o link não abre mais.' };
}

// ─── link da reserva (lado público) ─────────────────────────────────────────
async function porToken(sb, token) {
  if (!/^[a-f0-9]{48}$/.test(String(token || ''))) return null;
  const r = (await q(sb.from('viagem_reservas').select('*').eq('link_token', token)))[0];
  if (!r || r.link_ativo === false) return null;
  const v = (await q(sb.from('viagens').select('*').eq('tenant_id', r.tenant_id).eq('id', r.viagem_id)))[0];
  if (!v || ENCERRADAS.includes(v.status)) return null;
  return { r, v };
}
const passouSaida = (v) => !!v.saida_em && Date.now() > Date.parse(v.saida_em);
const faltaDe = (p, v) => [!p.documento && 'documento', !p.nascimento && 'nascimento', !p.telefone && 'telefone', v.foto_obrigatoria && !p.foto_path && 'foto'].filter(Boolean);

async function pagina(sb, token) {
  const a = await porToken(sb, token); if (!a) return { status: 404, erro: 'Link inválido ou desativado. Peça um novo à empresa da viagem.' };
  const { r, v } = a;
  const emp = (await q(sb.from('tenants').select('*').eq('id', r.tenant_id)).catch(() => []))[0] || {};
  const ps = (await q(sb.from('viagem_passageiros').select('*').eq('tenant_id', r.tenant_id).eq('reserva_id', r.id))).sort((x, y) => Number(x.id) - Number(y.id));
  const os = await q(sb.from('viagem_onibus').select('*').eq('tenant_id', r.tenant_id).eq('viagem_id', v.id)).catch(() => []);
  if (!r.link_aberto_em) await sb.from('viagem_reservas').update({ link_aberto_em: new Date().toISOString() }).eq('id', r.id).eq('tenant_id', r.tenant_id);
  const fotos = {}; for (const p of ps) if (p.foto_path) { try { fotos[p.id] = await D.linkArquivo(sb, p.foto_path); } catch { /* sem foto */ } }
  return {
    empresa: emp.nome_fantasia || emp.nome || 'Empresa', editavel: !passouSaida(v),
    viagem: { nome: v.nome || v.destino, numero: v.numero, origem: v.origem || v.local_saida || null, destino: v.destino || null, saida_em: v.saida_em || null, retorno_em: v.retorno_em || null, foto_obrigatoria: !!v.foto_obrigatoria },
    reserva: { codigo: r.codigo, responsavel: r.responsavel, enviada_em: r.dados_enviados_em || null },
    passageiros: ps.map((p) => {
      const o = os.find((x) => String(x.id) === String(p.onibus_id));
      return { id: p.id, nome: p.nome, documento: p.documento, documento_orgao: p.documento_orgao, nascimento: p.nascimento, telefone: p.telefone, emergencia_nome: p.emergencia_nome, emergencia_telefone: p.emergencia_telefone,
        tipo_sanguineo: p.tipo_sanguineo, plano_saude: !!p.plano_saude, plano_saude_nome: p.plano_saude_nome, plano_saude_numero: p.plano_saude_numero, seguro_viagem: !!p.seguro_viagem, seguro_nome: p.seguro_nome, seguro_apolice: p.seguro_apolice,
        assistencia: !!p.assistencia, obs: p.obs, foto_url: fotos[p.id] || null, poltrona: p.poltrona || null, onibus: o ? (o.nome || o.tipo_nome || `Veículo ${o.ordem || ''}`.trim()) : null, faltando: faltaDe(p, v) };
    }),
  };
}

async function passageiroDoLink(sb, token, pid) {
  const a = await porToken(sb, token); if (!a) return { erro: 'Link inválido ou desativado.', status: 404 };
  if (passouSaida(a.v)) return { erro: 'A viagem já saiu — os dados não podem mais ser alterados por aqui.', status: 409 };
  const p = (await q(sb.from('viagem_passageiros').select('*').eq('tenant_id', a.r.tenant_id).eq('reserva_id', a.r.id).eq('id', pid)))[0];
  if (!p) return { erro: 'Passageiro não encontrado nesta reserva.', status: 404 };
  return { ...a, p };
}

async function salvarPassageiro(sb, token, pid, b = {}) {
  const x = await passageiroDoLink(sb, token, pid); if (x.erro) return x;
  const nasc = dataISO(b.nascimento);
  if (b.nascimento && !nasc) return { status: 400, erro: 'Data de nascimento inválida.' };
  if (nasc && nasc > new Date().toISOString().slice(0, 10)) return { status: 400, erro: 'Data de nascimento no futuro.' };
  const d = { nome: txt(b.nome, 120) || x.p.nome, documento: txt(b.documento, 40), documento_orgao: txt(b.documento_orgao, 30), nascimento: nasc, telefone: txt(b.telefone, 30), emergencia_nome: txt(b.emergencia_nome, 120), emergencia_telefone: txt(b.emergencia_telefone, 30),
    tipo_sanguineo: TIPOS_SANGUE.includes(b.tipo_sanguineo) ? b.tipo_sanguineo : null, assistencia: !!b.assistencia, obs: txt(b.obs, 500),
    plano_saude: !!b.plano_saude, plano_saude_nome: b.plano_saude ? txt(b.plano_saude_nome, 80) : null, plano_saude_numero: b.plano_saude ? txt(b.plano_saude_numero, 40) : null,
    seguro_viagem: !!b.seguro_viagem, seguro_nome: b.seguro_viagem ? txt(b.seguro_nome, 80) : null, seguro_apolice: b.seguro_viagem ? txt(b.seguro_apolice, 40) : null,
    dados_pelo_link_em: new Date().toISOString(), atualizado_em: new Date().toISOString() };
  const novo = (await q(sb.from('viagem_passageiros').update(d).eq('tenant_id', x.r.tenant_id).eq('id', x.p.id).select()))[0];
  return { ok: true, faltando: faltaDe(novo, x.v) };
}

async function enviarFoto(sb, token, pid, b = {}) {
  const x = await passageiroDoLink(sb, token, pid); if (x.erro) return x;
  const m = String(b.imagem || '').match(/^data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)$/); if (!m) return { status: 400, erro: 'Envie uma foto (JPG ou PNG).' };
  const buf = Buffer.from(m[2], 'base64'); if (buf.length < 1500 || buf.length > 5 * 1024 * 1024) return { status: 400, erro: 'Foto de até 5 MB.' };
  const path = `turismo/${x.r.tenant_id}/${x.v.id}/passageiro-${x.p.id}-${Date.now()}.${m[1] === 'png' ? 'png' : 'jpg'}`;
  const { error } = await sb.storage.from('documentos').upload(path, buf, { contentType: `image/${m[1]}`, upsert: true });
  if (error) throw new Error(`Falha ao subir a foto: ${error.message}`);
  await q(sb.from('viagem_passageiros').update({ foto_path: path, dados_pelo_link_em: new Date().toISOString() }).eq('tenant_id', x.r.tenant_id).eq('id', x.p.id).select());
  return { ok: true };
}

async function concluir(sb, token) {
  const a = await porToken(sb, token); if (!a) return { status: 404, erro: 'Link inválido ou desativado.' };
  const ps = await q(sb.from('viagem_passageiros').select('*').eq('tenant_id', a.r.tenant_id).eq('reserva_id', a.r.id));
  const falta = ps.map((p) => ({ nome: p.nome, f: faltaDe(p, a.v) })).filter((x) => x.f.length);
  if (falta.length) return { status: 409, erro: `Ainda falta: ${falta.map((x) => `${x.nome} (${x.f.join(', ')})`).join('; ')}.`, faltando: falta };
  const primeira = !a.r.dados_enviados_em;
  await q(sb.from('viagem_reservas').update({ dados_enviados_em: new Date().toISOString() }).eq('tenant_id', a.r.tenant_id).eq('id', a.r.id).select());
  if (primeira) {
    try { await require('./notificacoes').avisarPerfis(sb, a.r.tenant_id, ['comercial', 'operacao', 'gestor'], { tipo: 'turismo_reserva', chave: `reserva:${a.r.id}:dados`, titulo: `🚌 ${a.r.codigo || 'Reserva'}: dados dos passageiros preenchidos`, texto: `${a.r.responsavel} preencheu os dados de ${ps.length} passageiro(s) da viagem ${a.v.nome || a.v.numero || ''}.`.trim(), link: { tela: 'turismo', id: a.v.id } }); } catch { /* aviso é extra */ }
  }
  return { ok: true, mensagem: 'Pronto! Os dados foram enviados para a empresa da viagem.' };
}

// ─── crachás ───────────────────────────────────────────────────────────────
async function crachas(sb, tenantId, viagemId) {
  const v = (await q(sb.from('viagens').select('*').eq('tenant_id', tenantId).eq('id', viagemId)))[0]; if (!v) return { status: 404, erro: 'Viagem não encontrada.' };
  const [ps, os, rs] = await Promise.all([q(sb.from('viagem_passageiros').select('*').eq('tenant_id', tenantId).eq('viagem_id', v.id)), q(sb.from('viagem_onibus').select('*').eq('tenant_id', tenantId).eq('viagem_id', v.id)), q(sb.from('viagem_reservas').select('*').eq('tenant_id', tenantId).eq('viagem_id', v.id))]);
  const emp = (await q(sb.from('tenants').select('*').eq('id', tenantId)).catch(() => []))[0] || {};
  const paradas = Array.isArray(v.paradas) ? v.paradas : [];
  const lista = [];
  for (const p of ps) {
    let qr = p.qr_token;
    if (!qr) { qr = crypto.randomBytes(12).toString('hex'); await sb.from('viagem_passageiros').update({ qr_token: qr }).eq('tenant_id', tenantId).eq('id', p.id); }
    const o = os.find((x) => String(x.id) === String(p.onibus_id)); const r = rs.find((x) => String(x.id) === String(p.reserva_id));
    const emb = p.embarque_parada_id ? paradas.find((x) => String(x.id) === String(p.embarque_parada_id)) : null;
    let foto = null; if (p.foto_path) { try { foto = await D.linkArquivo(sb, p.foto_path); } catch { /* sem foto */ } }
    lista.push({ id: p.id, nome: p.nome, qr, foto_url: foto, poltrona: p.poltrona || null, onibus_id: p.onibus_id || null, onibus: o ? (o.nome || o.tipo_nome || `Veículo ${o.ordem || ''}`.trim()) : null, onibus_ordem: o?.ordem ?? 99,
      embarque: emb ? (emb.nome || emb.local || 'Parada') : (v.origem || v.local_saida || 'Saída'), reserva: r?.codigo || null, reserva_id: p.reserva_id, responsavel: r?.responsavel || null,
      assistencia: !!p.assistencia, tipo_sanguineo: p.tipo_sanguineo || null, emergencia_telefone: p.emergencia_telefone || null, impresso_em: p.cracha_impresso_em || null, sem_foto: !!v.foto_obrigatoria && !p.foto_path });
  }
  return { viagem: { id: v.id, nome: v.nome || v.destino, numero: v.numero, destino: v.destino, saida_em: v.saida_em, retorno_em: v.retorno_em, foto_obrigatoria: !!v.foto_obrigatoria }, empresa: emp.nome_fantasia || emp.nome || '', crachas: lista };
}
async function marcarImpressos(sb, tenantId, viagemId, ids = []) {
  const l = (Array.isArray(ids) ? ids : []).map(String).filter((x) => /^\d+$/.test(x)).slice(0, 2000); if (!l.length) return { status: 400, erro: 'Nenhum crachá.' };
  const em = new Date().toISOString();
  const ok = await q(sb.from('viagem_passageiros').update({ cracha_impresso_em: em }).eq('tenant_id', tenantId).eq('viagem_id', viagemId).in('id', l).select());
  return { marcados: ok.length };
}

// ─── documentos do ônibus (terceiro) ────────────────────────────────────────
const TIPOS_DOC = { crlv: 'CRLV do veículo', cnh: 'CNH do motorista', outro: 'Outro documento' };
async function onibusDoTenant(sb, tenantId, id) { return (await q(sb.from('viagem_onibus').select('*').eq('tenant_id', tenantId).eq('id', id)))[0] || null; }
async function anexarDocumento(sb, tenantId, onibusId, b = {}) {
  const o = await onibusDoTenant(sb, tenantId, onibusId); if (!o) return { status: 404, erro: 'Veículo não encontrado.' };
  const tipo = TIPOS_DOC[b.tipo] ? b.tipo : null; if (!tipo) return { status: 400, erro: 'Escolha o tipo: CRLV, CNH ou outro.' };
  const validade = dataISO(b.validade); if (['crlv', 'cnh'].includes(tipo) && !validade) return { status: 400, erro: 'Informe a validade do documento.' };
  if (tipo === 'cnh' && !txt(b.motorista, 120)) return { status: 400, erro: 'Diga de qual motorista é a CNH.' };
  const mime = ['application/pdf', 'image/jpeg', 'image/png'].includes(b.mime) ? b.mime : null; if (!mime) return { status: 400, erro: 'Arquivo: PDF, JPG ou PNG.' };
  const buf = Buffer.from(String(b.base64 || ''), 'base64'); if (!buf.length || buf.length > 10 * 1024 * 1024) return { status: 400, erro: 'Arquivo de até 10 MB.' };
  const ext = mime === 'application/pdf' ? 'pdf' : mime === 'image/png' ? 'png' : 'jpg';
  const path = `turismo/${tenantId}/${o.viagem_id}/onibus-${o.id}-${tipo}-${Date.now()}.${ext}`;
  const { error } = await sb.storage.from('documentos').upload(path, buf, { contentType: mime, upsert: false }); if (error) throw new Error(`Falha ao subir: ${error.message}`);
  const doc = { id: crypto.randomBytes(5).toString('hex'), tipo, nome: txt(b.nome, 120) || TIPOS_DOC[tipo], path, mime, validade, motorista: tipo === 'cnh' ? txt(b.motorista, 120) : null, em: new Date().toISOString() };
  const docs = [...(Array.isArray(o.documentos) ? o.documentos : []), doc];
  await q(sb.from('viagem_onibus').update({ documentos: docs }).eq('tenant_id', tenantId).eq('id', o.id).select());
  return { documento: doc };
}
async function removerDocumento(sb, tenantId, onibusId, docId) {
  const o = await onibusDoTenant(sb, tenantId, onibusId); if (!o) return { status: 404, erro: 'Veículo não encontrado.' };
  const docs = (Array.isArray(o.documentos) ? o.documentos : []); if (!docs.some((d) => d.id === docId)) return { status: 404, erro: 'Documento não encontrado.' };
  await q(sb.from('viagem_onibus').update({ documentos: docs.filter((d) => d.id !== docId) }).eq('tenant_id', tenantId).eq('id', o.id).select());
  return { ok: true };
}
async function linkDocumento(sb, tenantId, onibusId, docId) {
  const o = await onibusDoTenant(sb, tenantId, onibusId); if (!o) return { status: 404, erro: 'Veículo não encontrado.' };
  const d = (o.documentos || []).find((x) => x.id === docId); if (!d) return { status: 404, erro: 'Documento não encontrado.' };
  return { url: await D.linkArquivo(sb, d.path), nome: d.nome, mime: d.mime };
}
/** situação dos documentos de um ônibus na data da saída: ok · vence_em_breve · vencido · faltando (terceiro sem CRLV / CNH) */
function situacaoDocs(o, saidaEm) {
  const ref = String(saidaEm || new Date().toISOString()).slice(0, 10); const docs = Array.isArray(o.documentos) ? o.documentos : [];
  const terceiro = !o.equipamento_id;
  const em30 = new Date(Date.parse(`${ref}T12:00:00Z`) + 30 * 864e5).toISOString().slice(0, 10);
  const itens = docs.map((d) => ({ ...d, situacao: !d.validade ? 'ok' : d.validade < ref ? 'vencido' : d.validade <= em30 ? 'vence_em_breve' : 'ok' }));
  const faltando = [];
  if (terceiro && (o.placa || o.equipamento_id) && !docs.some((d) => d.tipo === 'crlv')) faltando.push('CRLV do veículo');
  const motoristas = (o.motoristas || []).filter((m) => m && m.nome && !m.colaborador_id);
  for (const m of motoristas) if (!docs.some((d) => d.tipo === 'cnh' && String(d.motorista || '').toLowerCase() === String(m.nome).toLowerCase())) faltando.push(`CNH de ${m.nome}`);
  return { itens, faltando, vencidos: itens.filter((d) => d.situacao === 'vencido').length, terceiro };
}

// ─── T2.1: foto do passageiro pela equipe (lida da CNH ou enviada) ──────────
async function fotoInterna(sb, tenantId, pid, b = {}) {
  const p = (await q(sb.from('viagem_passageiros').select('*').eq('tenant_id', tenantId).eq('id', pid)))[0]; if (!p) return { status: 404, erro: 'Passageiro não encontrado.' };
  if (b.imagem === null) { await q(sb.from('viagem_passageiros').update({ foto_path: null }).eq('tenant_id', tenantId).eq('id', p.id).select()); return { ok: true, foto_url: null }; }
  const m = String(b.imagem || '').match(/^data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)$/); if (!m) return { status: 400, erro: 'Envie uma foto (JPG ou PNG).' };
  const buf = Buffer.from(m[2], 'base64'); if (buf.length < 1500 || buf.length > 5 * 1024 * 1024) return { status: 400, erro: 'Foto de até 5 MB.' };
  const path = `turismo/${tenantId}/${p.viagem_id}/passageiro-${p.id}-${Date.now()}.${m[1] === 'png' ? 'png' : 'jpg'}`;
  const { error } = await sb.storage.from('documentos').upload(path, buf, { contentType: `image/${m[1]}`, upsert: true });
  if (error) throw new Error(`Falha ao subir a foto: ${error.message}`);
  await q(sb.from('viagem_passageiros').update({ foto_path: path }).eq('tenant_id', tenantId).eq('id', p.id).select());
  return { ok: true, foto_url: await D.linkArquivo(sb, path).catch(() => null) };
}
async function fotoUrl(sb, tenantId, pid) {
  const p = (await q(sb.from('viagem_passageiros').select('*').eq('tenant_id', tenantId).eq('id', pid)))[0]; if (!p) return { status: 404, erro: 'Passageiro não encontrado.' };
  return { foto_url: p.foto_path ? await D.linkArquivo(sb, p.foto_path).catch(() => null) : null };
}

module.exports = { fotoInterna, fotoUrl, gerarLink, desativarLink, porToken, pagina, salvarPassageiro, enviarFoto, concluir, crachas, marcarImpressos, anexarDocumento, removerDocumento, linkDocumento, situacaoDocs, TIPOS_DOC };
