// TelaLegal.jsx — etapa L1: ⚖ página pública dos Termos de Uso (#termos) e da Política de Privacidade (#privacidade)
//   Sem login. L2: texto vigente vem da API (editado no Console); sem resposta, usa o modelo de legal/textosLegais.js.
//   Fundo claro, legível no celular e imprimível (A4).
import { useEffect, useState } from "react";
import { carregarLegal, preencher } from "./legal/textosLegais";

const K = { fundo: "#f8fafc", card: "#fff", borda: "#e2e8f0", texto: "#0f172a", sub: "#475569", azul: "#2563eb" };
const dataBR = (v) => { const d = new Date(`${String(v).slice(0, 10)}T12:00:00`); return Number.isNaN(d.getTime()) ? v : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" }); };

export function Secoes({ secoes, cor = K }) {
  return secoes.map((s) => {
    const itens = s.p.filter((x) => x.startsWith("•")); const textos = s.p.filter((x) => !x.startsWith("•"));
    return <section key={s.t} style={{ marginTop: 18 }}>
      <h2 style={{ fontSize: 16, margin: "0 0 6px", color: cor.texto }}>{s.t}</h2>
      {textos.map((x) => <p key={x.slice(0, 40)} style={{ margin: "0 0 8px", lineHeight: 1.6, fontSize: 14.5, color: cor.texto }}>{x}</p>)}
      {itens.length > 0 && <ul style={{ margin: "0 0 8px", paddingLeft: 20 }}>{itens.map((x) => <li key={x.slice(0, 40)} style={{ lineHeight: 1.6, fontSize: 14.5, marginBottom: 4, color: cor.texto }}>{x.replace(/^•\s*/, "")}</li>)}</ul>}
    </section>;
  });
}

export default function TelaLegal({ doc }) {
  const privacidade = doc === "privacidade";
  const [L, setL] = useState(null);
  useEffect(() => { carregarLegal().then(setL); }, []);
  if (!L) return <div style={{ minHeight: "100vh", background: K.fundo, color: K.sub, padding: 40, textAlign: "center", fontFamily: "system-ui, sans-serif" }}>Carregando…</div>;
  const titulo = privacidade ? "Política de Privacidade" : "Termos de Uso";
  return <div style={{ minHeight: "100vh", background: K.fundo, color: K.texto, fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", padding: "20px 16px 40px" }}>
    <style>{"@media print{.qf-nao-imprimir{display:none!important} body{background:#fff}} @page{size:A4;margin:14mm}"}</style>
    <article style={{ maxWidth: 760, margin: "0 auto", background: K.card, border: `1px solid ${K.borda}`, borderRadius: 12, padding: "22px 22px 28px" }}>
      <div className="qf-nao-imprimir" style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 13, marginBottom: 10 }}>
        <a href="#termos" style={{ color: privacidade ? K.azul : K.texto, fontWeight: privacidade ? 400 : 700 }}>Termos de Uso</a>
        <a href="#privacidade" style={{ color: privacidade ? K.texto : K.azul, fontWeight: privacidade ? 700 : 400 }}>Política de Privacidade</a>
        <span style={{ flex: 1 }} />
        <button type="button" onClick={() => window.print()} style={{ background: "none", border: `1px solid ${K.borda}`, borderRadius: 6, padding: "3px 10px", cursor: "pointer", color: K.sub }}>🖨 Imprimir</button>
        <a href="#login" style={{ color: K.azul }}>Entrar</a>
      </div>
      <h1 style={{ fontSize: 24, margin: "4px 0 2px" }}>{titulo} — {L.dados?.marca || "QuotaFlow"}</h1>
      <div style={{ fontSize: 13, color: K.sub }}>Versão de {dataBR(L.versao)}</div>
      <Secoes secoes={preencher(privacidade ? L.privacidade : L.termos, L.dados)} />
    </article>
  </div>;
}
