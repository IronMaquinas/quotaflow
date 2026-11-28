// backend/services/contratosLocacao.js — etapa 14b.3
//
// 📑 Contratos de locação + perfil "Locatário" (decidido com o Marcony, 22/10/2026):
//   • contrato CL-AAAA-NNNN: cliente, obra, contato, início, fim previsto. Dentro dele, os equipamentos locados
//     (equipamento_locacoes.contrato_id — a locação de cada equipamento continua sendo a da 14b.2).
//   • a empresa cria o ACESSO do locatário (nome, e-mail, senha temporária) → usuário com perfil só "locatario",
//     ligado a um ou mais contratos (locacao_contrato_usuarios). Não conta na cobrança.
//   • o locatário só vê os contratos ATIVOS ligados a ELE: equipamentos, rotinas, inspecionar, histórico.
//     SEGURANÇA: tudo do locatário passa por escopoLocatario(usuarioId) — nunca por id de contrato vindo da tela.
//   • encerrar o contrato encerra as locações que ainda estão abertas e devolve os acessos que ficaram sem contrato
//     ativo (a tela oferece pausar).
// Regras do backend: sem DB.raw; ids com String(); filtros sem null.

const bcrypt = require('bcryptjs');
const R = require('./rotinasInspecao');
const I = require('./inspecoes');
const CL = require('./clientes'); // 14b.3.1: cliente cadastrado (um por CNPJ/CPF)
const CM = require('./contratoModelos'); // 14d: aceite do contrato emitido

async function q(p) { const { data, error } = await p; if (error) throw new Error(error.message); return data || []; }
const texto = (v, max) => (v == null || String(v).trim() === '' ? null : String(v).trim().slice(0, max));
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const hojeBR = R.hojeBR;

async function perfisDe(supabase, u) {
  const p = (await q(supabase.from('usuario_perfis').select('*').eq('usuario_id', u.id)).catch(() => [])).map((x) => x.perfil_codigo);
  return p.length ? p : [u.perfil].filter(Boolean);
}
const soLocatario = (perfis) => perfis.length > 0 && perfis.every((p) => p === 'locatario');

async function proximoNumero(supabase, tenantId, tipo = 'locacao') {
  const pre = `${tipo === 'armazenagem' ? 'CA' : 'CL'}-${hojeBR().slice(0, 4)}-`; // 18zb: armazenagem tem numeração própria
  const l = (await q(supabase.from('locacao_contratos').select('*').eq('tenant_id', tenantId))).filter((c) => String(c.numero || '').startsWith(pre));
  const max = l.reduce((mx, c) => Math.max(mx, Number(String(c.numero).slice(pre.length)) || 0), 0);
  return `${pre}${String(max + 1).padStart(4, '0')}`;
}

