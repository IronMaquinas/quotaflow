// components/shared/AvisoTermos.jsx — etapa L1: ⚖ nova versão dos Termos/Política → o administrador (ou gestor) aceita pela empresa
//   Aparece só para admin/gestor quando a versão aceita pela empresa é diferente da vigente. Os demais usuários não são incomodados.
//   "Ler" abre o texto aqui mesmo; "Depois" adia só nesta sessão (volta no próximo acesso).
import { useEffect, useState } from "react";
import apiService from "../../services/apiService";
import { carregarLegal, preencher } from "../../legal/textosLegais";
import { Secoes } from "../../TelaLegal";

export default function AvisoTermos({ C, usuario }) {
  const perfis = [usuario?.perfil, ...(Array.isArray(usuario?.perfis) ? usuario.perfis : [])];
  const pode = perfis.some((p) => ["admin", "gestor"].includes(p));
  const [sit, setSit] = useState(null); const [ler, setLer] = useState(null); const [ok, setOk] = useState(false); const [env, setEnv] = useState(false); const [erro, setErro] = useState("");
  const [L, setL] = useState(null); const [adiado, setAdiado] = useState(false);
  useEffect(() => { if (pode) { apiService.get("/termos/situacao").then((x) => { setSit(x); try { setAdiado(sessionStorage.getItem("qf_termos_adiado") === x.versao); } catch { /* ok */ } }).catch(() => {}); carregarLegal().then(setL); } }, [pode]);
  if (!pode || !sit?.pendente || adiado) return null;
  const aceitar = async () => { setEnv(true); setErro(""); try { await apiService.post("/termos/aceitar", { aceito: true }); setSit({ ...sit, pendente: false }); } catch (e) { setErro(e?.response?.data?.erro || e.message); } finally { setEnv(false); } };
  const adiar = () => { try { sessionStorage.setItem("qf_termos_adiado", sit.versao); } catch { /* ok */ } setAdiado(true); };
  return <div style={{ position: "fixed", inset: 0, zIndex: 1200, background: "#000b", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderTop: `3px solid ${C.accent}`, borderRadius: 12, width: "min(640px, 100%)", maxHeight: "92vh", display: "flex", flexDirection: "column", color: C.text }}>
      <div style={{ padding: "16px 18px 8px" }}>
        <b style={{ fontSize: 16 }}>⚖ {sit.aceita ? "Atualizamos os Termos de Uso e a Política de Privacidade" : "Termos de Uso e Política de Privacidade"}</b>
        <div style={{ fontSize: 13, color: C.textSub, marginTop: 6, lineHeight: 1.5 }}>Como administrador, você aceita em nome da empresa. Eles explicam como o sistema funciona, o que é responsabilidade de cada um e como os dados de funcionários, motoristas e passageiros são protegidos (LGPD).</div>
        <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
          <button type="button" onClick={() => setLer(ler === "termos" ? null : "termos")} style={{ background: ler === "termos" ? C.accent : "transparent", color: ler === "termos" ? "#fff" : C.accent, border: `1px solid ${C.accent}`, borderRadius: 6, padding: "6px 12px", cursor: "pointer", fontFamily: "inherit", fontSize: 13 }}>📄 Ler os Termos</button>
          <button type="button" onClick={() => setLer(ler === "privacidade" ? null : "privacidade")} style={{ background: ler === "privacidade" ? C.accent : "transparent", color: ler === "privacidade" ? "#fff" : C.accent, border: `1px solid ${C.accent}`, borderRadius: 6, padding: "6px 12px", cursor: "pointer", fontFamily: "inherit", fontSize: 13 }}>🔒 Ler a Privacidade</button>
        </div>
      </div>
      {ler && <div style={{ flex: 1, overflowY: "auto", margin: "0 18px", padding: "4px 14px 14px", background: "#fff", borderRadius: 8 }}><Secoes secoes={preencher(ler === "termos" ? L?.termos : L?.privacidade, L?.dados)} /></div>}
      <div style={{ padding: "12px 18px 16px", display: "grid", gap: 10 }}>
        <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 13.5, cursor: "pointer", lineHeight: 1.5 }}>
          <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} style={{ width: 18, height: 18, marginTop: 2, flexShrink: 0 }} />
          <span>Li e aceito os Termos de Uso e a Política de Privacidade em nome da empresa.</span>
        </label>
        {erro && <div style={{ color: C.danger || "#ef4444", fontSize: 12.5 }}>⚠ {erro}</div>}
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}>
          <button type="button" onClick={adiar} style={{ background: "transparent", border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 14px", color: C.muted, cursor: "pointer", fontFamily: "inherit" }}>Depois</button>
          <button type="button" disabled={!ok || env} onClick={aceitar} style={{ background: C.accent, border: "none", borderRadius: 6, padding: "8px 18px", color: "#fff", fontWeight: 700, cursor: ok ? "pointer" : "not-allowed", opacity: ok ? 1 : 0.5, fontFamily: "inherit" }}>{env ? "Salvando…" : "Aceitar"}</button>
        </div>
      </div>
    </div>
  </div>;
}
