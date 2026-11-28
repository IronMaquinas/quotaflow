// Q7: ⏱ Compras do item no catálogo — lead time informado (editável), última compra e o que o sistema aprendeu por fornecedor
import { useEffect, useState } from "react";
import apiService from "../../services/apiService";

const dt = (d) => (d ? new Date(d).toLocaleDateString("pt-BR") : "");
const brl = (v) => (v == null ? "—" : Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }));

export default function PainelComprasItem({ itemId, C }) {
  const [d, setD] = useState(null);
  const [lead, setLead] = useState("");
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    let vivo = true;
    setD(null); setErro(""); setOk("");
    apiService.get(`/catalogo/admin/${itemId}/compras`)
      .then((r) => { if (!vivo) return; setD(r); setLead(r.lead_time_dias != null ? String(r.lead_time_dias) : ""); })
      .catch((e) => vivo && setErro(e.message));
    return () => { vivo = false; };
  }, [itemId]);

  const salvar = async () => {
    setSalvando(true); setErro(""); setOk("");
    try {
      const r = await apiService.put(`/catalogo/admin/${itemId}/lead-time`, { lead_time_dias: lead === "" ? null : lead });
      setOk(r.mensagem); setD((x) => ({ ...x, lead_time_dias: r.lead_time_dias }));
    } catch (e) { setErro(e.message); } finally { setSalvando(false); }
  };

  const box = { background: C.bg, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 12px" };
  if (erro && !d) return <div style={{ fontSize: 11, color: C.danger }}>⚠ {erro}</div>;
  if (!d) return <div style={{ fontSize: 11, color: C.muted }}>Carregando compras…</div>;
  const ref = d.referencia; const u = ref?.ultima; const plan = d.lead_time_planejamento || {};
  const porF = Object.entries(ref?.por_fornecedor || {}).filter(([, f]) => f.valor != null || f.lead_time_dias != null);
  const mudou = String(d.lead_time_dias ?? "") !== lead;
  const origem = { aprendido: "aprendido nas compras", catalogo: "informado no catálogo", fornecedor: "informado pelo fornecedor" };

  return (
    <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 12 }}>
      <div style={{ fontSize: 10, color: C.muted, marginBottom: 8, fontWeight: 600 }}>⏱ COMPRAS E LEAD TIME</div>
      <div style={{ display: "flex", gap: 8, alignItems: "flex-end", flexWrap: "wrap", marginBottom: 8 }}>
        <label style={{ display: "block" }}>
          <div style={{ fontSize: 10, color: C.muted, marginBottom: 4 }}>LEAD TIME INFORMADO (DIAS)</div>
          <input value={lead} onChange={(e) => setLead(e.target.value.replace(/\D/g, "").slice(0, 3))} disabled={!d.pode_editar} inputMode="numeric" placeholder="ex.: 45"
            style={{ width: 110, background: C.bg, color: C.text, border: `1px solid ${C.border}`, borderRadius: 6, padding: "6px 8px", fontSize: 12 }} />
        </label>
        {d.pode_editar && <button type="button" onClick={salvar} disabled={!mudou || salvando}
          style={{ background: mudou ? C.accent : "transparent", color: mudou ? "#fff" : C.muted, border: `1px solid ${mudou ? C.accent : C.border}`, borderRadius: 6, padding: "6px 12px", fontSize: 12, cursor: mudou ? "pointer" : "default" }}>
          {salvando ? "Salvando…" : "Salvar"}</button>}
      </div>
      {ok && <div style={{ fontSize: 11, color: C.success, marginBottom: 6 }}>✓ {ok}</div>}
      {erro && <div style={{ fontSize: 11, color: C.danger, marginBottom: 6 }}>⚠ {erro}</div>}
      <div style={{ fontSize: 11, color: C.textSub || C.muted, marginBottom: 4 }}>
        Lead time usado no planejamento: <b style={{ color: C.text }}>{plan.dias != null ? `${plan.dias} dia(s)` : "não informado"}</b>{plan.origem ? ` — ${origem[plan.origem]}` : ""}{plan.leads?.length > 1 ? (plan.regra === "ultima_maior" ? ` (a última entrega, ${plan.leads[0]} d, foi mais longa que a média das ${plan.leads.length} últimas: ${plan.leads.join(", ")} d)` : ` (média das ${plan.leads.length} últimas entregas: ${plan.leads.join(", ")} d)`) : ""}.
      </div>
      <div style={{ fontSize: 10.5, color: C.muted, marginBottom: 8, lineHeight: 1.45 }}>
        Aqui é só o prazo de entrega do item. A folga para cotar ({d.folga_dias} dia(s)) é um padrão da empresa, definido em 📅 Calendário → Planos, e só entra no
        lembrete de requisição das OS do plano de manutenção (lembrete = data da OS − lead time − folga).
      </div>
      {u ? (
        <div style={{ ...box, marginBottom: 8 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: C.text }}>Última compra: {brl(u.valor)} · {u.fornecedor_nome || "fornecedor"}</div>
          {ref?.preco_referencia?.media_3 != null && ref?.preco_referencia?.variacao_pct != null && ( // Q8
            <div style={{ fontSize: 10, color: C.muted, marginTop: 3 }}>Média das 3 últimas: {brl(ref.preco_referencia.media_3)} · última {ref.preco_referencia.variacao_pct > 0 ? "+" : ""}{String(ref.preco_referencia.variacao_pct).replace(".", ",")}% vs a média</div>
          )}
          <div style={{ fontSize: 10, color: C.muted, marginTop: 3 }}>
            {u.lead_time_dias != null ? `Entregue em ${u.lead_time_dias} dia(s) após a aprovação` : "Lead time não calculado"}{u.em ? ` · recebida em ${dt(u.em)}` : ""}{u.numero_oc ? ` · ${u.numero_oc}` : ""}
          </div>
        </div>
      ) : <div style={{ fontSize: 11, color: C.muted, fontStyle: "italic", marginBottom: 8 }}>Ainda sem compra recebida — o sistema aprende a partir do primeiro recebimento.</div>}
      {porF.length > 1 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {porF.map(([fid, f]) => (
            <div key={fid} style={{ fontSize: 10.5, color: C.muted }}>
              • {d.fornecedores?.[fid] || `Fornecedor #${fid}`}: {brl(f.valor)}{f.lead_time_dias != null ? ` · ${f.lead_time_dias} dia(s)` : ""}{f.em ? ` · ${dt(f.em)}` : ""}{f.compras > 1 ? ` · ${f.compras} compras` : ""}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
