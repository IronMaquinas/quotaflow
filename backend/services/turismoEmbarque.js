// services/turismoEmbarque.js — etapa T3: 🚦 MODO EMBARQUE (lista por ponto, ✔ / ✖ ausente / ↔ mudança, QR do crachá)
//   IDA   → ponto "saida" (local de saída) e cada parada marcada como ponto de embarque, na ordem da viagem: quem EMBARCA em cada um.
//   VOLTA → "retorno" (saída do retorno, no destino): todos embarcam; depois cada ponto de desembarque, na ordem inversa, terminando na saída.
//           Desce onde: passageiro.desembarque_parada_id › o ponto em que embarcou na ida › a saída.
//   Cada marcação guarda quem, quando, por onde (QR ou lista) e o motivo (ausente / mudança). Refazer ou desfazer empilha no histórico.
//   Sem valores, sem dados de saúde além da ♿ assistência.
const D = require('./documentos');

async function q(p) { const { data, error } = await p; if (error) throw new Error(error.message); return data || []; }
const txt = (v, n) => { const s = String(v ?? '').trim(); return s ? s.slice(0, n) : null; };
const semTabela = (e) => /viagem_embarques|desembarque_parada_id/.test(String(e?.message || e));
const STATUS = { embarque: ['embarcou', 'ausente', 'mudou'], desembarque: ['desembarcou', 'mudou'] };

function pontos(v) {
  const emb = v.embarques_diferentes ? (v.paradas || []).filter((p) => p.embarque) : [];
  const saida = { id: 'saida', nome: v.local_saida || v.origem || 'Saída' };
  return {
    ida: [saida, ...emb.map((p) => ({ id: String(p.id), nome: p.nome, lat: p.lat, lng: p.lng }))].map((p) => ({ ...p, etapa: 'embarque' })),
    volta: [{ id: 'retorno', nome: `Retorno — ${v.destino || 'destino'}`, etapa: 'embarque' },
      ...[...emb].reverse().map((p) => ({ id: String(p.id), nome: p.nome, lat: p.lat, lng: p.lng, etapa: 'desembarque' })), { ...saida, etapa: 'desembarque' }],
  };
}
const validos = (v) => new Set(['saida', ...(v.embarques_diferentes ? (v.paradas || []).filter((p) => p.embarque).map((p) => String(p.id)) : [])]);
const pontoIda = (v, p) => (p.embarque_parada_id && validos(v).has(String(p.embarque_parada_id)) ? String(p.embarque_parada_id) : 'saida');
const pontoDesce = (v, p) => (p.desembarque_parada_id && validos(v).has(String(p.desembarque_parada_id)) ? String(p.desembarque_parada_id) : pontoIda(v, p));
/** ponto esperado do passageiro no trecho/etapa */
const esperado = (v, p, trecho, etapa) => (trecho === 'ida' ? pontoIda(v, p) : etapa === 'embarque' ? 'retorno' : pontoDesce(v, p));
/** valor gravado para a escolha do desembarque da volta: null = mesmo ponto do embarque */
function desembarqueDe(v, id) { if (id == null || id === '') return null; const k = String(id); return validos(v).has(k) ? k : null; }

async function carregar(sb, tenantId, viagemId) {
  const v = (await q(sb.from('viagens').select('*').eq('tenant_id', tenantId).eq('id', viagemId)))[0]; if (!v) return { status: 404, erro: 'Viagem não encontrada.' };
  const [os, rs, ps] = await Promise.all([q(sb.from('viagem_onibus').select('*').eq('tenant_id', tenantId).eq('viagem_id', v.id)), q(sb.from('viagem_reservas').select('*').eq('tenant_id', tenantId).eq('viagem_id', v.id)), q(sb.from('viagem_passageiros').select('*').eq('tenant_id', tenantId).eq('viagem_id', v.id))]);
  let regs; try { regs = await q(sb.from('viagem_embarques').select('*').eq('tenant_id', tenantId).eq('viagem_id', v.id)); } catch (e) { if (semTabela(e)) return { status: 409, erro: 'Rode a migration 141 antes (Modo Embarque).' }; throw e; }
  return { v, os, rs, ps, regs };
}
const nomeOnibus = (os, id) => { const o = os.find((x) => String(x.id) === String(id)); return o ? o.nome || o.tipo_nome || `Ônibus ${o.ordem || ''}`.trim() : null; };
const idade = (n) => { if (!n) return null; const d = new Date(`${n}T12:00:00Z`); const h = new Date(); let a = h.getFullYear() - d.getUTCFullYear(); const m = h.getMonth() - d.getUTCMonth(); if (m < 0 || (m === 0 && h.getDate() < d.getUTCDate())) a--; return a; };