function validar(body, parcial = false) {
  const out = {}; const tem = (k) => body[k] !== undefined;
  if (!parcial || tem('cliente')) { const c = texto(body.cliente, 160); if (!c) return { erro: 'Informe o cliente' }; out.cliente = c; }
  for (const [k, n] of [['cliente_doc', 20], ['local', 200], ['contato_nome', 120], ['contato_telefone', 30], ['obs', 1000]]) if (tem(k)) out[k] = texto(body[k], n);
  if (tem('contato_email')) { const e = texto(body.contato_email, 160); if (e && !EMAIL.test(e)) return { erro: 'E-mail do contato inválido' }; out.contato_email = e; }
  if (!parcial || tem('inicio')) { if (!DATA.test(String(body.inicio || ''))) return { erro: 'Informe a data de início' }; out.inicio = body.inicio; }
  if (tem('fim_previsto')) { if (body.fim_previsto && !DATA.test(String(body.fim_previsto))) return { erro: 'Fim previsto inválido' }; out.fim_previsto = body.fim_previsto || null; }
  if (out.inicio && out.fim_previsto && out.fim_previsto < out.inicio) return { erro: 'O fim previsto é antes do início' };
  // 18d: 📏 medição — ciclo (dia 1–28; vazio = mês do calendário) e os toggles do locatário
  if (tem('medicao_dia_inicio')) { const d = body.medicao_dia_inicio === '' || body.medicao_dia_inicio == null ? null : Number(body.medicao_dia_inicio); if (d != null && !(Number.isInteger(d) && d >= 1 && d <= 28)) return { erro: 'Início do ciclo de medição: um dia de 1 a 28 (ou marque "Mês do calendário")' }; out.medicao_dia_inicio = d === 1 ? null : d; }
  for (const k of ['checklist_locatario', 'medicao_locatario', 'medicao_auto']) if (tem(k)) out[k] = body[k] === true; // 18zc: medicao_auto
  if (tem('medicao_auto_dias')) { const d = body.medicao_auto_dias === '' || body.medicao_auto_dias == null ? 1 : Number(body.medicao_auto_dias); if (!(Number.isInteger(d) && d >= 1 && d <= 10)) return { erro: 'Envio automático: de 1 a 10 dias depois do fim do ciclo' }; out.medicao_auto_dias = d; }
  if (tem('medicao_vencimento_dia')) { const d = body.medicao_vencimento_dia === '' || body.medicao_vencimento_dia == null ? null : Number(body.medicao_vencimento_dia); if (d != null && !(Number.isInteger(d) && d >= 1 && d <= 31)) return { erro: 'Dia de vencimento: de 1 a 31' }; out.medicao_vencimento_dia = d; } // 18d.2
  // 18za: 📦 guarda no pátio cobrada pelo contrato — preço por m² (ao mês ou ao dia) e mínimo contratado (m²/mês)
  const numBR = (v) => { let s = String(v).trim(); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); return Number(s); };
  if (tem('arm_unidade')) { if (!['m2_mes', 'm2_dia'].includes(body.arm_unidade)) return { erro: 'Unidade da guarda: por m² ao mês ou por m² ao dia' }; out.arm_unidade = body.arm_unidade; }
  if (tem('arm_preco')) { const n = body.arm_preco === '' || body.arm_preco == null ? null : numBR(body.arm_preco); if (n != null && !(Number.isFinite(n) && n > 0)) return { erro: 'Preço do m² inválido' }; out.arm_preco = n; }
  if (tem('arm_minimo_m2')) { const n = body.arm_minimo_m2 === '' || body.arm_minimo_m2 == null ? null : numBR(body.arm_minimo_m2); if (n != null && !(Number.isFinite(n) && n > 0)) return { erro: 'Mínimo contratado (m²) inválido' }; out.arm_minimo_m2 = n; }
  if (tem('arm_area_max_m2')) { const n = body.arm_area_max_m2 === '' || body.arm_area_max_m2 == null ? null : numBR(body.arm_area_max_m2); if (n != null && !(Number.isFinite(n) && n > 0)) return { erro: 'Área máxima contratada (m²) inválida' }; out.arm_area_max_m2 = n; }
  { const mn = out.arm_minimo_m2 !== undefined ? out.arm_minimo_m2 : body._arm_min_atual; const mx = out.arm_area_max_m2 !== undefined ? out.arm_area_max_m2 : body._arm_max_atual; if (mn != null && mx != null && Number(mn) > Number(mx)) return { erro: 'A área mínima é maior que a máxima' }; }
  return { dados: out };
}

