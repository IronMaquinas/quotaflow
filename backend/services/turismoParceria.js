// services/turismoParceria.js — etapa T4: 🤝 PONTE AGÊNCIA ↔ EMPRESA DE ÔNIBUS · 📄 RELAÇÃO DE PASSAGEIROS DA ANTT
//
// Agência (dona da viagem)        → convida pelo CNPJ + e-mail, para UM ônibus da viagem; pode remover a qualquer hora.
// Empresa de ônibus (parceira)    → aceita (já tem conta: aparece na tela de Turismo pelo CNPJ; não tem: cria pelo link do e-mail
//                                   uma conta "🤝 Parceiro de ônibus" gratuita, só com o módulo turismo_parceiro).
//   Vê SÓ os ônibus dela na viagem: roteiro, passageiros desses ônibus (com documento — a relação da ANTT exige), Modo Embarque,
//   crachás e a relação da ANTT. Preenche placa, RENAVAM, motoristas, licença de viagem, registro ANTT, nota fiscal e documentos.
//   NUNCA vê valores, pagamentos, reservas, os outros ônibus nem dados de saúde (só ♿ assistência e o contato de emergência).
//   Acesso: até 3 dias depois do retorno de viagem concluída; viagem cancelada encerra na hora.
// Relação de passageiros (Res. ANTT 4.777/2015, art. 36): nome com sobrenome, documento e órgão emissor; cabeçalho com
//   autorizatária, contratante, licença, nota fiscal, veículo, motoristas, roteiro e horários (art. 32). Modelo inicial sugerido.
const crypto = require('crypto');
const TL = require('./turismoLink');
const TE = require('./turismoEmbarque');