/** quadro do trecho: pontos com contagem + passageiros com o ponto esperado e a marcação */
async function quadro(sb, tenantId, viagemId, { trecho = 'ida', onibus_id = null, onibus_ids = null } = {}) { // T4: onibus_ids = só os ônibus da empresa parceira
  if (!['ida', 'volta'].includes(trecho)) return { status: 400, erro: 'Trecho inválido.' };
  const c = await carregar(sb, tenantId, viagemId); if (c.erro) return c; const { v, os, rs, ps, regs } = c;
  const perm = onibus_ids ? new Set(onibus_ids.map(String)) : null; if (perm && onibus_id && !perm.has(String(onibus_id))) return { status: 404, erro: 'Ônibus não encontrado.' };
  const lista = ps.filter((p) => (!perm || perm.has(String(p.onibus_id))) && (!onibus_id || String(p.onibus_id) === String(onibus_id)));
  const reg = (p, etapa) => regs.find((r) => String(r.passageiro_id) === String(p.id) && r.trecho === trecho && r.etapa === etapa) || null;
  const limpa = (r) => (r && r.status ? { status: r.status, ponto_real_id: r.ponto_real_id, motivo: r.motivo, via: r.via, por: r.usuario_nome, em: r.em, refeito: (r.historico || []).length } : null);
  const passageiros = lista.map((p) => { const r = rs.find((x) => String(x.id) === String(p.reserva_id)); const id2 = idade(p.nascimento);
    return { id: p.id, nome: p.nome, poltrona: p.poltrona, onibus_id: p.onibus_id, onibus: nomeOnibus(os, p.onibus_id), reserva: r?.codigo || null, responsavel: r?.responsavel || null,
      telefone: p.telefone || r?.telefone || null, assistencia: !!p.assistencia, menor: id2 != null && id2 < 18, tem_foto: !!p.foto_path,
      embarque: { ponto: esperado(v, p, trecho, 'embarque'), registro: limpa(reg(p, 'embarque')) },
      desembarque: trecho === 'volta' ? { ponto: esperado(v, p, trecho, 'desembarque'), registro: limpa(reg(p, 'desembarque')) } : null }; })
    .sort((a, b) => String(a.onibus || '').localeCompare(String(b.onibus || ''), 'pt-BR') || String(a.poltrona || '').localeCompare(String(b.poltrona || ''), 'pt-BR', { numeric: true }) || a.nome.localeCompare(b.nome, 'pt-BR'));
  const pts = pontos(v)[trecho].map((pt) => {
    const daqui = passageiros.filter((p) => p[pt.etapa]?.ponto === pt.id); const reg2 = (p) => p[pt.etapa].registro;
    const vieram = passageiros.filter((p) => p[pt.etapa]?.registro?.status === 'mudou' && p[pt.etapa].registro.ponto_real_id === pt.id && p[pt.etapa].ponto !== pt.id).length;
    return { ...pt, esperados: daqui.length, ok: daqui.filter((p) => ['embarcou', 'desembarcou'].includes(reg2(p)?.status)).length, ausentes: daqui.filter((p) => reg2(p)?.status === 'ausente').length,
      mudaram: daqui.filter((p) => reg2(p)?.status === 'mudou').length, vieram, faltam: daqui.filter((p) => !reg2(p)).length };
  }).filter((pt) => pt.esperados || pt.vieram || pt.id === 'saida' || pt.id === 'retorno');
  return { viagem: { id: v.id, nome: v.nome, origem: v.origem, destino: v.destino, saida_em: v.saida_em, retorno_em: v.retorno_em, status: v.status },
    trecho, onibus: os.filter((o) => !perm || perm.has(String(o.id))).sort((a, b) => (a.ordem || 0) - (b.ordem || 0)).map((o) => ({ id: o.id, nome: nomeOnibus(os, o.id) })), pontos: pts, passageiros };
}

