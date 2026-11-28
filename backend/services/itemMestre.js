// services/itemMestre.js — etapa Q13: 🧩 item padrão mestre
//
// Liga o MESMO item entre catálogos de fornecedores diferentes (e o catálogo de cada empresa), mesmo escrito de
// jeitos diferentes. Regra (aprovada 28/11):
//   1. PN igual (só letras e números, maiúsculo)                 → liga automático   (vinculo 'pn')
//   2. chave padrão do nome igual, sem PN que contradiga         → liga automático   (vinculo 'chave')
//   3. nome só parecido (ou chave igual com PN diferente)        → cria mestre próprio e vai para a fila
//      "possíveis iguais" do Console da Plataforma — NUNCA liga sozinho              (vinculo 'revisao')
//   4. nada                                                       → mestre novo       (vinculo 'novo')
// Item do catálogo da EMPRESA só se liga (1 e 2) — não cria mestre nem entra na fila.
//
// Chave padrão: sem acento, minúsculo, sem de/da/do/para/com…, singular simples, ordem das palavras indiferente,
// código e medida sem traço/espaço ("6305-ZZ" = "6305 zz" = "6305zz"; "10 mm" = "10mm").
//   "ABC DA SILVA" = "abc silva" = "ABC Silva" = "abc da Silva"  → "abc silva"

const { supabase } = require('../db');

const STOP = new Set(['de', 'da', 'do', 'das', 'dos', 'para', 'pra', 'p', 'com', 'c', 'e', 'em', 'a', 'o', 'as', 'os', 'na', 'no', 'nas', 'nos', 'por', 'pro']);
const LIMIAR_PARECIDO = 0.6;