// ─── visão da empresa (admin, gestor, operação) ─────────────────────────────
async function montar(supabase, tenantId, contratos, { comAcessos = true } = {}) {
  if (!contratos.length) return [];
  const [locs, vinc, usuarios, painel] = await Promise.all([
    q(supabase.from('equipamento_locacoes').select('*').eq('tenant_id', tenantId)),
    comAcessos ? q(supabase.from('locacao_contrato_usuarios').select('*').eq('tenant_id', tenantId)) : [],
    comAcessos ? q(supabase.from('usuarios').select('*').eq('tenant_id', tenantId)) : [],
    R.painel(supabase, tenantId),
  ]);
  // 18zc.5: quantas medições e ocorrências cada contrato tem — os links da ficha só aparecem quando há algo
  const [meds, ocs] = await Promise.all([q(supabase.from('locacao_medicoes').select('*').eq('tenant_id', tenantId)).catch(() => []), q(supabase.from('ocorrencias').select('*').eq('tenant_id', tenantId)).catch(() => [])]);
  const equips = new Map((await q(supabase.from('equipamentos').select('*').eq('tenant_id', tenantId))).map((e) => [String(e.id), e]));
  return contratos.map((c) => {
    const minhas = locs.filter((l) => String(l.contrato_id) === String(c.id));
    const equipamentos = minhas.map((l) => { const e = equips.get(String(l.equipamento_id)) || {}; const pe = painel[String(l.equipamento_id)] || {};
      return { locacao_id: l.id, equipamento_id: l.equipamento_id, tag: e.tag, nome: e.nome, ativa: l.status === 'ativa', inicio: l.inicio, fim_previsto: l.fim_previsto || null, fim_real: l.fim_real,
        entrega_inspecao_id: l.entrega_inspecao_id, devolucao_inspecao_id: l.devolucao_inspecao_id, valor_mensal: l.valor_mensal ?? null,
        medicao_unidade: l.medicao_unidade || null, medicao_qtd: l.medicao_qtd ?? null, medicao_valor: l.medicao_valor ?? null, // 18d: escopo bloqueado: l.status === 'ativa' && !!e.bloqueado,
        rotinas: l.status === 'ativa' ? (pe.rotinas || []).filter((r) => !r.locacao_id || String(r.locacao_id) === String(l.id)) : [] }; })
      .sort((a, b) => (b.ativa - a.ativa) || String(a.tag).localeCompare(String(b.tag)));
    const acessos = vinc.filter((v) => String(v.contrato_id) === String(c.id)).map((v) => { const u = usuarios.find((x) => String(x.id) === String(v.usuario_id)); return u ? { usuario_id: u.id, nome: u.nome, email: u.email, ativo: !!u.ativo } : null; }).filter(Boolean);
    const rot = equipamentos.flatMap((e) => e.rotinas);
    const mm = meds.filter((m) => String(m.contrato_id) === String(c.id)); const oo = ocs.filter((o) => String(o.contrato_id) === String(c.id));
    return { ...c, n_medicoes: mm.length, medicoes_pendentes: mm.filter((m) => ['aberta', 'enviada', 'devolvida'].includes(m.status)).length, n_ocorrencias: oo.length, ocorrencias_abertas: oo.filter((o) => o.status !== 'encerrada').length,
      fase: CM.fase(c), equipamentos, acessos, ativos: equipamentos.filter((e) => e.ativa).length, atrasadas: rot.filter((r) => r.estado === 'atrasada').length };
  });
}
async function listar(supabase, tenantId) {
  const cs = (await q(supabase.from('locacao_contratos').select('*').eq('tenant_id', tenantId))).sort((a, b) => (a.status === 'ativo' ? 0 : 1) - (b.status === 'ativo' ? 0 : 1) || String(b.numero).localeCompare(String(a.numero)));
  return montar(supabase, tenantId, cs);
}
async function doTenant(supabase, tenantId, id) {
  return /^\d+$/.test(String(id)) ? (await q(supabase.from('locacao_contratos').select('*').eq('tenant_id', tenantId).eq('id', id)))[0] || null : null;
}
async function criar(supabase, tenantId, quem, body = {}) {
  // 14b.3.1: o contrato aponta para o cadastro do cliente — existente (cliente_id) ou criado agora (reaproveita pelo CNPJ/CPF)
  let cli = null;
  try { const r = await CL.resolverParaContrato(supabase, tenantId, body); if (r.erro) return r; cli = r.cliente; }
  catch (e) { if (!/clientes|does not exist|schema cache/.test(String(e.message))) throw e; } // sem a 044: segue só com o nome
  if (cli) body = { ...body, cliente: cli.nome, cliente_doc: cli.documento || body.cliente_doc || null, contato_nome: body.contato_nome ?? cli.contato_nome, contato_email: body.contato_email ?? cli.contato_email, contato_telefone: body.contato_telefone ?? cli.contato_telefone };
  const tipo = body.tipo === 'armazenagem' ? 'armazenagem' : 'locacao'; // 18zb
  const v = validar(body); if (v.erro) return { status: 400, erro: v.erro };
  if (cli) v.dados.cliente_id = cli.id;
  if (tipo === 'armazenagem') v.dados.tipo = 'armazenagem';
  for (let t = 0; t < 5; t++) {
    const numero = await proximoNumero(supabase, tenantId, tipo);
    const { data, error } = await supabase.from('locacao_contratos').insert([{ ...v.dados, tenant_id: tenantId, numero, status: 'ativo', criado_por_nome: quem.usuarioNome || null }]).select();
    if (!error) return { contrato: data[0] };
    if (/tipo/.test(error.message) && tipo === 'armazenagem') return { status: 409, erro: 'Falta rodar a migration 086 no Supabase (contrato de armazenagem).' };
    if (!/locacao_contratos_numero_unico|duplicate/.test(error.message)) throw new Error(error.message);
  }
  throw new Error('Não foi possível numerar o contrato — tente de novo');
}
async function editar(supabase, tenantId, id, body = {}) {
  const c = await doTenant(supabase, tenantId, id); if (!c) return { status: 404, erro: 'Contrato não encontrado' };
  const v = validar({ inicio: c.inicio, ...body, _arm_min_atual: c.arm_minimo_m2, _arm_max_atual: c.arm_area_max_m2 }, true); if (v.erro) return { status: 400, erro: v.erro };
  if (v.dados.medicao_auto === true && !c.medicao_auto) v.dados.medicao_auto_desde = hojeBR(); // 18zc: só ciclos que terminam a partir de hoje
  if (v.dados.medicao_auto === false) v.dados.medicao_auto_desde = null;
  const { data, error } = await supabase.from('locacao_contratos').update(v.dados).eq('id', c.id).eq('tenant_id', tenantId).select();
  if (error) { if (/medicao_auto/.test(error.message)) return { status: 409, erro: 'Falta rodar a migration 087 no Supabase (envio automático da medição).' };
    if (/arm_|tipo/.test(error.message)) return { status: 409, erro: 'Falta rodar as migrations 085 e 086 no Supabase (contrato de armazenagem).' }; throw new Error(error.message); }
  // 18d: mudou "Checklist pelo locatário" → as rotinas das locações ativas do contrato passam para quem faz agora
  if (v.dados.checklist_locatario !== undefined && v.dados.checklist_locatario !== !!c.checklist_locatario) {
    const ativas = (await q(supabase.from('equipamento_locacoes').select('*').eq('tenant_id', tenantId).eq('contrato_id', c.id))).filter((l) => l.status === 'ativa');
    for (const l of ativas) await supabase.from('equipamento_rotinas').update({ responsavel: v.dados.checklist_locatario ? 'locatario' : 'empresa' }).eq('tenant_id', tenantId).eq('locacao_id', l.id);
  }
  // 14d.6: equipamentos que seguiam o fim previsto do contrato acompanham a nova data (os que têm data própria ficam como estão)
  if (v.dados.fim_previsto !== undefined && String(v.dados.fim_previsto || '') !== String(c.fim_previsto || '')) {
    const locs = await q(supabase.from('equipamento_locacoes').select('*').eq('tenant_id', tenantId).eq('contrato_id', c.id));
    for (const l of locs.filter((x) => x.status === 'ativa' && String(x.fim_previsto || '') === String(c.fim_previsto || ''))) {
      await supabase.from('equipamento_locacoes').update({ fim_previsto: v.dados.fim_previsto || null }).eq('id', l.id).eq('tenant_id', tenantId);
    }
  }
  return { contrato: data[0] };
}
async function adicionarEquipamento(supabase, tenantId, quem, id, body = {}) {
  const c = await doTenant(supabase, tenantId, id); if (!c || c.status !== 'ativo') return { status: 400, erro: 'Contrato não encontrado ou encerrado' };
  if (c.tipo === 'armazenagem') return { status: 409, erro: 'Contrato de armazenagem (CA) não tem equipamentos locados — os equipamentos do cliente entram pelo 📦 pátio' };
  const rotina = body.rotina ? { ...body.rotina, responsavel: c.checklist_locatario === false ? 'empresa' : 'locatario' } : null; // 18d: toggle "Checklist pelo locatário" (sem a 062 = locatário, como antes)
  const r = await R.locar(supabase, tenantId, quem, body.equipamento_id, { contrato_id: c.id, inicio: body.inicio || hojeBR(), fim_previsto: body.fim_previsto || null, local: body.local, rotina });
  if (!r.erro && (body.medicao_unidade || body.medicao_qtd != null)) { const l = (await q(supabase.from('equipamento_locacoes').select('*').eq('tenant_id', tenantId).eq('contrato_id', c.id).eq('equipamento_id', body.equipamento_id))).find((x) => x.status === 'ativa'); if (l) { const e = await escopoEquipamento(supabase, tenantId, c.id, body.equipamento_id, body); if (e.erro) return e; } }
  return r; // 14d.6: término previsto por equipamento (vazio = o do contrato)
}
/** 14d.3: tirar o equipamento do contrato SEM devolução (lançado por engano / cliente desistiu antes de sair).
 *  Só se a locação ainda não tem nenhuma inspeção — depois disso, o caminho é 🏠 Devolver (fica no histórico). */
