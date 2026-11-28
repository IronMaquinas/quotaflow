// services/ajusteEstoque.js — Q7b: 📋 ajuste de inventário com rastro
//   Antes, editar o item gravava o novo saldo direto (sem movimento, sem motivo, sem mexer no endereço) — o saldo total
//   deixava de bater com a soma dos endereços e ninguém sabia quem mudou. Agora todo ajuste: exige motivo, mexe no
//   endereço (o único, ou o escolhido), não deixa endereço negativo e grava a movimentação "ajuste" com de → para.
const r4 = (v) => Math.round(v * 10000) / 10000;
const n = (v) => parseFloat(v) || 0;

async function ajustarSaldo(DB, tenantId, item, novoSaldo, { motivo, endereco = null, usuarioId = null, numero = null } = {}) {
  const novo = r4(n(novoSaldo));
  if (!(novo >= 0)) return { status: 400, erro: 'O saldo não pode ser negativo' };
  const atual = n(item.saldo_atual);
  const delta = r4(novo - atual);
  if (Math.abs(delta) < 1e-9) return { ok: true, sem_mudanca: true };
  const m = String(motivo || '').trim();
  if (m.length < 10) return { status: 400, codigo: 'ajuste_motivo', erro: 'Informe o motivo do ajuste (mín. 10 caracteres) — ex.: "inventário de 28/11, contagem física"' };
  const ends = ((await DB.select('itens_consumo_enderecos', { item_consumo_id: item.id, tenant_id: tenantId }, tenantId)) || []);
  let alvo = null;
  if (ends.length) {
    alvo = endereco ? ends.find((e) => e.endereco === endereco) : ends.length === 1 ? ends[0] : null;
    if (!alvo) return { status: 409, codigo: 'ajuste_endereco', erro: endereco ? `O item não tem o endereço "${endereco}"` : 'O item está em mais de um endereço — escolha em qual endereço foi a diferença', enderecos: ends.map((e) => ({ endereco: e.endereco, saldo: n(e.saldo) })) };
    if (n(alvo.saldo) + delta < -1e-9) return { status: 409, erro: `O endereço ${alvo.endereco} tem ${n(alvo.saldo)} — não dá para tirar ${Math.abs(delta)} dele. Escolha outro endereço ou ajuste em partes.`, enderecos: ends.map((e) => ({ endereco: e.endereco, saldo: n(e.saldo) })) };
    await DB.update('itens_consumo_enderecos', alvo.id, { saldo: r4(n(alvo.saldo) + delta), atualizado_em: new Date() }, tenantId);
  }
  await DB.update('itens_consumo', item.id, { saldo_atual: novo, atualizado_em: new Date() }, tenantId);
  const mov = await DB.insert('movimentacoes_estoque', { tenant_id: tenantId, numero_movimento: numero, item_consumo_id: item.id, tipo: 'ajuste', quantidade: Math.abs(delta),
    responsavel_id: usuarioId, observacao: `Ajuste de inventário: ${atual} → ${novo} (${delta > 0 ? '+' : ''}${delta}) — ${m}${alvo ? ` [endereço: ${alvo.endereco}]` : ''}`,
    aprovado_por: usuarioId, aprovado_em: new Date(), status: 'aprovado', numero_solicitacao: null }, tenantId);
  return { ok: true, de: atual, para: novo, delta, endereco: alvo?.endereco || null, movimentacao: mov };
}

module.exports = { ajustarSaldo };