async function q(p) { const { data, error } = await p; if (error) throw new Error(error.message); return data || []; }
const txt = (v, n) => { const s = String(v ?? '').trim(); return s ? s.slice(0, n) : null; };
const dig = (v) => String(v || '').replace(/\D/g, '');
const hash = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmtCnpj = (c) => { const d = dig(c); return d.length === 14 ? `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}` : c || ''; };
const front = () => String(process.env.FRONTEND_URL || '').replace(/\/+$/, '');
const dataBR = (d) => (d ? new Date(d).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
const nomeEmp = (t) => t?.nome_fantasia || t?.nome || t?.razao_social || 'Empresa';
const nomeOnibus = (o) => (o ? o.nome || o.tipo_nome || `Ônibus ${o.ordem || ''}`.trim() : 'Ônibus');
const semTabela = (e) => /viagem_parcerias|antt_licenca|documento_orgao/.test(String(e?.message || e));

let enviarEmail = async (para, assunto, html) => require('./emailService').enviarEmailFornecedor(para, assunto, html);
function _definirEnvio(fn) { enviarEmail = fn; }
async function tenantPorCnpj(sb, cnpj) { const d = dig(cnpj); if (d.length !== 14) return null; const r = (await q(sb.from('tenants').select('*').eq('cnpj', d)))[0]; if (r) return r; return (await q(sb.from('tenants').select('*'))).find((t) => dig(t.cnpj) === d) || null; }
async function tenant(sb, id) { return (await q(sb.from('tenants').select('*').eq('id', id)))[0] || null; }
const avisar = async (sb, tenantId, perfis, aviso) => { try { await require('./notificacoes').avisarPerfis(sb, tenantId, perfis, aviso); } catch { /* aviso é extra */ } };

/** encerrada para a parceira? cancelada, ou concluída há mais de 3 dias do retorno */
function encerrada(v) {
  if (!v || v.status === 'cancelada') return true;
  if (v.status !== 'concluida') return false;
  const fim = Date.parse(v.retorno_em || v.saida_em || 0) || 0; return fim + 3 * 864e5 < Date.now();
}

// ─── AGÊNCIA ────────────────────────────────────────────────────────────────
async function convidar(sb, tenantId, quem, onibusId, b = {}) {
  const o = (await q(sb.from('viagem_onibus').select('*').eq('tenant_id', tenantId).eq('id', onibusId)))[0]; if (!o) return { status: 404, erro: 'Ônibus não encontrado.' };
  const v = (await q(sb.from('viagens').select('*').eq('tenant_id', tenantId).eq('id', o.viagem_id)))[0]; if (!v) return { status: 404, erro: 'Viagem não encontrada.' };
  if (['cancelada', 'concluida'].includes(v.status)) return { status: 409, erro: 'Viagem encerrada — não dá para convidar.' };
  const cnpj = dig(b.cnpj); if (!require('./receitaCnpj').cnpjValido(cnpj)) return { status: 400, erro: 'CNPJ inválido. Confira os 14 dígitos.' };
  const email = String(b.email || '').trim().toLowerCase(); if (!EMAIL.test(email)) return { status: 400, erro: 'Informe um e-mail válido da empresa de ônibus.' };
  const ag = await tenant(sb, tenantId); if (dig(ag?.cnpj) === cnpj) return { status: 400, erro: 'Esse CNPJ é da sua própria empresa — ônibus próprio não precisa de convite.' };
  const ex = await tenantPorCnpj(sb, cnpj);
  if (ex?.aprovacao_status === 'recusado') return { status: 409, erro: 'Essa empresa não pode receber convites no QuotaFlow. Fale com o suporte.' };
  const atuais = await q(sb.from('viagem_parcerias').select('*').eq('tenant_id', tenantId).eq('onibus_id', o.id));
  if (atuais.some((p) => p.status === 'ativo')) return { status: 409, erro: 'Este ônibus já tem empresa parceira. Remova antes de convidar outra.' };
  const agora = new Date().toISOString();
  for (const p of atuais.filter((x) => x.status === 'convidado')) await q(sb.from('viagem_parcerias').update({ status: 'removido', token_hash: null, encerrado_em: agora }).eq('tenant_id', tenantId).eq('id', p.id).select());
  const token = crypto.randomBytes(24).toString('hex');
  const par = (await q(sb.from('viagem_parcerias').insert([{ tenant_id: tenantId, viagem_id: v.id, onibus_id: o.id, parceiro_tenant_id: null, cnpj, email, empresa_nome: ex ? nomeEmp(ex) : txt(b.empresa_nome, 120) || txt(o.empresa, 120),
    token_hash: hash(token), status: 'convidado', convidado_por: quem?.id != null ? String(quem.id) : null, convidado_por_nome: quem?.nome || null, criado_em: agora }]).select()))[0];
  const link = `${front()}/#parceria?t=${token}`;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;color:#0f172a">
    <h2 style="margin:0 0 8px">🤝 Convite para a viagem ${esc(v.nome || v.destino)}</h2>
    <p><b>${esc(nomeEmp(ag))}</b> convidou a sua empresa (CNPJ ${esc(fmtCnpj(cnpj))}) para operar o <b>${esc(nomeOnibus(o))}</b>:</p>
    <p style="background:#f1f5f9;border-radius:8px;padding:10px 12px">${esc(v.origem || '')} → ${esc(v.destino || '')}<br>Saída ${esc(dataBR(v.saida_em))}${v.retorno_em ? ` · Retorno ${esc(dataBR(v.retorno_em))}` : ''}</p>
    <p>No QuotaFlow você vê a lista de passageiros do seu ônibus, faz o embarque pelo QR do crachá, imprime a relação de passageiros da ANTT e preenche veículo, motoristas e documentos — sem planilha e sem WhatsApp.</p>
    <p><a href="${esc(link)}" style="display:inline-block;background:#2563eb;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:bold">Ver o convite</a></p>
    <p style="color:#64748b;font-size:12px">${ex ? 'Sua empresa já tem conta: o convite também aparece em 🚌 Viagens e embarque.' : 'É gratuito para a empresa de ônibus.'} Se não esperava este e-mail, ignore.</p></div>`;
  let falha = null; try { await enviarEmail(email, `🤝 Convite: viagem ${v.nome || v.destino} — ${nomeEmp(ag)}`, html); } catch (e) { falha = `O e-mail não foi enviado (${e?.message || 'falha'}). Copie o link e mande por outro canal.`; }
  if (ex) await avisar(sb, ex.id, ['gestor', 'operacao', 'admin'], { tipo: 'turismo_parceria', chave: `parceria:${par.id}`, titulo: `🤝 ${nomeEmp(ag)} convidou sua empresa para uma viagem`, texto: `${v.nome || v.destino} — ${nomeOnibus(o)}, saída ${dataBR(v.saida_em)}. Aceite em Viagens e embarque.`, link: { tela: 'turismo' } });
  return { parceria: limpar(par), link, aviso: falha, empresa_existe: !!ex };
}
const limpar = (p) => (p ? { id: p.id, onibus_id: p.onibus_id, status: p.status, cnpj: p.cnpj, email: p.email, empresa_nome: p.empresa_nome, criado_em: p.criado_em, aceito_em: p.aceito_em, aceito_por_nome: p.aceito_por_nome, convidado_por_nome: p.convidado_por_nome } : null);

async function remover(sb, tenantId, onibusId) {
  const ps = (await q(sb.from('viagem_parcerias').select('*').eq('tenant_id', tenantId).eq('onibus_id', onibusId))).filter((p) => ['convidado', 'ativo'].includes(p.status));
  if (!ps.length) return { status: 404, erro: 'Não há parceria neste ônibus.' };
  const agora = new Date().toISOString();
  for (const p of ps) {
    await q(sb.from('viagem_parcerias').update({ status: 'removido', token_hash: null, encerrado_em: agora }).eq('tenant_id', tenantId).eq('id', p.id).select());
    if (p.parceiro_tenant_id) await avisar(sb, p.parceiro_tenant_id, ['gestor', 'operacao'], { tipo: 'turismo_parceria', chave: `parceria:${p.id}:fim`, titulo: '🤝 Parceria encerrada pela agência', texto: 'O acesso a uma viagem foi encerrado pela agência.', link: { tela: 'turismo' } });
  }
  return { ok: true };
}
/** para o detalhe da viagem: parceria vigente (convidado/ativo) por ônibus */
async function porOnibus(sb, tenantId, viagemId) {
  try { const ps = await q(sb.from('viagem_parcerias').select('*').eq('tenant_id', tenantId).eq('viagem_id', viagemId)); const m = {}; for (const p of ps.filter((x) => ['convidado', 'ativo'].includes(x.status))) m[String(p.onibus_id)] = limpar(p); return m; }
  catch (e) { if (semTabela(e)) return {}; throw e; }
}

// ─── CONVITE PÚBLICO (#parceria?t=) ─────────────────────────────────────────
async function porToken(sb, token) {
  if (!/^[0-9a-f]{48}$/.test(String(token || ''))) return null;
  const p = (await q(sb.from('viagem_parcerias').select('*').eq('token_hash', hash(token))))[0]; if (!p || !['convidado', 'ativo'].includes(p.status)) return null;
  const v = (await q(sb.from('viagens').select('*').eq('tenant_id', p.tenant_id).eq('id', p.viagem_id)))[0]; if (!v || encerrada(v)) return null;
  return { p, v };
}
async function convitePublico(sb, token) {
  const a = await porToken(sb, token); if (!a) return { status: 404, erro: 'Convite inválido, encerrado ou substituído — peça um novo à agência.' };
  const [ag, o, ex1] = await Promise.all([tenant(sb, a.p.tenant_id), q(sb.from('viagem_onibus').select('*').eq('tenant_id', a.p.tenant_id).eq('id', a.p.onibus_id)), tenantPorCnpj(sb, a.p.cnpj)]); const ex = [ex1].filter(Boolean);
  return { agencia: nomeEmp(ag), viagem: { nome: a.v.nome || a.v.destino, origem: a.v.origem, destino: a.v.destino, saida_em: a.v.saida_em, retorno_em: a.v.retorno_em }, onibus: nomeOnibus(o[0]),
    cnpj: fmtCnpj(a.p.cnpj), empresa_nome: a.p.empresa_nome, email: a.p.email, status: a.p.status, empresa_existe: !!ex[0] };
}
async function criarConta(sb, token, b = {}) {
  const a = await porToken(sb, token); if (!a) return { status: 404, erro: 'Convite inválido, encerrado ou substituído — peça um novo à agência.' };
  if (a.p.status !== 'convidado') return { status: 409, erro: 'Este convite já foi aceito. Entre com a sua conta.' };
  if (await tenantPorCnpj(sb, a.p.cnpj)) return { status: 409, erro: 'Sua empresa já tem conta no QuotaFlow — entre com ela e aceite em 🚌 Viagens e embarque.' };
  const senha = String(b.senha || ''); if (senha.length < 6) return { status: 400, erro: 'A senha deve ter ao menos 6 caracteres.' };
  if (b.aceite_termos !== true) return { status: 400, erro: 'Para criar a conta, leia e aceite os Termos de Uso e a Política de Privacidade.' }; // L1
  const email = String(b.email || a.p.email || '').trim().toLowerCase();
  const r = await require('./cadastroPublico').cadastrarTransportadora({ cnpj: a.p.cnpj, empresaNome: b.empresa_nome || a.p.empresa_nome, nome: b.nome, email, senhaHash: require('bcryptjs').hashSync(senha, 10), telefone: b.telefone,
    parceria: { emailConfirmado: email === String(a.p.email || '').toLowerCase() } });
  if (r.erro) return r;
  await ativar(sb, a.p, r.tenant.id, txt(b.nome, 120));
  await require('./termos').registrarAceite(sb, { tenantId: r.tenant.id, usuario: r.usuario, origem: 'cadastro_parceiro' }).catch(() => null); // L1
  return { ok: true, email, mensagem: 'Conta criada. Entre com o seu e-mail e senha — a viagem já está em 🚌 Viagens e embarque.' };
}
async function ativar(sb, p, parceiroId, porNome) {
  const agora = new Date().toISOString();
  await q(sb.from('viagem_parcerias').update({ status: 'ativo', parceiro_tenant_id: parceiroId, aceito_em: agora, aceito_por_nome: porNome || null, token_hash: null }).eq('tenant_id', p.tenant_id).eq('id', p.id).select());
  const parc = await tenant(sb, parceiroId);
  await q(sb.from('viagem_onibus').update({ empresa: nomeEmp(parc) }).eq('tenant_id', p.tenant_id).eq('id', p.onibus_id).select()).catch(() => null);
  await avisar(sb, p.tenant_id, ['gestor', 'operacao', 'comercial'], { tipo: 'turismo_parceria', chave: `parceria:${p.id}:aceite`, titulo: `🤝 ${nomeEmp(parc)} aceitou a parceria`, texto: 'A empresa de ônibus já vê os passageiros do ônibus dela e pode preencher veículo, motoristas e documentos.', link: { tela: 'turismo', id: p.viagem_id } });
}

// ─── EMPRESA DE ÔNIBUS (logada) ─────────────────────────────────────────────
async function listar(sb, tenantId) {
  const eu = await tenant(sb, tenantId); const cnpj = dig(eu?.cnpj);
  let ps; try { ps = [...await q(sb.from('viagem_parcerias').select('*').eq('parceiro_tenant_id', tenantId)), ...(cnpj ? await q(sb.from('viagem_parcerias').select('*').eq('cnpj', cnpj)) : [])]; } catch (e) { if (semTabela(e)) return { viagens: [], convites: [] }; throw e; }
  const vistos = new Set(); ps = ps.filter((p) => !vistos.has(String(p.id)) && vistos.add(String(p.id)) && String(p.tenant_id) !== String(tenantId));
  const viagens = []; const convites = [];
  for (const p of ps) {
    const ativo = p.status === 'ativo' && String(p.parceiro_tenant_id) === String(tenantId); const convite = p.status === 'convidado' && dig(p.cnpj) === cnpj;
    if (!ativo && !convite) continue;
    const v = (await q(sb.from('viagens').select('*').eq('tenant_id', p.tenant_id).eq('id', p.viagem_id)))[0]; if (!v || encerrada(v)) continue;
    const o = (await q(sb.from('viagem_onibus').select('*').eq('tenant_id', p.tenant_id).eq('id', p.onibus_id)))[0];
    const ag = await tenant(sb, p.tenant_id);
    const item = { id: p.id, agencia: nomeEmp(ag), onibus: nomeOnibus(o), viagem: { nome: v.nome || v.destino, origem: v.origem, destino: v.destino, saida_em: v.saida_em, retorno_em: v.retorno_em, status: v.status } };
    (ativo ? viagens : convites).push(item);
  }
  const ord = (a, b) => String(a.viagem.saida_em || '').localeCompare(String(b.viagem.saida_em || ''));
  return { viagens: viagens.sort(ord), convites: convites.sort(ord) };
}
async function responderConvite(sb, tenantId, quem, id, aceitar) {
  const eu = await tenant(sb, tenantId);
  const p = (await q(sb.from('viagem_parcerias').select('*').eq('id', id)))[0];
  if (!p || p.status !== 'convidado' || dig(p.cnpj) !== dig(eu?.cnpj) || String(p.tenant_id) === String(tenantId)) return { status: 404, erro: 'Convite não encontrado.' };
  const v = (await q(sb.from('viagens').select('*').eq('tenant_id', p.tenant_id).eq('id', p.viagem_id)))[0]; if (!v || encerrada(v)) return { status: 409, erro: 'A viagem já foi encerrada.' };
  if (aceitar) { await ativar(sb, p, tenantId, quem?.nome); return { ok: true }; }
  await q(sb.from('viagem_parcerias').update({ status: 'recusado', token_hash: null, encerrado_em: new Date().toISOString() }).eq('tenant_id', p.tenant_id).eq('id', p.id).select());
  await avisar(sb, p.tenant_id, ['gestor', 'operacao', 'comercial'], { tipo: 'turismo_parceria', chave: `parceria:${p.id}:recusa`, titulo: `🤝 ${nomeEmp(eu)} recusou o convite`, texto: `Viagem ${v.nome || v.destino}: convide outra empresa para o ônibus.`, link: { tela: 'turismo', id: v.id } });
  return { ok: true };
}
/** contexto de acesso da parceira: a parceria (id) é dela e está ativa; devolve a viagem da agência e os ônibus dela nessa viagem */
async function contexto(sb, tenantId, parceriaId) {
  let p; try { p = (await q(sb.from('viagem_parcerias').select('*').eq('id', parceriaId)))[0]; } catch (e) { if (semTabela(e)) return { status: 409, erro: 'Rode a migration 142 antes (parcerias).' }; throw e; }
  if (!p || p.status !== 'ativo' || String(p.parceiro_tenant_id) !== String(tenantId)) return { status: 404, erro: 'Viagem não encontrada.' };
  const v = (await q(sb.from('viagens').select('*').eq('tenant_id', p.tenant_id).eq('id', p.viagem_id)))[0]; if (!v) return { status: 404, erro: 'Viagem não encontrada.' };
  if (encerrada(v)) return { status: 409, erro: 'Viagem encerrada — o acesso da empresa de ônibus terminou.' };
  const mesmas = (await q(sb.from('viagem_parcerias').select('*').eq('tenant_id', p.tenant_id).eq('viagem_id', v.id))).filter((x) => x.status === 'ativo' && String(x.parceiro_tenant_id) === String(tenantId));
  return { p, v, ag: p.tenant_id, onibus_ids: mesmas.map((x) => String(x.onibus_id)) };
}
const nomePonto = (v, id) => (!id || id === 'saida' ? v.local_saida || v.origem || 'Saída' : (v.paradas || []).find((x) => String(x.id) === String(id))?.nome || 'Parada');

async function viagem(sb, tenantId, parceriaId) {
  const c = await contexto(sb, tenantId, parceriaId); if (c.erro) return c; const { v, ag, onibus_ids } = c;
  const [os, ps, agT] = await Promise.all([q(sb.from('viagem_onibus').select('*').eq('tenant_id', ag).eq('viagem_id', v.id)), q(sb.from('viagem_passageiros').select('*').eq('tenant_id', ag).eq('viagem_id', v.id)), tenant(sb, ag)]);
  const meus = os.filter((o) => onibus_ids.includes(String(o.id))).sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
  const hoje = new Date(); const idade = (n) => { if (!n) return null; const d = new Date(`${n}T12:00:00Z`); let x = hoje.getFullYear() - d.getUTCFullYear(); const m = hoje.getMonth() - d.getUTCMonth(); if (m < 0 || (m === 0 && hoje.getDate() < d.getUTCDate())) x--; return x; };
  return {
    parceria_id: c.p.id, agencia: { nome: nomeEmp(agT), cnpj: fmtCnpj(agT?.cnpj), telefone: agT?.telefone || null },
    viagem: { nome: v.nome || v.destino, numero: v.numero, origem: v.origem, destino: v.destino, local_saida: v.local_saida, saida_em: v.saida_em, retorno_em: v.retorno_em, status: v.status, obs: v.obs,
      paradas: (v.paradas || []).map((x) => ({ id: x.id, nome: x.nome, chegada: x.chegada, minutos: x.minutos, embarque: !!x.embarque && !!v.embarques_diferentes })) },
    onibus: meus.map((o) => { const mots = (o.motoristas || []).length ? o.motoristas : o.motorista_nome ? [{ nome: o.motorista_nome, telefone: o.motorista_telefone }] : [];
      return { id: o.id, nome: nomeOnibus(o), placa: o.placa, renavam: o.renavam, antt_licenca: o.antt_licenca, antt_registro: o.antt_registro, nota_fiscal: o.nota_fiscal,
        motoristas: mots.map((m) => ({ nome: m.nome, telefone: m.telefone })), documentos: (o.documentos || []).map(({ path, ...d }) => d), docs: TL.situacaoDocs({ ...o, motoristas: mots.map((m) => ({ nome: m.nome })) }, v.saida_em),
        lugares: ps.filter((p) => String(p.onibus_id) === String(o.id)).length }; }),
    passageiros: ps.filter((p) => onibus_ids.includes(String(p.onibus_id))).map((p) => { const i = idade(p.nascimento);
      return { id: p.id, nome: p.nome, documento: p.documento, documento_orgao: p.documento_orgao, poltrona: p.poltrona, onibus_id: p.onibus_id, menor: i != null && i < 18, idade: i,
        embarque: nomePonto(v, p.embarque_parada_id), desembarque: nomePonto(v, p.desembarque_parada_id || p.embarque_parada_id), assistencia: !!p.assistencia, telefone: p.telefone,
        emergencia_nome: p.emergencia_nome, emergencia_telefone: p.emergencia_telefone }; })
      .sort((a, b) => String(a.onibus_id).localeCompare(String(b.onibus_id)) || String(a.poltrona || '').localeCompare(String(b.poltrona || ''), 'pt-BR', { numeric: true }) || a.nome.localeCompare(b.nome, 'pt-BR')),
  };
}
async function salvarOnibus(sb, tenantId, parceriaId, onibusId, b = {}) {
  const c = await contexto(sb, tenantId, parceriaId); if (c.erro) return c;
  if (!c.onibus_ids.includes(String(onibusId))) return { status: 404, erro: 'Ônibus não encontrado.' };
  const mots = (Array.isArray(b.motoristas) ? b.motoristas : []).slice(0, 4).map((m) => ({ nome: txt(m?.nome, 120), colaborador_id: null, telefone: txt(m?.telefone, 30) })).filter((m) => m.nome);
  const placa = txt(String(b.placa || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), 8);
  if (placa && !/^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(placa)) return { status: 400, erro: 'Placa inválida (ABC1D23 ou ABC1234).' };
  const eu = await tenant(sb, tenantId);
  const d = { placa, renavam: txt(dig(b.renavam), 11), antt_licenca: txt(b.antt_licenca, 40), antt_registro: txt(b.antt_registro, 40), nota_fiscal: txt(b.nota_fiscal, 40),
    motoristas: mots, motorista_nome: mots[0]?.nome || null, motorista_colaborador_id: null, motorista_telefone: mots[0]?.telefone || null, empresa: nomeEmp(eu), equipamento_id: null, atualizado_em: new Date().toISOString() };
  await q(sb.from('viagem_onibus').update(d).eq('tenant_id', c.ag).eq('id', onibusId).select());
  return { ok: true };
}
const guardaOnibus = (fn) => async (sb, tenantId, parceriaId, onibusId, ...resto) => {
  const c = await contexto(sb, tenantId, parceriaId); if (c.erro) return c;
  if (!c.onibus_ids.includes(String(onibusId))) return { status: 404, erro: 'Ônibus não encontrado.' };
  return fn(sb, c.ag, onibusId, ...resto);
};
const anexarDocumento = guardaOnibus(TL.anexarDocumento);
const removerDocumento = guardaOnibus(TL.removerDocumento);
const linkDocumento = guardaOnibus(TL.linkDocumento);

async function embarqueQuadro(sb, tenantId, parceriaId, qy = {}) { const c = await contexto(sb, tenantId, parceriaId); if (c.erro) return c; return TE.quadro(sb, c.ag, c.v.id, { trecho: qy.trecho, onibus_id: qy.onibus || null, onibus_ids: c.onibus_ids }); }
async function embarqueMarcar(sb, tenantId, quem, parceriaId, b = {}) {
  const c = await contexto(sb, tenantId, parceriaId); if (c.erro) return c; const eu = await tenant(sb, tenantId);
  return TE.marcar(sb, c.ag, { id: `parceiro:${tenantId}:${quem?.id}`, nome: `${quem?.nome || 'Usuário'} · ${nomeEmp(eu)}` }, c.v.id, b, { onibus_ids: c.onibus_ids });
}
async function embarqueHistorico(sb, tenantId, parceriaId, pid) {
  const c = await contexto(sb, tenantId, parceriaId); if (c.erro) return c;
  const p = (await q(sb.from('viagem_passageiros').select('*').eq('tenant_id', c.ag).eq('id', pid)))[0]; if (!p || !c.onibus_ids.includes(String(p.onibus_id))) return { status: 404, erro: 'Passageiro não encontrado.' };
  return TE.historico(sb, c.ag, c.v.id, pid);
}
async function crachas(sb, tenantId, parceriaId) {
  const c = await contexto(sb, tenantId, parceriaId); if (c.erro) return c;
  const r = await TL.crachas(sb, c.ag, c.v.id); if (r.erro) return r;
  return { ...r, crachas: r.crachas.filter((x) => c.onibus_ids.includes(String(x.onibus_id))).map(({ reserva, reserva_id, responsavel, tipo_sanguineo, ...x }) => x) };
}

// ─── RELAÇÃO DE PASSAGEIROS (ANTT) ──────────────────────────────────────────
async function relacaoDe(sb, agId, v, onibusIds = null) {
  const [os, ps, agT, pars] = await Promise.all([q(sb.from('viagem_onibus').select('*').eq('tenant_id', agId).eq('viagem_id', v.id)), q(sb.from('viagem_passageiros').select('*').eq('tenant_id', agId).eq('viagem_id', v.id)), tenant(sb, agId),
    q(sb.from('viagem_parcerias').select('*').eq('tenant_id', agId).eq('viagem_id', v.id)).catch(() => [])]);
  const lista = os.filter((o) => !onibusIds || onibusIds.map(String).includes(String(o.id))).sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
  const out = [];
  for (const o of lista) {
    const par = pars.find((p) => String(p.onibus_id) === String(o.id) && p.status === 'ativo'); const pt = par ? await tenant(sb, par.parceiro_tenant_id) : null;
    const propria = !par && !!o.equipamento_id;
    const mots = (o.motoristas || []).length ? o.motoristas : o.motorista_nome ? [{ nome: o.motorista_nome }] : [];
    const cnhs = (o.documentos || []).filter((d) => d.tipo === 'cnh');
    const pass = ps.filter((p) => String(p.onibus_id) === String(o.id)).sort((a, b) => String(a.poltrona || '').localeCompare(String(b.poltrona || ''), 'pt-BR', { numeric: true }) || a.nome.localeCompare(b.nome, 'pt-BR'))
      .map((p) => ({ nome: p.nome, documento: p.documento, documento_orgao: p.documento_orgao, poltrona: p.poltrona, embarque: nomePonto(v, p.embarque_parada_id), sem_sobrenome: String(p.nome || '').trim().split(/\s+/).length < 2 }));
    const pend = [];
    if (!o.placa) pend.push('placa do veículo'); if (!mots.length) pend.push('motorista'); if (!o.antt_licenca) pend.push('nº da licença de viagem');
    const semDoc = pass.filter((p) => !p.documento).length; if (semDoc) pend.push(`${semDoc} passageiro(s) sem documento`);
    const semOrg = pass.filter((p) => p.documento && !p.documento_orgao).length; if (semOrg) pend.push(`${semOrg} sem órgão emissor`);
    const semSob = pass.filter((p) => p.sem_sobrenome).length; if (semSob) pend.push(`${semSob} sem sobrenome`);
    out.push({ id: o.id, nome: nomeOnibus(o), placa: o.placa, renavam: o.renavam, antt_licenca: o.antt_licenca, antt_registro: o.antt_registro, nota_fiscal: o.nota_fiscal,
      autorizataria: pt ? { nome: pt.razao_social || nomeEmp(pt), cnpj: fmtCnpj(pt.cnpj) } : propria ? { nome: agT?.razao_social || nomeEmp(agT), cnpj: fmtCnpj(agT?.cnpj) } : { nome: o.empresa || null, cnpj: par ? fmtCnpj(par.cnpj) : null },
      motoristas: mots.map((m) => ({ nome: m.nome, cnh_validade: cnhs.find((d) => String(d.motorista || '').toLowerCase() === String(m.nome || '').toLowerCase())?.validade || null })), passageiros: pass, pendencias: pend });
  }
  return { viagem: { nome: v.nome || v.destino, numero: v.numero, origem: v.origem, destino: v.destino, local_saida: v.local_saida, saida_em: v.saida_em, retorno_em: v.retorno_em,
    embarques: [v.local_saida || v.origem, ...(v.embarques_diferentes ? (v.paradas || []).filter((p) => p.embarque).map((p) => p.nome) : [])].filter(Boolean), roteiro: (v.paradas || []).map((p) => p.nome) },
    contratante: { nome: agT?.razao_social || nomeEmp(agT), cnpj: fmtCnpj(agT?.cnpj) }, onibus: out };
}
async function relacaoAgencia(sb, tenantId, viagemId, onibusId = null) {
  const v = (await q(sb.from('viagens').select('*').eq('tenant_id', tenantId).eq('id', viagemId)))[0]; if (!v) return { status: 404, erro: 'Viagem não encontrada.' };
  return relacaoDe(sb, tenantId, v, onibusId ? [onibusId] : null);
}
async function relacaoParceiro(sb, tenantId, parceriaId, onibusId = null) {
  const c = await contexto(sb, tenantId, parceriaId); if (c.erro) return c;
  if (onibusId && !c.onibus_ids.includes(String(onibusId))) return { status: 404, erro: 'Ônibus não encontrado.' };
  return relacaoDe(sb, c.ag, c.v, onibusId ? [onibusId] : c.onibus_ids);
}

module.exports = { convidar, remover, porOnibus, convitePublico, criarConta, listar, responderConvite, viagem, salvarOnibus, anexarDocumento, removerDocumento, linkDocumento,
  embarqueQuadro, embarqueMarcar, embarqueHistorico, crachas, relacaoAgencia, relacaoParceiro, encerrada, _definirEnvio };