async function cancelarEquipamento(supabase, tenantId, id, equipId) {
  const c = await doTenant(supabase, tenantId, id); if (!c) return { status: 404, erro: 'Contrato não encontrado' };
  const l = (await q(supabase.from('equipamento_locacoes').select('*').eq('tenant_id', tenantId).eq('contrato_id', c.id).eq('equipamento_id', equipId))).find((x) => x.status === 'ativa');
  if (!l) return { status: 400, erro: 'Este equipamento não está locado neste contrato' };
  const ins = (await q(supabase.from('inspecoes').select('*').eq('tenant_id', tenantId).eq('equipamento_id', equipId))).filter((i) => String(i.locacao_id) === String(l.id));
  if (ins.length || l.entrega_inspecao_id) return { status: 409, erro: 'O equipamento já tem inspeção nesta locação — use 🏠 Devolver (fica registrado no histórico)' };
  await supabase.from('equipamento_rotinas').update({ ativo: false }).eq('tenant_id', tenantId).eq('locacao_id', l.id);
  const { error } = await supabase.from('equipamento_locacoes').delete().eq('id', l.id).eq('tenant_id', tenantId);
  if (error) throw new Error(error.message);
  const e = (await q(supabase.from('equipamentos').select('*').eq('tenant_id', tenantId).eq('id', equipId)))[0];
  if (e && String(e.locacao_id) === String(l.id)) { const { error: eu } = await supabase.from('equipamentos').update({ situacao: 'base', locacao_id: null }).eq('id', e.id).eq('tenant_id', tenantId); if (eu) throw new Error(eu.message); }
  return { ok: true };
}
/** 18d: 📏 escopo da medição do equipamento no contrato — { medicao_unidade: hora|dia|fixo|'', medicao_qtd, medicao_valor } */
async function escopoEquipamento(supabase, tenantId, id, equipId, body = {}) {
  const c = await doTenant(supabase, tenantId, id); if (!c) return { status: 404, erro: 'Contrato não encontrado' };
  const l = (await q(supabase.from('equipamento_locacoes').select('*').eq('tenant_id', tenantId).eq('contrato_id', c.id).eq('equipamento_id', equipId))).find((x) => x.status === 'ativa');
  if (!l) return { status: 400, erro: 'Este equipamento não está locado neste contrato' };
  const un = body.medicao_unidade || null; if (un && !['hora', 'dia', 'fixo'].includes(un)) return { status: 400, erro: 'Unidade: hora, dia ou valor fixo mensal' };
  const num = (v) => (v === '' || v == null ? null : Number(String(v).replace(',', '.')));
  const qtd = un === 'fixo' ? 1 : num(body.medicao_qtd); const val = un === 'fixo' ? null : num(body.medicao_valor); // 18d.1: fixo usa o valor mensal do contrato (sem digitar de novo)
  if (un && un !== 'fixo' && !(qtd > 0)) return { status: 400, erro: 'Informe a quantidade programada por ciclo (ex.: 200 h, 22 dias)' };
  if (val != null && !(val >= 0)) return { status: 400, erro: 'Valor unitário inválido' };
  const { error } = await supabase.from('equipamento_locacoes').update({ medicao_unidade: un, medicao_qtd: un ? qtd : null, medicao_valor: val }).eq('id', l.id).eq('tenant_id', tenantId);
  if (error) { if (/medicao_/.test(error.message)) return { status: 409, erro: 'Rode a migration 062 antes (medição da locação)' }; throw new Error(error.message); }
  return { ok: true };
}
/** 14d.3: mudar a data de saída do equipamento (cliente adiou/antecipou) · 14d.6: e o término previsto ({ inicio, fim_previsto }) */
async function alterarInicioEquipamento(supabase, tenantId, id, equipId, body = {}) {
  const c = await doTenant(supabase, tenantId, id); if (!c || c.status !== 'ativo') return { status: 404, erro: 'Contrato não encontrado ou encerrado' };
  const { inicio } = body; const temFim = body.fim_previsto !== undefined; const fim = body.fim_previsto || null;
  if (!DATA.test(String(inicio || ''))) return { status: 400, erro: 'Data inválida' };
  if (fim && !DATA.test(String(fim))) return { status: 400, erro: 'Término previsto inválido' };
  if (fim && fim < inicio) return { status: 400, erro: 'O término previsto é antes da saída' };
  const l = (await q(supabase.from('equipamento_locacoes').select('*').eq('tenant_id', tenantId).eq('contrato_id', c.id).eq('equipamento_id', equipId))).find((x) => x.status === 'ativa');
  if (!l) return { status: 400, erro: 'Este equipamento não está locado neste contrato' };
  const { error } = await supabase.from('equipamento_locacoes').update(temFim ? { inicio, fim_previsto: fim } : { inicio }).eq('id', l.id).eq('tenant_id', tenantId);
  if (error) throw new Error(error.message);
  return { ok: true };
}
async function devolverEquipamento(supabase, tenantId, quem, id, equipId, body = {}) {
  const c = await doTenant(supabase, tenantId, id); if (!c) return { status: 404, erro: 'Contrato não encontrado' };
  const l = (await q(supabase.from('equipamento_locacoes').select('*').eq('tenant_id', tenantId).eq('contrato_id', c.id).eq('equipamento_id', equipId))).find((x) => x.status === 'ativa');
  if (!l) return { status: 400, erro: 'Este equipamento não está locado neste contrato' };
  return R.encerrarLocacao(supabase, tenantId, quem, equipId, body);
}
/** Encerra o contrato (e as locações abertas). Devolve os acessos que ficaram sem contrato ativo — a tela oferece pausar. */
async function encerrar(supabase, tenantId, quem, id, body = {}) {
  const c = await doTenant(supabase, tenantId, id); if (!c || c.status !== 'ativo') return { status: 400, erro: 'Contrato não encontrado ou já encerrado' };
  const fim = DATA.test(String(body.fim_real || '')) ? body.fim_real : hojeBR();
  for (const l of (await q(supabase.from('equipamento_locacoes').select('*').eq('tenant_id', tenantId).eq('contrato_id', c.id))).filter((x) => x.status === 'ativa')) {
    const r = await R.encerrarLocacao(supabase, tenantId, quem, l.equipamento_id, { fim_real: fim });
    if (r.erro) return r;
  }
  const { error } = await supabase.from('locacao_contratos').update({ status: 'encerrado', fim_real: fim, encerrado_por_nome: quem.usuarioNome || null }).eq('id', c.id).eq('tenant_id', tenantId);
  if (error) throw new Error(error.message);
  // Q9: medição do contrato ainda não aprovada → avisa (o último ciclo continua precisando ser medido e enviado)
  let pend = []; try { pend = (await q(supabase.from('locacao_medicoes').select('*').eq('tenant_id', tenantId).eq('contrato_id', c.id))).filter((m) => m.status !== 'aprovada').map((m) => `${String(m.inicio).split('-').reverse().join('/')} (${m.status})`); } catch (_) { /* sem a 062 */ }
  return { ok: true, sem_contrato: await acessosSemContratoAtivo(supabase, tenantId, c.id), medicoes_pendentes: pend, ...(pend.length ? { aviso: `Contrato encerrado. Medição(ões) ainda não aprovada(s) pelo cliente: ${pend.join(', ')} — acompanhe na aba 📏 Medição.` } : {}) };
}
async function acessosSemContratoAtivo(supabase, tenantId, contratoId) {
  const vinc = await q(supabase.from('locacao_contrato_usuarios').select('*').eq('tenant_id', tenantId));
  const ativos = new Set((await q(supabase.from('locacao_contratos').select('*').eq('tenant_id', tenantId))).filter((c) => c.status === 'ativo').map((c) => String(c.id)));
  const out = [];
  for (const v of vinc.filter((x) => String(x.contrato_id) === String(contratoId))) {
    if (vinc.some((x) => String(x.usuario_id) === String(v.usuario_id) && ativos.has(String(x.contrato_id)))) continue;
    const u = (await q(supabase.from('usuarios').select('*').eq('tenant_id', tenantId).eq('id', v.usuario_id)))[0];
    if (u && u.ativo) out.push({ usuario_id: u.id, nome: u.nome, email: u.email });
  }
  return out;
}

