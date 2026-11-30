import { useState, useEffect } from 'react';
import { useOrdensVenda } from '../../hooks/useOrdensVenda';
import ModalPrompt from '../shared/ModalPrompt'; // Q7b
import apiService from '../../services/apiService'; // Q7b

export default function TelaOrdensVenda({ fmtBRL, fmtD, C, s, ocInicialId = null, onOcAberta }) {
  const { ordens, loading, erro, listar, buscarPorId, atualizarStatus } = useOrdensVenda();
  const [selected, setSelected] = useState(null);
  const [detalhes, setDetalhes] = useState(null);
  // 14e.2: aberta direto de outra tela (ex.: 🛡 Monitor de CNPJs) — abre o detalhe da OC
  useEffect(() => { if (ocInicialId) { handleAbrirDetalhes(ocInicialId).catch(() => {}); onOcAberta?.(); } }, [ocInicialId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
  const token = localStorage.getItem('access_token');
  if (token) {
    listar();
  } else {
    console.log('⏳ Aguardando token para carregar OVs...');
  }
}, []);

useEffect(() => {
  console.log('📦 Ordens recebidas (detalhado):', JSON.stringify(ordens, null, 2));
}, [ordens]);

  const handleAbrirDetalhes = async (id) => {
    const data = await buscarPorId(id);
    setDetalhes(data);
    setSelected(id);
  };

  // Q7b: ações pelo caminho da OC (sem select livre, sem window.confirm/alert) + cancelar com motivo
  const [acao, setAcao] = useState(null); // null | { tipo: 'status'|'cancelar', status?, valor, erro }
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState('');
  const recarregar = async (id) => { await listar(); if (selected === id || id) { const data = await buscarPorId(id); setDetalhes(data); } };
  const confirmarAcao = async () => {
    setOcupado(true);
    try {
      if (acao.tipo === 'cancelar') { const r = await apiService.post(`/ordens-venda/${detalhes.id}/cancelar`, { motivo: acao.valor }); setAviso(r.mensagem); }
      else { await atualizarStatus(detalhes.id, acao.status); setAviso(`${detalhes.numero}: ${ROTULO[acao.status]}`); }
      setAcao(null); await recarregar(detalhes.id);
    } catch (err) { setAcao((a) => a && { ...a, erro: err.message }); } finally { setOcupado(false); }
  };
  const ROTULO = { aprovada: 'aprovada', rejeitada: 'rejeitada', faturada: 'faturada', pendente: 'reaberta (pendente)' };
  const PROXIMOS = { pendente: ['aprovada', 'rejeitada'], rejeitada: ['pendente'], aprovada: ['faturada'], parcial_recebido: ['faturada'], recebido: ['faturada'] };
  const BOTAO = { aprovada: ['✓ Aprovar', C.success], rejeitada: ['✕ Rejeitar', C.danger], faturada: ['🧾 Marcar faturada', C.accent], pendente: ['↩ Reabrir', C.muted] };

  if (loading) return <div style={{ padding: '22px 24px', textAlign: 'center' }}>Carregando ordens...</div>;
  if (erro) return <div style={{ padding: '22px 24px', color: '#ef4444' }}>Erro: {erro}</div>;

  return (
    <div style={{ padding: '22px 24px', overflowY: 'auto', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 22 }}>
        <div>
          <div style={{ fontSize: 11, color: C.muted, letterSpacing: '0.1em' }}>ORDENS DE VENDA</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: C.text }}>Ordens de Venda</div>
        </div>
      </div>

      {!selected && (
        <div style={{ ...s.card, overflow: 'hidden' }}>
          <div className="qf-cab" style={{ display: 'grid', gridTemplateColumns: '150px 2fr 1fr 1fr 1fr 120px', padding: '12px 18px', background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: 10, color: C.muted, letterSpacing: '0.08em' }}>
            <span>NÚMERO</span><span>FORNECEDOR</span><span>VALOR TOTAL</span><span>PRAZO</span><span>DATA</span><span>STATUS</span>
          </div>
          {ordens.map(ov => (
            <div className="qf-linha" key={ov.id} onClick={() => handleAbrirDetalhes(ov.id)} style={{ display: 'grid', gridTemplateColumns: '150px 2fr 1fr 1fr 1fr 120px', padding: '12px 18px', borderBottom: `1px solid ${C.border}22`, cursor: 'pointer', alignItems: 'center' }}
              onMouseEnter={e => e.currentTarget.style.background = '#1a2233'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              <span style={{ fontFamily: "'IBM Plex Mono', monospace", color: C.accent }}>{ov.numero}</span>
              <span>{ov.fornecedor_nome}</span>
              <span style={{ fontWeight: 600 }}>{fmtBRL(ov.valor_total)}</span>
              <span>{ov.prazo_entrega}d</span>
              <span>{fmtD(ov.criado_em)}</span>
              <span style={{ ...s.tag(ov.status === 'pendente' ? C.warn : ov.status === 'aprovada' ? C.success : '#ef4444') }}>
                {ov.status}
              </span>
            </div>
          ))}
          {ordens.length === 0 && <div style={{ padding: 40, textAlign: 'center', color: C.muted }}>Nenhuma ordem de venda ainda.</div>}
        </div>
      )}

      {selected && detalhes && (
        <div>
          <button onClick={() => { setSelected(null); setDetalhes(null); }} style={{ ...s.btn(false, C.muted), padding: '8px 16px', marginBottom: 16 }}>
            ← Voltar
          </button>
          <div style={{ ...s.card, padding: '20px 24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: 11, color: C.muted }}>ORDEM DE VENDA</div>
                <div style={{ fontSize: 24, fontWeight: 700, color: C.accent }}>{detalhes.numero}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 11, color: C.muted }}>STATUS</div>
                <span style={{ ...s.tag(detalhes.status === 'pendente' ? C.warn : C.success) }}>{detalhes.status}</span>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 20 }}>
              <div><span style={{ color: C.muted }}>Fornecedor:</span> {detalhes.fornecedor_nome}</div>
              <div><span style={{ color: C.muted }}>Cotação:</span> {detalhes.cotacao_numero || detalhes.cotacao_id}</div>
              <div><span style={{ color: C.muted }}>Criado por:</span> {detalhes.criado_por_nome}</div>
              <div><span style={{ color: C.muted }}>Aprovado por:</span> {detalhes.aprovado_por_nome}</div>            </div>
              <div><span style={{ color: C.muted }}>Data de emissão:</span> {new Date(detalhes.criado_em).toLocaleDateString('pt-BR')} às {new Date(detalhes.criado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div>
            <div style={{ marginTop: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: C.muted, marginBottom: 8 }}>ITENS</div>
              <div className="qf-cab" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', padding: '8px 12px', background: C.bg, borderRadius: 6, borderBottom: `1px solid ${C.border}`, fontSize: 11 }}>
                <span>ITEM</span><span>QTD</span><span>VALOR UNIT.</span><span>TOTAL</span>
              </div>
              {detalhes.itens.map(item => (
                <div className="qf-linha" key={item.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', padding: '8px 12px', borderBottom: `1px solid ${C.border}22` }}>
                  <span>{item.nome_original || item.nome_item}</span>
                  <span>{item.quantidade}</span>
                  <span>{fmtBRL(item.valor_unitario)}</span>
                  <span>{fmtBRL(item.valor_total)}</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
                <div>
                  <div style={{ fontSize: 12, color: C.muted, textAlign: 'right' }}>VALOR TOTAL</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: C.success }}>{fmtBRL(detalhes.valor_total)}</div>
                  {detalhes.valor_frete > 0 && <div style={{ fontSize: 12, color: C.muted }}>Frete: {fmtBRL(detalhes.valor_frete)}</div>}
                </div>
              </div>
            </div>
            {aviso && <div style={{ marginTop: 14, fontSize: 12, color: C.success }}>✓ {aviso}</div>}
            {detalhes.cancelada_em && <div style={{ marginTop: 14, fontSize: 12, color: C.danger }}>❌ Cancelada em {new Date(detalhes.cancelada_em).toLocaleString('pt-BR')}{detalhes.cancelada_por_nome ? ` por ${detalhes.cancelada_por_nome}` : ''}{detalhes.motivo_cancelamento ? ` — ${detalhes.motivo_cancelamento}` : ''}</div>}
            <div style={{ marginTop: 20, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {(PROXIMOS[detalhes.status] || []).map((st) => (
                <button key={st} type="button" onClick={() => setAcao({ tipo: 'status', status: st, valor: '' })}
                  style={{ background: 'transparent', color: BOTAO[st][1], border: `1px solid ${BOTAO[st][1]}`, borderRadius: 6, padding: '8px 14px', fontSize: 13, cursor: 'pointer' }}>{BOTAO[st][0]}</button>
              ))}
              {!detalhes.cancelada_em && ['pendente', 'aprovada', 'parcial_recebido'].includes(detalhes.status) && (
                <button type="button" onClick={() => setAcao({ tipo: 'cancelar', valor: '' })}
                  style={{ background: 'transparent', color: C.danger, border: `1px solid ${C.danger}55`, borderRadius: 6, padding: '8px 14px', fontSize: 13, cursor: 'pointer', marginLeft: 'auto' }}>
                  {detalhes.status === 'parcial_recebido' ? '❌ Cancelar o saldo que falta' : '❌ Cancelar OC'}</button>
              )}
            </div>
            {acao && (
              <ModalPrompt aberto C={C} s={s} salvando={ocupado} erro={acao.erro}
                titulo={acao.tipo === 'cancelar' ? `Cancelar ${detalhes.numero}` : `${BOTAO[acao.status][0]} — ${detalhes.numero}`}
                descricao={acao.tipo === 'cancelar'
                  ? (detalhes.status === 'parcial_recebido' ? 'O que já foi recebido fica; o que falta entregar é cancelado e a OC é encerrada.' : 'A OC é cancelada.') + (detalhes.status !== 'pendente' ? ' O fornecedor recebe um e-mail avisando.' : '')
                  : acao.status === 'aprovada' ? 'O fornecedor recebe a ordem de compra por e-mail.' : 'Confirma a mudança de situação?'}
                label={acao.tipo === 'cancelar' ? 'MOTIVO DO CANCELAMENTO' : 'OBSERVAÇÃO (OPCIONAL)'} obrigatorio={acao.tipo === 'cancelar'}
                valor={acao.valor} onChange={(v) => setAcao((a) => ({ ...a, valor: v, erro: null }))}
                onConfirmar={confirmarAcao} onCancelar={() => setAcao(null)}
                confirmarTexto={acao.tipo === 'cancelar' ? 'Cancelar OC' : 'Confirmar'} corBotao={acao.tipo === 'cancelar' ? C.danger : C.accent} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}