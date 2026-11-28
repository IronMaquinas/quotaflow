// Q14: 🔎 Conferência do upload — o fornecedor resolve o que pede atenção na lista de preços dele
//   (preço que mudou muito, preço fora do padrão do mercado, nome parecido com um item já cadastrado).
//   Enquanto está em conferência, o produto não aparece nas cotações. Nunca mostra nome nem preço de outro fornecedor.
import { useEffect, useState } from 'react';
import apiService from '../../services/apiService';

const brl = (v) => (v == null ? '—' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));

function textoMotivo(m) {
  if (m.tipo === 'variacao') return `O preço mudou ${m.pct > 0 ? '+' : ''}${m.pct}% (era ${brl(m.de)}, agora ${brl(m.para)}). Está certo?`;
  if (m.tipo === 'fora_padrao') return `O preço está bem ${m.direcao === 'acima' ? 'acima' : 'abaixo'} do padrão de mercado para este item. Está certo?`;
  if (m.tipo === 'parecido') return `Parece ser o item "${m.sugerido?.nome}"${m.sugerido?.pns?.length ? ` (PN ${m.sugerido.pns.join(', ')})` : ''}. É o mesmo produto?`;
  if (m.tipo === 'pn_diferente') return `Você disse que é o mesmo que "${m.sugerido?.nome}", mas o PN é diferente — a plataforma vai confirmar.`;
  return m.tipo;
}

export default function ConferenciaUpload({ C, s, atualizar, onMudou }) {
  const [d, setD] = useState(null);
  const [aberto, setAberto] = useState(true);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState({});
  const [msg, setMsg] = useState(null);
  const [ocupado, setOcupado] = useState(null);

  const carregar = () => apiService.get('/fornecedor/produtos/conferencia').then(setD).catch(() => setD({ itens: [] }));
  useEffect(() => { carregar(); }, [atualizar]);

  const enviar = async (item, corpo) => {
    setOcupado(item.id); setMsg(null);
    try {
      const r = await apiService.post(`/fornecedor/produtos/${item.id}/conferencia`, corpo);
      setMsg({ ok: true, texto: `${item.nome}: ${r.mensagem}` }); setEditando(null);
      await carregar(); onMudou && onMudou();
    } catch (e) { setMsg({ ok: false, texto: e.message }); } finally { setOcupado(null); }
  };

  const itens = d?.itens || [];
  if (!itens.length) return msg ? <div style={{ fontSize: 12, color: msg.ok ? C.success : C.danger, marginBottom: 12 }}>{msg.ok ? '✓' : '⚠'} {msg.texto}</div> : null;
  const meus = itens.filter((i) => i.etapa === 'fornecedor'); const naPlataforma = itens.filter((i) => i.etapa !== 'fornecedor');

  return (
    <div style={{ ...s.card, padding: 14, marginBottom: 16, borderLeft: `4px solid ${C.warn}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center', cursor: 'pointer' }} onClick={() => setAberto((a) => !a)}>
        <div style={{ fontSize: 14, fontWeight: 700, color: C.text }}>🔎 Conferir upload — {meus.length} item(ns) aguardando você{naPlataforma.length ? ` · ${naPlataforma.length} com a plataforma` : ''}</div>
        <span style={{ color: C.muted, fontSize: 12 }}>{aberto ? '▲' : '▼'}</span>
      </div>
      {aberto && <>
        <div style={{ fontSize: 12, color: C.textSub || C.muted, margin: '6px 0 10px', lineHeight: 1.5 }}>
          Estes itens ainda <b>não aparecem nas cotações</b>. Confirme ou corrija. Sem resposta em {d?.dias_para_plataforma || 7} dias, eles vão para a análise da plataforma, que pode aprovar, corrigir ou não carregar o item.
        </div>
        {msg && <div style={{ fontSize: 12, color: msg.ok ? C.success : C.danger, marginBottom: 8 }}>{msg.ok ? '✓' : '⚠'} {msg.texto}</div>}
        {meus.map((it) => {
          const parecido = it.motivos.some((m) => m.tipo === 'parecido');
          return (
            <div key={it.id} style={{ borderTop: `1px solid ${C.border}`, padding: '10px 0' }}>
              <div style={{ fontWeight: 600, color: C.text, fontSize: 13, overflowWrap: 'anywhere' }}>{it.nome} <span style={{ color: C.muted, fontWeight: 400 }}>· {it.pn ? `PN ${it.pn}` : 'sem PN'} · {brl(it.preco)}{it.unidade ? ` / ${it.unidade}` : ''}</span></div>
              {it.motivos.map((m, k) => <div key={k} style={{ fontSize: 12, color: C.warn, marginTop: 3 }}>• {textoMotivo(m)}</div>)}
              {editando === it.id ? (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                  <input value={form.nome} onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))} placeholder="Nome" style={{ ...s.input, flex: '2 1 200px', marginBottom: 0 }} />
                  <input value={form.pn} onChange={(e) => setForm((f) => ({ ...f, pn: e.target.value }))} placeholder="PN" style={{ ...s.input, flex: '1 1 110px', marginBottom: 0 }} />
                  <input value={form.preco} onChange={(e) => setForm((f) => ({ ...f, preco: e.target.value.replace(/[^\d,.]/g, '') }))} placeholder="Preço" inputMode="decimal" style={{ ...s.input, flex: '1 1 90px', marginBottom: 0 }} />
                  <button type="button" disabled={ocupado === it.id} onClick={() => enviar(it, { acao: 'corrigir', ...form })} style={{ ...s.btn(true), padding: '6px 12px', fontSize: 12 }}>Salvar correção</button>
                  <button type="button" onClick={() => setEditando(null)} style={{ ...s.btn(false), padding: '6px 12px', fontSize: 12 }}>Voltar</button>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                  {parecido ? <>
                    <button type="button" disabled={ocupado === it.id} onClick={() => enviar(it, { acao: 'confirmar', mesmo: true })} style={{ ...s.btn(true), padding: '6px 12px', fontSize: 12 }}>✓ É o mesmo{it.motivos.length > 1 ? ' (e o preço está certo)' : ''}</button>
                    <button type="button" disabled={ocupado === it.id} onClick={() => enviar(it, { acao: 'confirmar', mesmo: false })} style={{ ...s.btn(false), padding: '6px 12px', fontSize: 12 }}>É outro produto{it.motivos.length > 1 ? ' (preço certo)' : ''}</button>
                  </> : <button type="button" disabled={ocupado === it.id} onClick={() => enviar(it, { acao: 'confirmar' })} style={{ ...s.btn(true), padding: '6px 12px', fontSize: 12 }}>✓ Está certo</button>}
                  <button type="button" onClick={() => { setEditando(it.id); setForm({ nome: it.nome || '', pn: it.pn || '', preco: String(it.preco ?? '').replace('.', ',') }); }} style={{ ...s.btn(false), padding: '6px 12px', fontSize: 12 }}>✎ Corrigir</button>
                </div>
              )}
            </div>
          );
        })}
        {naPlataforma.map((it) => (
          <div key={it.id} style={{ borderTop: `1px solid ${C.border}`, padding: '8px 0', fontSize: 12, color: C.muted }}>
            ⏳ {it.nome}{it.pn ? ` (PN ${it.pn})` : ''} · {brl(it.preco)} — em análise pela plataforma
          </div>
        ))}
      </>}
    </div>
  );
}