/** marca ✔ / ✖ / ↔ (status null = desfazer). Por passageiro_id ou pelo QR do crachá ("QF:<token>"). */
async function marcar(sb, tenantId, quem, viagemId, b = {}, { onibus_ids = null } = {}) { // T4: parceira só marca os passageiros dos ônibus dela
  const trecho = b.trecho; const etapa = b.etapa || 'embarque';
  if (!['ida', 'volta'].includes(trecho) || !STATUS[etapa] || (trecho === 'ida' && etapa === 'desembarque')) return { status: 400, erro: 'Trecho/etapa inválidos.' };
  const c = await carregar(sb, tenantId, viagemId); if (c.erro) return c; const { v, os, ps, regs } = c;
  if (['cancelada'].includes(v.status)) return { status: 409, erro: 'Viagem cancelada.' };
  let p;
  if (b.qr != null) {
    const tk = String(b.qr).trim().replace(/^QF:/i, '');
    if (!/^[A-Za-z0-9_-]{8,80}$/.test(tk)) return { status: 400, erro: 'QR não é de um crachá do QuotaFlow.' };
    p = ps.find((x) => x.qr_token === tk);
    if (p && onibus_ids && !onibus_ids.map(String).includes(String(p.onibus_id))) return { status: 404, erro: 'Crachá não é do seu ônibus.' };
    if (!p && onibus_ids) return { status: 404, erro: 'Crachá não encontrado nesta viagem.' };
    if (!p) { const outro = (await q(sb.from('viagem_passageiros').select('*').eq('tenant_id', tenantId).eq('qr_token', tk)))[0]; return outro ? { status: 409, erro: `Crachá de outra viagem (${outro.nome}).` } : { status: 404, erro: 'Crachá não encontrado — foi reimpresso? Marque pela lista.' }; }
  } else p = ps.find((x) => String(x.id) === String(b.passageiro_id) && (!onibus_ids || onibus_ids.map(String).includes(String(x.onibus_id))));
  if (!p) return { status: 404, erro: 'Passageiro não encontrado nesta viagem.' };
  const status = b.status === undefined && b.qr != null ? (etapa === 'embarque' ? 'embarcou' : 'desembarcou') : b.status || null;
  if (status && !STATUS[etapa].includes(status)) return { status: 400, erro: 'Situação inválida.' };
  const motivo = txt(b.motivo, 300);
  if (['ausente', 'mudou'].includes(status) && (!motivo || motivo.length < 3)) return { status: 400, erro: 'Informe o motivo.' };
  const ponto = esperado(v, p, trecho, etapa);
  const todos = pontos(v)[trecho].filter((x) => x.etapa === etapa).map((x) => x.id);
  let real = status === 'mudou' ? txt(b.ponto_real_id, 40) : null; if (real && !todos.includes(real)) return { status: 400, erro: 'Ponto inválido.' };
  if (status === 'mudou' && real === ponto) real = null;
  const ant = regs.find((r) => String(r.passageiro_id) === String(p.id) && r.trecho === trecho && r.etapa === etapa);
  const ob = nomeOnibus(os, p.onibus_id); const avisos = [];
  if (b.onibus_id && String(b.onibus_id) !== String(p.onibus_id)) avisos.push(`${p.nome} é do ${ob || 'outro ônibus / sem ônibus'}.`);
  if (b.ponto_atual && b.ponto_atual !== ponto && status && status !== 'mudou') avisos.push(`O ponto previsto de ${p.nome} é ${pontos(v)[trecho].find((x) => x.id === ponto && x.etapa === etapa)?.nome || ponto}.`);
  const base = { passageiro: { id: p.id, nome: p.nome, poltrona: p.poltrona, onibus: ob, foto_url: p.foto_path ? await D.linkArquivo(sb, p.foto_path).catch(() => null) : null }, avisos };
  if (ant && ant.status === status && (ant.motivo || null) === motivo && (ant.ponto_real_id || null) === real) return { ...base, ja: true, registro: ant };
  const agora = new Date().toISOString();
  const dados = { status, ponto_id: ponto, ponto_real_id: real, motivo: status && status !== 'embarcou' && status !== 'desembarcou' ? motivo : null, via: b.qr != null ? 'qr' : 'lista',
    usuario_id: quem?.id != null ? String(quem.id) : null, usuario_nome: quem?.nome || null, em: agora, onibus_id: p.onibus_id || null };
  let registro;
  if (ant) {
    const historico = [...(ant.historico || []), { status: ant.status, motivo: ant.motivo, ponto_real_id: ant.ponto_real_id, via: ant.via, por: ant.usuario_nome, em: ant.em }].slice(-30);
    registro = (await q(sb.from('viagem_embarques').update({ ...dados, historico }).eq('tenant_id', tenantId).eq('id', ant.id).select()))[0];
  } else {
    if (!status) return { ...base, ja: true, registro: null };
    registro = (await q(sb.from('viagem_embarques').insert([{ ...dados, tenant_id: tenantId, viagem_id: v.id, passageiro_id: p.id, trecho, etapa, historico: [], criado_em: agora }]).select()))[0];
  }
  return { ...base, registro };
}

/** histórico de um passageiro (para o "quem marcou e quando") */
async function historico(sb, tenantId, viagemId, pid) {
  const c = await carregar(sb, tenantId, viagemId); if (c.erro) return c;
  if (!c.ps.some((p) => String(p.id) === String(pid))) return { status: 404, erro: 'Passageiro não encontrado nesta viagem.' };
  return { registros: c.regs.filter((r) => String(r.passageiro_id) === String(pid)).map((r) => ({ trecho: r.trecho, etapa: r.etapa, status: r.status, ponto_real_id: r.ponto_real_id, motivo: r.motivo, via: r.via, por: r.usuario_nome, em: r.em, historico: r.historico || [] })) };
}

module.exports = { pontos, quadro, marcar, historico, desembarqueDe, esperado };
