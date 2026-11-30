// components/turismo/DocsOnibus.jsx — etapas T2/T4: 📄 CRLV do veículo e CNH do motorista de terceiro, com validade (vencido na data da saída = pendência)
//   rota: base da API — agência `/turismo/onibus/:id/documentos` (padrão) · empresa de ônibus parceira `/turismo-parceiro/viagens/:pid/onibus/:id/documentos`
import { useState } from "react";
import apiService from "../../services/apiService";
import { comprimirImagem } from "../../utils/comprimirImagem";
import { avisar as avisarModal, confirmar } from "../shared/dialogos";

const erroDe = (e) => e?.response?.data?.erro || e.message;
const ROT_DOC = { crlv: "CRLV", cnh: "CNH", outro: "Outro" };
export default function DocsOnibus({ C, s, o, onMudou, rota = null }) {
  const base = rota || `/turismo/onibus/${o.id}/documentos`;
  const [n, setN] = useState(null); const [env, setEnv] = useState(false); const docs = o.docs || { itens: [], faltando: [], vencidos: 0 };
  const lab = { fontSize: 11.5, color: C.textSub, display: "block", marginBottom: 3 };
  const lerArq = (f) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = no; r.readAsDataURL(f); });
  const enviar = async () => {
    if (!n.arquivo) { avisarModal("⚠ Escolha o arquivo."); return; } setEnv(true);
    try {
      let mime = n.arquivo.type; let base64;
      if (/^image\//.test(mime)) { const c = await comprimirImagem(n.arquivo, { lado: 1800, qualidade: 0.8 }); mime = c.mime; base64 = c.dataUrl.split(",")[1]; } else base64 = await lerArq(n.arquivo);
      await apiService.post(base, { tipo: n.tipo, validade: n.validade, motorista: n.motorista, nome: n.nome, mime, base64 }); setN(null); onMudou();
    } catch (e) { avisarModal(`⚠ ${erroDe(e)}`); } finally { setEnv(false); }
  };
  const abrir = async (d) => { try { const r = await apiService.get(`${base}/${d.id}`); window.open(r.url, "_blank", "noopener"); } catch (e) { avisarModal(`⚠ ${erroDe(e)}`); } };
  const remover = async (d) => { if (!(await confirmar(`Remover ${d.nome}?`))) return; try { await apiService.delete(`${base}/${d.id}`); onMudou(); } catch (e) { avisarModal(`⚠ ${erroDe(e)}`); } };
  const cor = { vencido: C.danger || "#ef4444", vence_em_breve: C.warn, ok: C.textSub };
  const mots = (o.motoristas || []).filter((m) => m?.nome && !m.colaborador_id).map((m) => m.nome);
  return <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 8, display: "grid", gap: 6 }}>
    <span style={{ ...lab, marginBottom: 0 }}>📄 DOCUMENTOS {docs.terceiro ? "(ônibus de terceiro)" : ""}</span>
    {docs.itens.map((d) => <div key={d.id} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12.5, flexWrap: "wrap" }}>
      <span style={{ flex: "1 1 160px", cursor: "pointer", textDecoration: "underline" }} onClick={() => abrir(d)}>{ROT_DOC[d.tipo]} · {d.nome}{d.motorista ? ` · ${d.motorista}` : ""}</span>
      {d.validade && <span style={{ color: cor[d.situacao] }}>{d.situacao === "vencido" ? "⛔ vencido" : d.situacao === "vence_em_breve" ? "🟡 vence" : "válido até"} {new Date(`${d.validade}T12:00:00`).toLocaleDateString("pt-BR")}</span>}
      <button type="button" onClick={() => remover(d)} style={{ ...s.btn(false), cursor: "pointer", padding: "2px 8px", fontSize: 11.5 }}>✕</button></div>)}
    {docs.faltando.map((f) => <div key={f} style={{ fontSize: 12.5, color: C.warn }}>🟡 Falta: {f}</div>)}
    {!n ? <button type="button" onClick={() => setN({ tipo: docs.faltando.some((f) => f.startsWith("CRLV")) ? "crlv" : "cnh", validade: "", motorista: mots[0] || "", nome: "", arquivo: null })} style={{ ...s.btn(false), cursor: "pointer", justifySelf: "start", fontSize: 12 }}>＋ Anexar CRLV / CNH</button>
      : <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "flex-end" }}>
        <div><span style={lab}>TIPO</span><select value={n.tipo} onChange={(e) => setN({ ...n, tipo: e.target.value })} style={s.input}><option value="crlv">CRLV do veículo</option><option value="cnh">CNH do motorista</option><option value="outro">Outro</option></select></div>
        {n.tipo === "cnh" && <div><span style={lab}>MOTORISTA</span><input list={`mot-${o.id}`} value={n.motorista} onChange={(e) => setN({ ...n, motorista: e.target.value })} style={s.input} /><datalist id={`mot-${o.id}`}>{mots.map((m) => <option key={m} value={m} />)}</datalist></div>}
        {n.tipo === "outro" && <div><span style={lab}>NOME</span><input value={n.nome} onChange={(e) => setN({ ...n, nome: e.target.value })} style={s.input} /></div>}
        <div><span style={lab}>VALIDADE{n.tipo === "outro" ? " (opcional)" : ""}</span><input type="date" value={n.validade} onChange={(e) => setN({ ...n, validade: e.target.value })} style={s.input} /></div>
        <div><span style={lab}>ARQUIVO (PDF/JPG/PNG)</span><input type="file" accept="application/pdf,image/jpeg,image/png" onChange={(e) => setN({ ...n, arquivo: e.target.files?.[0] || null })} style={{ fontSize: 12, color: C.text }} /></div>
        <button type="button" onClick={() => setN(null)} style={{ ...s.btn(false), cursor: "pointer" }}>Cancelar</button><button type="button" disabled={env} onClick={enviar} style={{ ...s.btn(true), cursor: "pointer" }}>{env ? "Enviando…" : "Anexar"}</button>
      </div>}
  </div>;
}