// ─── acessos do locatário ───────────────────────────────────────────────────
/** Cria (ou liga, se o e-mail já é de um locatário desta empresa) o acesso do locatário ao contrato */
async function criarAcesso(supabase, tenantId, id, body = {}) {
  const c = await doTenant(supabase, tenantId, id); if (!c || c.status !== 'ativo') return { status: 400, erro: 'Contrato não encontrado ou encerrado' };
  const email = String(body.email || '').trim().toLowerCase();
  if (!EMAIL.test(email)) return { status: 400, erro: 'Informe um e-mail válido' };
  let u = (await q(supabase.from('usuarios').select('*').eq('email', email)))[0]; let novo = false;
  if (u) {
    if (String(u.tenant_id) !== String(tenantId)) return { status: 409, erro: 'Esse e-mail já é usado por outro usuário do QuotaFlow' };
    if (!soLocatario(await perfisDe(supabase, u))) return { status: 409, erro: `${email} é um usuário da empresa — o acesso de locatário precisa de um e-mail só dele` };
    const upd = { ativo: 1 };
    if (body.senha) { if (String(body.senha).length < 6) return { status: 400, erro: 'Senha com no mínimo 6 caracteres' }; upd.senha_hash = bcrypt.hashSync(String(body.senha), 10); }
    await supabase.from('usuarios').update(upd).eq('id', u.id).eq('tenant_id', tenantId);
  } else {
    const nome = texto(body.nome, 120); if (!nome) return { status: 400, erro: 'Informe o nome de quem vai acessar' };
    const senha = String(body.senha || ''); if (senha.length < 6) return { status: 400, erro: 'Senha temporária com no mínimo 6 caracteres' };
    const { data, error } = await supabase.from('usuarios').insert([{ tenant_id: tenantId, nome, email, telefone: texto(body.telefone, 30), senha_hash: bcrypt.hashSync(senha, 10), perfil: 'locatario', ativo: 1 }]).select();
    if (error) { if (/check constraint|perfil/.test(error.message)) return { status: 409, erro: 'Rode a migration 043 antes (perfil Locatário)' }; throw new Error(error.message); }
    u = data[0]; novo = true;
    const e1 = await supabase.from('usuario_perfis').insert([{ usuario_id: u.id, perfil_codigo: 'locatario' }]);
    if (e1.error) { await supabase.from('usuarios').delete().eq('id', u.id).eq('tenant_id', tenantId); return { status: 409, erro: 'Rode a migration 043 antes (perfil Locatário)' }; }
  }
  const ja = (await q(supabase.from('locacao_contrato_usuarios').select('*').eq('tenant_id', tenantId).eq('contrato_id', c.id).eq('usuario_id', u.id)))[0];
  if (!ja) { const { error } = await supabase.from('locacao_contrato_usuarios').insert([{ tenant_id: tenantId, contrato_id: c.id, usuario_id: u.id }]); if (error) throw new Error(error.message); }
  // 18zc.2: contrato já emitido e sem aceite → o novo acesso recebe o e-mail pedindo o aceite
  const aceite = c.emitido_hash && !c.aceite_em ? await require('./medicoes').avisarAceite(supabase, tenantId, c, { so: u.id }).catch(() => 0) : 0;
  return { ok: true, usuario: { usuario_id: u.id, nome: u.nome, email: u.email }, novo, email_aceite: aceite > 0 };
}
async function removerAcesso(supabase, tenantId, id, usuarioId) {
  const c = await doTenant(supabase, tenantId, id); if (!c) return { status: 404, erro: 'Contrato não encontrado' };
  const { error } = await supabase.from('locacao_contrato_usuarios').delete().eq('tenant_id', tenantId).eq('contrato_id', c.id).eq('usuario_id', usuarioId);
  if (error) throw new Error(error.message);
  return { ok: true };
}
/** Pausar (ou reativar) o usuário — só se ele for SÓ locatário */
async function pausarUsuario(supabase, tenantId, usuarioId, ativo = false) {
  const u = (await q(supabase.from('usuarios').select('*').eq('tenant_id', tenantId).eq('id', usuarioId)))[0];
  if (!u) return { status: 404, erro: 'Usuário não encontrado' };
  if (!soLocatario(await perfisDe(supabase, u))) return { status: 409, erro: 'Não é um acesso de locatário — use 👥 Usuários' };
  const { error } = await supabase.from('usuarios').update({ ativo: ativo ? 1 : 0 }).eq('id', u.id).eq('tenant_id', tenantId);
  if (error) throw new Error(error.message);
  return { ok: true };
}