const normalizarPn = (txt) => String(txt || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const temDigito = (t) => /\d/.test(t);

function palavras(txt) {
  const base = String(txt || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/(\d)\s*[,.]\s*(\d)/g, '$1.$2')
    .replace(/[^a-z0-9.]+/g, ' ')
    .replace(/(^|[^\d])\.|\.(?!\d)/g, '$1 ');
  const brutas = base.split(/\s+/).filter(Boolean).filter((t) => !STOP.has(t));
  const juntas = [];
  for (let i = 0; i < brutas.length; i++) {
    let t = brutas[i];
    while (i + 1 < brutas.length) {
      const prox = brutas[i + 1];
      const codigoComSufixo = temDigito(t) && /^[a-z]{1,3}$/.test(prox);
      const prefixoComCodigo = /^[a-z]{1,2}$/.test(t) && /^\d/.test(prox);
      if (codigoComSufixo || prefixoComCodigo) { t += prox; i++; } else break;
    }
    if (!temDigito(t) && /^[a-z]{5,}s$/.test(t)) t = t.slice(0, -1);
    juntas.push(t);
  }
  return [...new Set(juntas)].sort();
}

function chaveNome(txt) {
  const tokens = palavras(txt);
  return { chave: tokens.join(' '), tokens };
}

function lev(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let ant = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(ant[j] + 1, cur[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    ant = cur;
  }
  return ant[n];
}
const palavraParecida = (a, b) => a === b || (!temDigito(a) && !temDigito(b) && a.length >= 4 && b.length >= 4 && 1 - lev(a, b) / Math.max(a.length, b.length) >= 0.8);

// 0..1 — quantas palavras das duas chaves batem (palavra com número só vale se for igual)
function semelhanca(tokA, tokB) {
  if (!tokA.length || !tokB.length) return 0;
  const usados = new Set(); let iguais = 0;
  for (const a of tokA) {
    const j = tokB.findIndex((b, k) => !usados.has(k) && palavraParecida(a, b));
    if (j >= 0) { usados.add(j); iguais++; }
  }
  return Math.round((2 * iguais / (tokA.length + tokB.length)) * 100) / 100;
}

async function q(p) { const { data, error } = await p; if (error) throw new Error(error.message); return data || []; }

async function pnsDosMestres(ids) {
  if (!ids.length) return {};
  const linhas = await q(supabase.from('item_mestre_pns').select('*').in('item_mestre_id', ids));
  const m = {};
  for (const l of linhas) (m[String(l.item_mestre_id)] ||= []).push(l.pn_normalizado);
  return m;
}

// Só procura — não grava nada. → { mestre, como } ou { mestre: null, parecido }
async function encontrar({ nome, pn }) {
  const pnN = normalizarPn(pn);
  const { chave, tokens } = chaveNome(nome);
  if (pnN.length >= 3) {
    const porPn = await q(supabase.from('item_mestre_pns').select('item_mestre_id').eq('pn_normalizado', pnN).limit(10));
    if (porPn.length) {
      const ms = await q(supabase.from('itens_mestre').select('*').in('id', porPn.map((x) => x.item_mestre_id)).eq('ativo', true).order('id', { ascending: true }));
      if (ms.length) return { mestre: ms[0], como: 'pn', pnN, chave, tokens };
    }
  }
  if (!chave) return { mestre: null, pnN, chave, tokens };
  let parecido = null;
  const mesmos = await q(supabase.from('itens_mestre').select('*').eq('chave', chave).eq('ativo', true).order('id', { ascending: true }).limit(20));
  if (mesmos.length) {
    const pns = await pnsDosMestres(mesmos.map((m) => m.id));
    const ok = mesmos.find((m) => !pnN || !(pns[String(m.id)] || []).length || (pns[String(m.id)] || []).includes(pnN));
    if (ok) return { mestre: ok, como: 'chave', pnN, chave, tokens };
    parecido = { mestre: mesmos[0], semelhanca: 1, motivo: 'pn_diferente' };
  }
  if (!parecido && tokens.length) {
    const candidatos = await q(supabase.from('itens_mestre').select('id, nome, chave, tokens').overlaps('tokens', tokens).eq('ativo', true).limit(200));
    for (const c of candidatos) {
      const s = semelhanca(tokens, c.tokens || []);
      if (s >= LIMIAR_PARECIDO && (!parecido || s > parecido.semelhanca)) parecido = { mestre: c, semelhanca: s, motivo: 'parecido' };
    }
  }
  return { mestre: null, parecido, pnN, chave, tokens };
}

async function guardarPn(mestreId, pnN, pnRaw, marca) {
  if (!pnN || pnN.length < 3) return;
  const ja = await q(supabase.from('item_mestre_pns').select('id').eq('item_mestre_id', mestreId).eq('pn_normalizado', pnN).limit(1));
  if (!ja.length) await supabase.from('item_mestre_pns').insert({ item_mestre_id: mestreId, pn_normalizado: pnN, pn_raw: pnRaw || null, marca: marca || null });
}

// Liga uma linha (fornecedor_produtos ou catalogo_itens) ao mestre. criar=false: só liga se achar por PN/chave.
async function vincular(dados, alvo, { criar = true } = {}) {
  const r = await encontrar(dados);
  let mestreId = r.mestre?.id || null; let como = r.como || null;
  if (mestreId) {
    await guardarPn(mestreId, r.pnN, dados.pn, dados.marca);
  } else if (criar && r.chave) {
    const [novo] = await q(supabase.from('itens_mestre').insert({
      nome: String(dados.nome).trim().slice(0, 300), chave: r.chave, tokens: r.tokens,
      categoria: dados.categoria || null, unidade: dados.unidade || null, ativo: true,
    }).select());
    mestreId = novo.id; como = 'novo';
    await guardarPn(mestreId, r.pnN, dados.pn, dados.marca);
    if (r.parecido) {
      como = 'revisao';
      await supabase.from('item_mestre_revisoes').insert({ item_mestre_id: mestreId, candidato_id: r.parecido.mestre.id, motivo: r.parecido.motivo, semelhanca: r.parecido.semelhanca, status: 'pendente' });
    }
  }
  if (alvo?.tabela && alvo?.id != null) {
    await supabase.from(alvo.tabela).update(mestreId ? { item_mestre_id: mestreId, vinculo_mestre: como } : { vinculo_mestre: 'sem' }).eq('id', alvo.id);
  }
  return { item_mestre_id: mestreId, como: como || 'sem' };
}

// ─── Q14: 🔎 conferência do upload ──────────────────────────────────────────
// Depois do upload, o que pede atenção fica "em conferência" (não aparece na cotação) até alguém decidir:
//   variacao     → preço mudou mais de 50% em relação ao anterior do próprio fornecedor
//   fora_padrao  → preço acima do dobro / abaixo da metade da mediana dos outros fornecedores do mesmo mestre
//   parecido     → nome só parecido com outro item mestre (é o mesmo?)
//   pn_diferente → o fornecedor disse "é o mesmo", mas o PN dele não bate com os PNs do mestre → só a plataforma decide
// Etapa 'fornecedor': ele confere no portal; sem resposta em 7 dias → etapa 'plataforma' (Console: aprovar | corrigir | ignorar).
// Importação feita pela plataforma já nasce na etapa 'plataforma'. Ignorado não carrega e não volta se a linha vier igual.
const VARIACAO_MAX = 0.5; const FATOR_PADRAO = 2; const DIAS_ESCALAR = 7;

async function prodPorId(id) { const [p] = await q(supabase.from('fornecedor_produtos').select('*').eq('id', id)); return p || null; }
async function revisaoPendente(mestreId) {
  if (!mestreId) return null;
  const [r] = await q(supabase.from('item_mestre_revisoes').select('*').eq('item_mestre_id', mestreId).eq('status', 'pendente').order('id', { ascending: true }).limit(1));
  return r || null;
}
const mediana = (v) => { const o = [...v].sort((a, b) => a - b); const m = Math.floor(o.length / 2); return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2; };

async function avaliar(prodId, { precoAnterior = null, etapa = 'fornecedor' } = {}) {
  const p = await prodPorId(prodId); if (!p) return 0;
  const preco = Number(p.preco_unitario); const motivos = [];
  const ant = Number(precoAnterior);
  if (ant > 0 && Math.abs(preco - ant) / ant > VARIACAO_MAX) motivos.push({ tipo: 'variacao', de: ant, para: preco, pct: Math.round(((preco - ant) / ant) * 100) });
  if (p.item_mestre_id) {
    const outros = (await q(supabase.from('fornecedor_produtos').select('fornecedor_id, preco_unitario').eq('item_mestre_id', p.item_mestre_id).eq('ativo', true).is('conferencia_status', null)))
      .filter((o) => String(o.fornecedor_id) !== String(p.fornecedor_id)).map((o) => Number(o.preco_unitario)).filter((v) => v > 0);
    if (outros.length) {
      const m = mediana(outros);
      if (preco > m * FATOR_PADRAO) motivos.push({ tipo: 'fora_padrao', direcao: 'acima' });
      else if (preco < m / FATOR_PADRAO) motivos.push({ tipo: 'fora_padrao', direcao: 'abaixo' });
    }
    const rev = await revisaoPendente(p.item_mestre_id);
    if (rev) {
      const [sug] = await q(supabase.from('itens_mestre').select('id, nome').eq('id', rev.candidato_id));
      const pns = (await pnsDosMestres([rev.candidato_id]))[String(rev.candidato_id)] || [];
      motivos.push({ tipo: 'parecido', revisao_id: rev.id, sugerido: { id: rev.candidato_id, nome: sug?.nome || '', pns } });
    }
  }
  if (!motivos.length) {
    if (p.conferencia_status) await supabase.from('fornecedor_produtos').update({ conferencia_status: null, conferencia_etapa: null, conferencia_motivos: null }).eq('id', prodId);
    return 0;
  }
  await supabase.from('fornecedor_produtos').update({ conferencia_status: 'pendente', conferencia_etapa: etapa, conferencia_motivos: motivos, conferencia_desde: new Date().toISOString(), conferencia_resolvida_por: null, conferencia_resolvida_em: null }).eq('id', prodId);
  return motivos.length;
}

// Lista de preços de um fornecedor (upload do fornecedor no portal ou importação pelo admin da plataforma).
// Upsert por (fornecedor, PN normalizado) → liga ao mestre (linhas com a mesma chave em sequência, para não criar
// dois mestres iguais no mesmo upload) → conferência (Q14).
async function gravarProdutos(DB, fornecedorId, produtos, { etapa = 'fornecedor' } = {}) {
  const linhas = produtos.map((p, idx) => ({ ...p, _linha: idx + 1 }));
  const resultados = [];
  for (let i = 0; i < linhas.length; i += 20) {
    resultados.push(...await Promise.all(linhas.slice(i, i + 20).map(async (item) => {
      const { _linha, pn, nome, descricao, categoria, marca, preco_unitario, unidade } = item;
      if (!nome || preco_unitario === undefined || preco_unitario === null || preco_unitario === '') return { linha: _linha, status: 'erro', motivo: 'nome e preco_unitario são obrigatórios' };
      const preco = parseFloat(String(preco_unitario).replace(',', '.'));
      if (isNaN(preco) || preco <= 0) return { linha: _linha, status: 'erro', motivo: 'preco_unitario inválido' };
      const pnN = normalizarPn(pn);
      const valores = { nome_raw: nome, descricao_raw: descricao || null, categoria: categoria || null, marca: marca || null, preco_unitario: preco, unidade: unidade || null, ativo: true, atualizado_em: new Date() };
      const dados = { nome, pn, marca, categoria, unidade };
      try {
        if (pnN) {
          const existentes = await DB.select('fornecedor_produtos', { fornecedor_id: fornecedorId, pn_normalizado: pnN });
          if (existentes.length > 0) {
            const ex = existentes[0];
            const mesmaChave = chaveNome(ex.nome_raw).chave === chaveNome(nome).chave;
            if (ex.conferencia_status === 'ignorado' && mesmaChave && Number(ex.preco_unitario) === preco) {
              return { linha: _linha, status: 'ignorado', id: ex.id }; // já recusado antes e veio igual: não volta para ninguém
            }
            await DB.update('fornecedor_produtos', ex.id, valores);
            return { linha: _linha, status: 'atualizado', id: ex.id, religar: !ex.item_mestre_id || !mesmaChave, conferir: true, precoAnterior: (ex.conferencia_status && (ex.conferencia_motivos || []).find((m) => m.tipo === 'variacao')?.de) || Number(ex.preco_unitario), dados }; // preço em conferência/ignorado não vira referência
          }
        }
        const novo = await DB.insert('fornecedor_produtos', { fornecedor_id: fornecedorId, pn_raw: pn || null, ...valores });
        return { linha: _linha, status: 'criado', id: novo.id, religar: true, conferir: true, dados };
      } catch (err) { return { linha: _linha, status: 'erro', motivo: err.message }; }
    })));
  }
  const mestre = { pn: 0, chave: 0, novo: 0, revisao: 0, falhou: 0 };
  const grupos = {};
  for (const r of resultados) if (r.religar) (grupos[chaveNome(r.dados.nome).chave] ||= []).push(r);
  const listas = Object.values(grupos);
  for (let i = 0; i < listas.length; i += 10) {
    await Promise.all(listas.slice(i, i + 10).map(async (lista) => {
      for (const r of lista) {
        try { const v = await vincular(r.dados, { tabela: 'fornecedor_produtos', id: r.id }); if (mestre[v.como] != null) mestre[v.como]++; } catch (e) { mestre.falhou++; if (mestre.falhou === 1) console.error('⚠️ [item mestre]', e.message); }
      }
    }));
  }
  let conferir = 0;
  const aConferir = resultados.filter((r) => r.conferir);
  for (let i = 0; i < aConferir.length; i += 10) {
    const ns = await Promise.all(aConferir.slice(i, i + 10).map((r) => avaliar(r.id, { precoAnterior: r.precoAnterior, etapa }).catch((e) => { console.error('⚠️ [conferência]', e.message); return 0; })));
    conferir += ns.filter((n) => n > 0).length;
  }
  for (const r of resultados) { delete r.religar; delete r.dados; delete r.conferir; delete r.precoAnterior; }
  const erros = resultados.filter((r) => r.status === 'erro');
  return {
    ok: true, total_enviado: produtos.length,
    criados: resultados.filter((r) => r.status === 'criado').length,
    atualizados: resultados.filter((r) => r.status === 'atualizado').length,
    ignorados: resultados.filter((r) => r.status === 'ignorado').length,
    erros: erros.length, detalhe_erros: erros, item_mestre: mestre, em_conferencia: conferir,
  };
}

// Corrige nome / PN / preço de um produto em conferência (fornecedor ou plataforma) e religa se mudou nome ou PN.
async function corrigirProduto(p, { nome, pn, preco }) {
  const upd = {};
  if (nome != null && String(nome).trim()) upd.nome_raw = String(nome).trim();
  if (pn !== undefined) upd.pn_raw = String(pn || '').trim() || null;
  if (preco != null && preco !== '') { const v = parseFloat(String(preco).replace(',', '.')); if (isNaN(v) || v <= 0) return { status: 400, erro: 'Preço inválido.' }; upd.preco_unitario = v; }
  if (!Object.keys(upd).length) return { status: 400, erro: 'Nada para corrigir.' };
  upd.atualizado_em = new Date().toISOString();
  await supabase.from('fornecedor_produtos').update(upd).eq('id', p.id);
  const mudouNome = upd.nome_raw && chaveNome(upd.nome_raw).chave !== chaveNome(p.nome_raw).chave;
  const mudouPn = upd.pn_raw !== undefined && normalizarPn(upd.pn_raw) !== normalizarPn(p.pn_raw);
  if (mudouNome || mudouPn) {
    const rev = await revisaoPendente(p.item_mestre_id);
    if (rev) await supabase.from('item_mestre_revisoes').update({ status: 'descartada', resolvido_em: new Date().toISOString(), resolvido_por: 'correção' }).eq('id', rev.id);
    const n = await prodPorId(p.id);
    await vincular({ nome: n.nome_raw, pn: n.pn_raw, marca: n.marca, categoria: n.categoria, unidade: n.unidade }, { tabela: 'fornecedor_produtos', id: p.id });
  }
  return { ok: true };
}

const liberar = (id, quem) => supabase.from('fornecedor_produtos').update({ conferencia_status: null, conferencia_etapa: null, conferencia_motivos: null, conferencia_resolvida_por: quem, conferencia_resolvida_em: new Date().toISOString() }).eq('id', id);
const motivoDe = (p, tipo) => (Array.isArray(p.conferencia_motivos) ? p.conferencia_motivos : []).find((m) => m.tipo === tipo) || null;

// Portal do fornecedor: só o que é dele; sem nome nem preço de outro fornecedor.
async function conferenciaDoFornecedor(fornecedorId) {
  const ps = await q(supabase.from('fornecedor_produtos').select('*').eq('fornecedor_id', fornecedorId).eq('conferencia_status', 'pendente').order('id', { ascending: true }));
  return {
    dias_para_plataforma: DIAS_ESCALAR,
    itens: ps.map((p) => ({
      id: p.id, nome: p.nome_raw, pn: p.pn_raw, preco: Number(p.preco_unitario), unidade: p.unidade, etapa: p.conferencia_etapa, desde: p.conferencia_desde,
      motivos: (p.conferencia_motivos || []).map((m) => (m.tipo === 'parecido' || m.tipo === 'pn_diferente' ? { tipo: m.tipo, sugerido: { nome: m.sugerido?.nome, pns: m.sugerido?.pns || [] } } : m)),
    })),
  };
}

async function conferirFornecedor(fornecedorId, prodId, body = {}) {
  const p = await prodPorId(prodId);
  if (!p || String(p.fornecedor_id) !== String(fornecedorId)) return { status: 404, erro: 'Produto não encontrado.' };
  if (p.conferencia_status !== 'pendente') return { status: 409, erro: 'Este produto não está em conferência.' };
  if (p.conferencia_etapa !== 'fornecedor') return { status: 409, erro: 'Este produto já foi para a análise da plataforma.' };
  if (body.acao === 'corrigir') {
    const r = await corrigirProduto(p, body); if (r.erro) return r;
    const n = await avaliar(p.id, { precoAnterior: motivoDe(p, 'variacao')?.de ?? null, etapa: 'fornecedor' }); // compara com o preço de antes do upload, nunca com o que ele está corrigindo
    return { ok: true, mensagem: n ? 'Corrigido — ainda há ponto para conferir.' : 'Corrigido e liberado para as cotações.', pendente: n > 0 };
  }
  if (body.acao !== 'confirmar') return { status: 400, erro: 'Ação inválida.' };
  const par = motivoDe(p, 'parecido');
  if (par) {
    if (typeof body.mesmo !== 'boolean') return { status: 400, erro: 'Diga se é o mesmo item.' };
    if (!body.mesmo) await resolverRevisao(par.revisao_id, 'separar', { nome: 'fornecedor' });
    else {
      const pnN = normalizarPn(p.pn_raw); const pns = par.sugerido?.pns || [];
      if (pnN && pns.length && !pns.includes(pnN)) {
        await supabase.from('fornecedor_produtos').update({ conferencia_etapa: 'plataforma', conferencia_motivos: [...(p.conferencia_motivos || []).filter((m) => m.tipo !== 'parecido'), { ...par, tipo: 'pn_diferente' }] }).eq('id', p.id);
        return { ok: true, mensagem: 'Seu PN é diferente do PN deste item — a plataforma vai confirmar antes de liberar.', pendente: true };
      }
      await resolverRevisao(par.revisao_id, 'juntar', { nome: 'fornecedor' });
    }
  }
  await liberar(p.id, 'fornecedor');
  return { ok: true, mensagem: 'Confirmado e liberado para as cotações.', pendente: false };
}

async function escalarVencidos() {
  const limite = new Date(Date.now() - DIAS_ESCALAR * 864e5).toISOString();
  await supabase.from('fornecedor_produtos').update({ conferencia_etapa: 'plataforma' }).eq('conferencia_status', 'pendente').eq('conferencia_etapa', 'fornecedor').lt('conferencia_desde', limite);
}

async function conferenciaPlataforma() {
  await escalarVencidos();
  const ps = await q(supabase.from('fornecedor_produtos').select('*').eq('conferencia_status', 'pendente').eq('conferencia_etapa', 'plataforma').order('id', { ascending: true }).limit(300));
  const fids = [...new Set(ps.map((p) => p.fornecedor_id))];
  const forns = fids.length ? await q(supabase.from('fornecedores').select('id, nome, nome_fantasia, tipo').in('id', fids)) : [];
  const fn = Object.fromEntries(forns.map((f) => [String(f.id), f]));
  const sugIds = ps.flatMap((p) => (p.conferencia_motivos || []).map((m) => m.sugerido?.id)).filter(Boolean);
  const det = await detalhesMestres([...new Set(sugIds)]);
  return {
    itens: ps.map((p) => ({
      id: p.id, fornecedor: fn[String(p.fornecedor_id)]?.nome || fn[String(p.fornecedor_id)]?.nome_fantasia || `#${p.fornecedor_id}`, fornecedor_tipo: fn[String(p.fornecedor_id)]?.tipo || null,
      nome: p.nome_raw, pn: p.pn_raw, preco: Number(p.preco_unitario), unidade: p.unidade, desde: p.conferencia_desde,
      motivos: (p.conferencia_motivos || []).map((m) => (m.sugerido?.id ? { ...m, mestre: det[String(m.sugerido.id)] || null } : m)),
    })),
  };
}

async function resolverPlataforma(prodId, body = {}, admin) {
  const quem = admin?.email || admin?.nome || 'plataforma';
  const p = await prodPorId(prodId);
  if (!p) return { status: 404, erro: 'Produto não encontrado.' };
  if (p.conferencia_status !== 'pendente') return { status: 409, erro: 'Este produto não está mais em conferência.' };
  const par = motivoDe(p, 'parecido') || motivoDe(p, 'pn_diferente');
  if (body.acao === 'ignorar') {
    if (par?.revisao_id) await supabase.from('item_mestre_revisoes').update({ status: 'descartada', resolvido_em: new Date().toISOString(), resolvido_por: quem }).eq('id', par.revisao_id).eq('status', 'pendente');
    await supabase.from('fornecedor_produtos').update({ conferencia_status: 'ignorado', conferencia_resolvida_por: quem, conferencia_resolvida_em: new Date().toISOString() }).eq('id', p.id);
    return { ok: true, mensagem: 'Ignorado — não carrega no catálogo. Se vier igual de novo, continua ignorado.' };
  }
  if (body.acao === 'corrigir') {
    const r = await corrigirProduto(p, body); if (r.erro) return r;
    const n = await avaliar(p.id, { etapa: 'plataforma' });
    const atual = await prodPorId(p.id);
    if (n && motivoDe(atual, 'parecido')) return { ok: true, mensagem: 'Corrigido — o nome ainda parece com outro item: diga se é o mesmo.', pendente: true };
    await liberar(p.id, quem);
    return { ok: true, mensagem: 'Corrigido e liberado.' };
  }
  if (body.acao !== 'aprovar') return { status: 400, erro: 'Ação inválida.' };
  if (par?.revisao_id) {
    if (typeof body.mesmo !== 'boolean') return { status: 400, erro: 'Diga se é o mesmo item.' };
    const [rev] = await q(supabase.from('item_mestre_revisoes').select('status').eq('id', par.revisao_id));
    if (rev?.status === 'pendente') await resolverRevisao(par.revisao_id, body.mesmo ? 'juntar' : 'separar', admin);
  }
  await liberar(p.id, quem);
  return { ok: true, mensagem: 'Aprovado e liberado.' };
}

// Preços dos catálogos de fornecedor para um item (via mestre), só de fornecedores que a empresa pode usar.
// catItem: linha de catalogo_itens (ou null) · nome/codigo: do item pedido quando não há catálogo.
async function ofertas({ catItem, nome, codigo, visiveis }) {
  let mestreId = catItem?.item_mestre_id || null;
  if (!mestreId) {
    const dados = { nome: catItem?.nome || nome, pn: catItem?.codigo || codigo };
    if (!dados.nome && !dados.pn) return { item_mestre_id: null, ofertas: [] };
    const v = catItem?.id != null ? await vincular(dados, { tabela: 'catalogo_itens', id: catItem.id }, { criar: false }) : await encontrar(dados).then((r) => ({ item_mestre_id: r.mestre?.id || null }));
    mestreId = v.item_mestre_id;
  }
  if (!mestreId) return { item_mestre_id: null, ofertas: [] };
  const prods = await q(supabase.from('fornecedor_produtos').select('*').eq('item_mestre_id', mestreId).eq('ativo', true).is('conferencia_status', null)); // Q14: em conferência / ignorado não entra
  const melhor = {};
  for (const p of prods) {
    const f = visiveis[String(p.fornecedor_id)]; if (!f) continue;
    const k = String(p.fornecedor_id);
    if (!melhor[k] || Number(p.preco_unitario) < Number(melhor[k].preco_unitario)) melhor[k] = { ...p, _f: f };
  }
  const lista = Object.values(melhor).sort((a, b) => Number(a.preco_unitario) - Number(b.preco_unitario)).map((p) => ({
    fornecedor_produto_id: p.id, fornecedor_id: p.fornecedor_id, fornecedor_nome: p._f.nome || p._f.nome_fantasia, tipo: p._f.tipo || 'local',
    nome_ofertado: p.nome_raw, pn: p.pn_raw || null, preco_unitario: Number(p.preco_unitario), unidade: p.unidade || null, atualizado_em: p.atualizado_em || null,
    tipo_match: 'mestre', vinculo: p.vinculo_mestre || null,
  }));
  return { item_mestre_id: mestreId, ofertas: lista };
}

// ─── Console da Plataforma ──────────────────────────────────────────────────
async function conta(tabela, f) { let p = supabase.from(tabela).select('id', { count: 'exact', head: true }); p = f ? f(p) : p; const { count, error } = await p; if (error) throw new Error(error.message); return count || 0; }

async function resumo() {
  await escalarVencidos().catch(() => {});
  const [mestres, ligados, semLigacao, pendentes, globais, confForn] = await Promise.all([
    conta('itens_mestre', (p) => p.eq('ativo', true)),
    conta('fornecedor_produtos', (p) => p.not('item_mestre_id', 'is', null).eq('ativo', true)),
    conta('fornecedor_produtos', (p) => p.is('item_mestre_id', null).eq('ativo', true)),
    conta('fornecedor_produtos', (p) => p.eq('conferencia_status', 'pendente').eq('conferencia_etapa', 'plataforma')),
    q(supabase.from('fornecedores').select('id, nome, nome_fantasia, ativo').eq('tipo', 'global')),
    conta('fornecedor_produtos', (p) => p.eq('conferencia_status', 'pendente').eq('conferencia_etapa', 'fornecedor')),
  ]);
  return { mestres, produtos_ligados: ligados, produtos_sem_ligacao: semLigacao, conferencia_plataforma: pendentes, conferencia_fornecedores: confForn, globais: globais.sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR')) };
}

async function detalhesMestres(ids) {
  if (!ids.length) return {};
  const [ms, pns, prods] = await Promise.all([
    q(supabase.from('itens_mestre').select('*').in('id', ids)),
    pnsDosMestres(ids),
    q(supabase.from('fornecedor_produtos').select('id, fornecedor_id, nome_raw, pn_raw, preco_unitario, item_mestre_id').in('item_mestre_id', ids).eq('ativo', true)),
  ]);
  const fids = [...new Set(prods.map((p) => p.fornecedor_id))];
  const forns = fids.length ? await q(supabase.from('fornecedores').select('id, nome, nome_fantasia').in('id', fids)) : [];
  const fn = Object.fromEntries(forns.map((f) => [String(f.id), f.nome || f.nome_fantasia]));
  const out = {};
  for (const m of ms) {
    const ps = prods.filter((p) => String(p.item_mestre_id) === String(m.id));
    out[String(m.id)] = { id: m.id, nome: m.nome, chave: m.chave, ativo: m.ativo, pns: pns[String(m.id)] || [], total_produtos: ps.length,
      produtos: ps.slice(0, 6).map((p) => ({ fornecedor: fn[String(p.fornecedor_id)] || `#${p.fornecedor_id}`, nome: p.nome_raw, pn: p.pn_raw, preco: Number(p.preco_unitario) })) };
  }
  return out;
}

async function listarRevisoes({ status = 'pendente', limite = 100 } = {}) {
  let p = supabase.from('item_mestre_revisoes').select('*').order('id', { ascending: true }).limit(Math.min(Number(limite) || 100, 300));
  if (status !== 'todas') p = p.eq('status', status);
  const revs = await q(p);
  const det = await detalhesMestres([...new Set(revs.flatMap((r) => [r.item_mestre_id, r.candidato_id]))]);
  return { itens: revs.map((r) => ({ ...r, novo: det[String(r.item_mestre_id)] || null, existente: det[String(r.candidato_id)] || null })) };
}

async function resolverRevisao(id, acao, admin) {
  const [rev] = await q(supabase.from('item_mestre_revisoes').select('*').eq('id', id));
  if (!rev) return { status: 404, erro: 'Revisão não encontrada.' };
  if (rev.status !== 'pendente') return { status: 409, erro: 'Esta revisão já foi resolvida.' };
  const quem = admin?.email || admin?.nome || null; const agora = new Date().toISOString();
  if (acao === 'separar') {
    await supabase.from('item_mestre_revisoes').update({ status: 'separado', resolvido_em: agora, resolvido_por: quem }).eq('id', id);
    return { ok: true, mensagem: 'Mantidos como itens diferentes.' };
  }
  if (acao !== 'juntar') return { status: 400, erro: 'Ação inválida.' };
  const de = rev.item_mestre_id, para = rev.candidato_id;
  const [destino] = await q(supabase.from('itens_mestre').select('*').eq('id', para));
  if (!destino || destino.ativo === false) return { status: 409, erro: 'O item existente foi juntado a outro. Atualize a lista.' };
  await supabase.from('fornecedor_produtos').update({ item_mestre_id: para, vinculo_mestre: 'manual' }).eq('item_mestre_id', de);
  await supabase.from('catalogo_itens').update({ item_mestre_id: para, vinculo_mestre: 'manual' }).eq('item_mestre_id', de);
  const pns = await q(supabase.from('item_mestre_pns').select('*').eq('item_mestre_id', de));
  for (const x of pns) await guardarPn(para, x.pn_normalizado, x.pn_raw, x.marca);
  await supabase.from('item_mestre_pns').delete().eq('item_mestre_id', de);
  await supabase.from('itens_mestre').update({ ativo: false, fundido_em: para, atualizado_em: agora }).eq('id', de);
  await supabase.from('item_mestre_revisoes').update({ status: 'juntado', resolvido_em: agora, resolvido_por: quem }).eq('id', id);
  await supabase.from('item_mestre_revisoes').update({ status: 'descartada', resolvido_em: agora, resolvido_por: quem }).eq('status', 'pendente').or(`item_mestre_id.eq.${de},candidato_id.eq.${de}`);
  return { ok: true, mensagem: `Juntado em "${destino.nome}".` };
}

// Rotina: liga o que já estava cadastrado antes do Q13 (em lotes — rode até "restantes = 0").
async function vincularExistentes({ lote = 300 } = {}) {
  const n = Math.min(Math.max(Number(lote) || 300, 1), 1000);
  const prods = await q(supabase.from('fornecedor_produtos').select('*').is('item_mestre_id', null).eq('ativo', true).order('id', { ascending: true }).limit(n));
  const cont = { pn: 0, chave: 0, novo: 0, revisao: 0, sem: 0, falhou: 0 };
  for (const p of prods) {
    try { const v = await vincular({ nome: p.nome_raw, pn: p.pn_raw, marca: p.marca, categoria: p.categoria, unidade: p.unidade }, { tabela: 'fornecedor_produtos', id: p.id }); cont[v.como]++; if (v.como === 'revisao') await avaliar(p.id, { etapa: 'plataforma' }); } catch (e) { cont.falhou++; }
  }
  const cats = await q(supabase.from('catalogo_itens').select('id, nome, codigo').is('item_mestre_id', null).is('vinculo_mestre', null).order('id', { ascending: true }).limit(n));
  const contCat = { pn: 0, chave: 0, sem: 0, falhou: 0 };
  for (const c of cats) {
    try { const v = await vincular({ nome: c.nome, pn: c.codigo }, { tabela: 'catalogo_itens', id: c.id }, { criar: false }); contCat[v.como] = (contCat[v.como] || 0) + 1; } catch (e) { contCat.falhou++; }
  }
  const restantes = await conta('fornecedor_produtos', (p) => p.is('item_mestre_id', null).eq('ativo', true));
  const restantesCat = await conta('catalogo_itens', (p) => p.is('item_mestre_id', null).is('vinculo_mestre', null));
  return { produtos: { processados: prods.length, ...cont, restantes }, catalogos_empresas: { processados: cats.length, ...contCat, restantes: restantesCat } };
}

async function buscarMestres(termo) {
  const t = String(termo || '').trim(); if (t.length < 2) return { itens: [] };
  const pnN = normalizarPn(t); const { tokens } = chaveNome(t);
  const ids = new Set();
  if (pnN.length >= 3) (await q(supabase.from('item_mestre_pns').select('item_mestre_id').eq('pn_normalizado', pnN).limit(20))).forEach((x) => ids.add(x.item_mestre_id));
  if (tokens.length) {
    const cands = await q(supabase.from('itens_mestre').select('id, tokens').overlaps('tokens', tokens).eq('ativo', true).limit(300));
    cands.map((c) => [c.id, semelhanca(tokens, c.tokens || [])]).filter(([, s]) => s >= 0.5).sort((a, b) => b[1] - a[1]).slice(0, 30).forEach(([id]) => ids.add(id));
  }
  const det = await detalhesMestres([...ids]);
  return { itens: [...ids].map((id) => det[String(id)]).filter(Boolean) };
}

module.exports = { avaliar, conferenciaDoFornecedor, conferirFornecedor, conferenciaPlataforma, resolverPlataforma, escalarVencidos, normalizarPn, chaveNome, semelhanca, encontrar, vincular, gravarProdutos, ofertas, resumo, listarRevisoes, resolverRevisao, vincularExistentes, buscarMestres };
