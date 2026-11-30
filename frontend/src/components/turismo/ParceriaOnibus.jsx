// components/turismo/ParceriaOnibus.jsx — etapa T4: 🤝 empresa de ônibus parceira, no card do ônibus (lado da agência)
//   Sem parceria: convidar pelo CNPJ + e-mail. Convidado: aguardando (copiar link / convidar de novo / cancelar). Ativo: quem aceitou e quando, remover.
//   A parceira vê só este ônibus: passageiros (com documento), Modo Embarque, crachás e relação da ANTT — nunca valores nem pagamentos.
import { useState } from "react";
import apiService from "../../services/apiService";
import { avisar, confirmar } from "../shared/dialogos";

const erroDe = (e) => e?.response?.data?.erro || e.message;
const fmtCnpj = (c) => { const d = String(c || "").replace(/\D/g, "").slice(0, 14); return d.replace(/^(\d{2})(\d)/, "$1.$2").replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d)/, ".$1/$2").replace(/(\d{4})(\d)/, "$1-$2"); };
const dt = (v) => (v ? new Date(v).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "");

export default function ParceriaOnibus({ C, s, o, onMudou }) {
  const p = o.parceria; const [form, setForm] = useState(null); const [env, setEnv] = useState(false);
  const lab = { fontSize: 11.5, color: C.textSub, display: "block", marginBottom: 3 };
  const convidar = async () => {
    setEnv(true);
    try {
      const r = await apiService.post(`/turismo/onibus/${o.id}/parceria`, form);
      setForm(null); onMudou();
      if (r.aviso) avisar(`⚠ ${r.aviso}\n\n${r.link}`, { titulo: "Convite criado" });
      else avisar(r.empresa_existe ? "🤝 Convite enviado. A empresa já usa o QuotaFlow — o convite também aparece na tela de Viagens dela." : "🤝 Convite enviado por e-mail. A empresa cria a conta gratuita pelo link e já cai nesta viagem.");
    } catch (e) { avisar(`⚠ ${erroDe(e)}`); } finally { setEnv(false); }
  };
  const remover = async () => {
    if (!(await confirmar(p.status === "ativo" ? `Remover ${p.empresa_nome || "a empresa"} desta viagem? O acesso dela termina na hora.` : "Cancelar o convite?", { confirmarTexto: p.status === "ativo" ? "Remover" : "Cancelar convite", perigo: true }))) return;
    try { await apiService.post(`/turismo/onibus/${o.id}/parceria/remover`, {}); onMudou(); } catch (e) { avisar(`⚠ ${erroDe(e)}`); }
  };
  const b = { ...s.btn(false), cursor: "pointer", padding: "4px 10px", fontSize: 12 };
  return <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 8, display: "grid", gap: 6 }}>
    <span style={{ ...lab, marginBottom: 0 }}>🤝 EMPRESA DE ÔNIBUS PARCEIRA</span>
    {p?.status === "ativo" && <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", fontSize: 12.5 }}>
      <span style={{ flex: "1 1 220px", color: C.ok || "#4caf50" }}>✔ {p.empresa_nome || fmtCnpj(p.cnpj)} — aceitou em {dt(p.aceito_em)}{p.aceito_por_nome ? ` (${p.aceito_por_nome})` : ""}. Ela vê os passageiros deste ônibus e preenche veículo, motoristas e documentos.</span>
      <button type="button" onClick={remover} style={b}>Remover</button></div>}
    {p?.status === "convidado" && <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", fontSize: 12.5 }}>
      <span style={{ flex: "1 1 220px", color: C.warn }}>⏳ Convite para {p.empresa_nome || fmtCnpj(p.cnpj)} ({p.email}) enviado em {dt(p.criado_em)} — aguardando.</span>
      <button type="button" onClick={() => setForm({ cnpj: fmtCnpj(p.cnpj), email: p.email, empresa_nome: p.empresa_nome || "" })} style={b}>Convidar de novo</button>
      <button type="button" onClick={remover} style={b}>Cancelar</button></div>}
    {!p && !form && <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", fontSize: 12.5 }}>
      <span style={{ flex: "1 1 220px", color: C.textSub }}>Ônibus de terceiro? Convide a empresa: ela preenche placa, motoristas, licença e documentos, faz o embarque e imprime a relação da ANTT — sem ver valores.</span>
      <button type="button" onClick={() => setForm({ cnpj: "", email: "", empresa_nome: o.empresa || "" })} style={b}>🤝 Convidar</button></div>}
    {form && <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "flex-end" }}>
      <div><span style={lab}>CNPJ</span><input value={form.cnpj} onChange={(e) => setForm({ ...form, cnpj: fmtCnpj(e.target.value) })} inputMode="numeric" placeholder="00.000.000/0000-00" style={{ ...s.input, width: 170 }} /></div>
      <div style={{ flex: "1 1 180px" }}><span style={lab}>E-MAIL DA EMPRESA</span><input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} type="email" style={{ ...s.input, width: "100%" }} /></div>
      <div style={{ flex: "1 1 160px" }}><span style={lab}>NOME (opcional)</span><input value={form.empresa_nome} onChange={(e) => setForm({ ...form, empresa_nome: e.target.value })} style={{ ...s.input, width: "100%" }} /></div>
      <button type="button" onClick={() => setForm(null)} style={{ ...s.btn(false), cursor: "pointer" }}>Voltar</button>
      <button type="button" disabled={env} onClick={convidar} style={{ ...s.btn(true), cursor: "pointer" }}>{env ? "Enviando…" : "Enviar convite"}</button>
    </div>}
  </div>;
}