// ─── visão do LOCATÁRIO (escopo pelo usuário logado) ────────────────────────
/** Contratos ativos ligados ao usuário + locações ativas desses contratos. É a ÚNICA porta do locatário. */
async function escopoLocatario(supabase, tenantId, usuarioId) {
  const vinc = await q(supabase.from('locacao_contrato_usuarios').select('*').eq('tenant_id', tenantId).eq('usuario_id', usuarioId));
  const ids = new Set(vinc.map((v) => String(v.contrato_id)));
  const contratos = ids.size ? (await q(supabase.from('locacao_contratos').select('*').eq('tenant_id', tenantId))).filter((c) => ids.has(String(c.id)) && c.status === 'ativo') : [];
  const cids = new Set(contratos.map((c) => String(c.id)));
  const locacoes = cids.size ? (await q(supabase.from('equipamento_locacoes').select('*').eq('tenant_id', tenantId))).filter((l) => cids.has(String(l.contrato_id))) : [];
  return { contratos, locacoes, ativas: locacoes.filter((l) => l.status === 'ativa') };
}
async function painelLocatario(supabase, tenantId, usuarioId) {
  const esc = await escopoLocatario(supabase, tenantId, usuarioId);
  const cs = (await montar(supabase, tenantId, esc.contratos, { comAcessos: false })).map((c) => ({
    id: c.id, numero: c.numero, tipo: c.tipo || 'locacao', cliente: c.cliente, local: c.local, inicio: c.inicio, fim_previsto: c.fim_previsto, ativos: c.ativos, atrasadas: c.atrasadas,
    // 14d: contrato emitido para ler e aceitar
    documento: c.emitido_hash ? { versao: c.emitido_versao, emitido_em: c.emitido_em, texto: c.emitido_texto, tabela: c.emitido_tabela || [], hash: c.emitido_hash,
      aceite: c.aceite_em ? { nome: c.aceite_nome, em: c.aceite_em, hash: c.aceite_hash, png: c.aceite_png } : null } : null,
    equipamentos: c.equipamentos.filter((e) => e.ativa).map((e) => ({ equipamento_id: e.equipamento_id, tag: e.tag, nome: e.nome, bloqueado: e.bloqueado, inicio: e.inicio, fim_previsto: e.fim_previsto,
      rotinas: e.rotinas.map((r) => ({ id: r.id, modelo_id: r.modelo_id, modelo_nome: r.modelo_nome, frequencia_nome: r.frequencia_nome, responsavel: r.responsavel, estado: r.estado, dias: r.dias, proxima: r.proxima, ultima: r.ultima })) })),
  }));
  const lids = new Set(esc.locacoes.map((l) => String(l.id)));
  const inspecoes = lids.size ? (await I.listar(supabase, tenantId, {})).filter((i) => i.locacao_id != null && lids.has(String(i.locacao_id))) : [];
  return { contratos: cs, inspecoes };
}
/** O locatário só inspeciona equipamento de locação ATIVA dele, com um modelo das rotinas desse equipamento */
async function permissaoInspecao(supabase, tenantId, usuarioId, equipId, modeloId) {
  const esc = await escopoLocatario(supabase, tenantId, usuarioId);
  const l = esc.ativas.find((x) => String(x.equipamento_id) === String(equipId));
  if (!l) return { status: 404, erro: 'Equipamento não encontrado nos seus contratos' };
  const rot = (await q(supabase.from('equipamento_rotinas').select('*').eq('tenant_id', tenantId).eq('equipamento_id', l.equipamento_id))).filter((r) => r.ativo !== false);
  const mid = modeloId || rot[0]?.modelo_id;
  if (!mid || !rot.some((r) => String(r.modelo_id) === String(mid))) return { status: 400, erro: 'A empresa ainda não definiu a inspeção de rotina deste equipamento' };
  return { locacao: l, modeloId: mid, contrato: esc.contratos.find((c) => String(c.id) === String(l.contrato_id)) };
}
async function prepararLocatario(supabase, tenantId, usuarioId, equipId, modeloId) {
  const p = await permissaoInspecao(supabase, tenantId, usuarioId, equipId, modeloId); if (p.erro) return p;
  return I.preparar(supabase, tenantId, p.locacao.equipamento_id, p.modeloId);
}
async function enviarLocatario(supabase, tenantId, usuario, body = {}) {
  const p = await permissaoInspecao(supabase, tenantId, usuario.id, body.equipamento_id, body.modelo_id); if (p.erro) return p;
  return I.enviar(supabase, tenantId, { tipo: 'usuario', usuario_id: usuario.id, nome: usuario.nome || usuario.email, terceiro: { locatario: true, empresa: p.contrato?.cliente || null, contrato: p.contrato?.numero || null } },
    { ...body, equipamento_id: p.locacao.equipamento_id, modelo_id: p.modeloId });
}
/** ✍ Aceite do contrato emitido — só contrato ATIVO ligado ao usuário logado */
async function aceitarLocatario(supabase, tenantId, usuario, contratoId, body = {}) {
  const esc = await escopoLocatario(supabase, tenantId, usuario.id);
  const c = esc.contratos.find((x) => String(x.id) === String(contratoId));
  if (!c) return { status: 404, erro: 'Contrato não encontrado' };
  return CM.aceitar(supabase, tenantId, c, usuario, body);
}
async function detalheLocatario(supabase, tenantId, usuarioId, inspId) {
  const esc = await escopoLocatario(supabase, tenantId, usuarioId);
  const r = await I.detalhe(supabase, tenantId, inspId);
  if (r.erro || r.inspecao.locacao_id == null || !esc.locacoes.some((l) => String(l.id) === String(r.inspecao.locacao_id))) return { status: 404, erro: 'Inspeção não encontrada' };
  return r;
}

module.exports = { escopoEquipamento, cancelarEquipamento, alterarInicioEquipamento, soLocatario, perfisDe, validar, listar, criar, editar, adicionarEquipamento, devolverEquipamento, encerrar, criarAcesso, removerAcesso, pausarUsuario,
  escopoLocatario, painelLocatario, aceitarLocatario, permissaoInspecao, prepararLocatario, enviarLocatario, detalheLocatario };
