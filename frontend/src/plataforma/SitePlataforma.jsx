// plataforma/SitePlataforma.jsx — etapa Q42: 🌐 página inicial (landing) — contato por WhatsApp/e-mail e campanha em destaque
import { useEffect, useState } from "react";

export default function SitePlataforma({ token, chamar, C, input, label, card, btn, onAviso }) {
  const [f, setF] = useState(null); const [camps, setCamps] = useState([]); const [erro, setErro] = useState(""); const [env, setEnv] = useState(false);
  useEffect(() => {
    chamar(token, "GET", "/site").then(setF).catch((e) => setErro(e.message));
    chamar(token, "GET", "/fundadores").then((r) => setCamps(r.campanhas || [])).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const salvar = async () => { setEnv(true); setErro(""); try { setF(await chamar(token, "PUT", "/site", f)); onAviso?.("🌐 Página inicial atualizada."); } catch (e) { setErro(e.message); } finally { setEnv(false); } };
  if (erro && !f) return <div style={{ ...card, padding: 16, color: C.danger }}>⚠ {erro}</div>;
  if (!f) return <div style={{ color: C.muted }}>Carregando…</div>;
  return <div style={{ display: "grid", gap: 14, maxWidth: 720 }}>
    <div>
      <div style={{ fontSize: 20, fontWeight: 700 }}>🌐 Página inicial</div>
      <div style={{ fontSize: 13, color: C.sub, marginTop: 4, lineHeight: 1.5 }}>O que aparece para quem abre o site sem estar logado. Os botões de contato só aparecem se o campo estiver preenchido.</div>
    </div>
    <div style={{ ...card, padding: 14, display: "grid", gap: 12 }}>
      <div><span style={label}>WHATSAPP (COM DDD E PAÍS)</span><input value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} placeholder="55 11 99999-9999" style={input} inputMode="tel" /></div>
      <div><span style={label}>E-MAIL DE CONTATO</span><input value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="contato@suaempresa.com" style={input} type="email" /></div>
      <div><span style={label}>CAMPANHA EM DESTAQUE</span>
        <select value={f.campanha_codigo} onChange={(e) => setF({ ...f, campanha_codigo: e.target.value })} style={input}>
          <option value="">A mais recente com vagas abertas</option>
          {camps.map((c) => <option key={c.id} value={c.codigo}>{c.nome} ({c.codigo}){c.aberta ? "" : " — fechada"}</option>)}
        </select>
        <div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>Com vagas abertas, a página mostra a faixa de fundadores e o botão leva ao cadastro com a oferta. Sem vagas, a faixa some sozinha.</div></div>
      {erro && <div style={{ color: C.danger, fontSize: 13 }}>⚠ {erro}</div>}
      <div style={{ display: "flex", gap: 8 }}><button type="button" disabled={env} onClick={salvar} style={{ ...btn(C.accent), cursor: "pointer" }}>💾 Salvar</button>
        <a href="/#inicio" target="_blank" rel="noopener" style={{ ...btn(C.sub, false), textDecoration: "none" }}>Ver a página</a></div>
    </div>
  </div>;
}
