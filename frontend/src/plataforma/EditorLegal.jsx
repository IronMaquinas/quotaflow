// plataforma/EditorLegal.jsx — etapa L2: ⚖ Termos de Uso e Política de Privacidade editáveis (só o admin da plataforma)
//   • Dados da empresa (marca, razão social, CNPJ, cidade, e-mail do encarregado, foro, hospedagem) → entram no texto pelos {{marcadores}}
//   • Seções dos dois documentos: título + texto (parágrafos separados por linha em branco; linha começando com "•" vira item de lista)
//   • 💾 Salvar rascunho (ninguém vê) · 👁 Prévia · 🚀 Publicar (vira a versão vigente em #termos/#privacidade e pede novo aceite
//     aos admins das empresas no próximo acesso) · histórico de versões. Sem deploy.
import { useEffect, useState } from "react";
import { confirmar } from "../components/shared/dialogos";
import { TERMOS_MODELO, PRIVACIDADE_MODELO, DADOS_MODELO, CAMPOS_DADOS, preencher, pendentesPreencher } from "../legal/textosLegais";
import { Secoes } from "../TelaLegal";

const paraTexto = (p) => p.join("\n\n");
const deTexto = (t) => String(t || "").split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
const dh = (v) => (v ? new Date(v).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—");

export default function EditorLegal({ token, chamar, C, input, label, card, btn, onAviso }) {
  const [d, setD] = useState(null); const [f, setF] = useState(null); const [doc, setDoc] = useState("termos"); const [previa, setPrevia] = useState(false);
  const [sujo, setSujo] = useState(false); const [env, setEnv] = useState(false); const [erro, setErro] = useState("");
  const carregar = async () => {
    try {
      const r = await chamar(token, "GET", "/legal"); setD(r);
      const base = r.rascunho || r.vigente;
      setF(base ? { dados: { ...DADOS_MODELO, ...base.dados }, termos: base.termos, privacidade: base.privacidade, nota: r.rascunho?.nota || "" }
        : { dados: { ...DADOS_MODELO }, termos: TERMOS_MODELO, privacidade: PRIVACIDADE_MODELO, nota: "" });
      setSujo(false); setErro("");
    } catch (e) { setErro(e.message); }
  };
  useEffect(() => { carregar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (erro && !f) return <div style={{ ...card, padding: 16, color: C.danger }}>⚠ {erro}{/migration|documentos_legais/i.test(erro) ? " — rode a migration 145." : ""}</div>;
  if (!f) return <div style={{ color: C.muted }}>Carregando…</div>;

  const secoes = f[doc]; const muda = (novo) => { setF(novo); setSujo(true); };
  const setSec = (i, x) => muda({ ...f, [doc]: secoes.map((s, j) => (j === i ? { ...s, ...x } : s)) });
  const mover = (i, k) => { const a = [...secoes]; const j = i + k; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; muda({ ...f, [doc]: a }); };
  const tirar = async (i) => { if (await confirmar(`Remover a seção "${secoes[i].t}"?`, { confirmarTexto: "Remover", perigo: true })) muda({ ...f, [doc]: secoes.filter((_, j) => j !== i) }); };
  const salvar = async () => { setEnv(true); setErro(""); try { await chamar(token, "PUT", "/legal/rascunho", f); onAviso?.("💾 Rascunho salvo — ainda não aparece para ninguém."); await carregar(); return true; } catch (e) { setErro(e.message); return false; } finally { setEnv(false); } };
  const publicar = async () => {
    const falta = pendentesPreencher(f.dados); if (falta.length) { setErro(`Preencha antes de publicar: ${falta.join(", ")}.`); return; }
    if (!(await confirmar("Publicar esta versão? Ela passa a valer em #termos e #privacidade, e os administradores de todas as empresas vão ter que aceitar de novo no próximo acesso.", { titulo: "⚖ Publicar nova versão", confirmarTexto: "Publicar" }))) return;
    if (sujo && !(await salvar())) return;
    setEnv(true); setErro("");
    try { const r = await chamar(token, "POST", "/legal/publicar"); onAviso?.(`🚀 Versão ${r.versao} publicada.`); await carregar(); } catch (e) { setErro(e.message); } finally { setEnv(false); }
  };
  const descartar = async () => {
    if (!(await confirmar("Descartar o rascunho e voltar ao texto vigente?", { confirmarTexto: "Descartar", perigo: true }))) return;
    try { await chamar(token, "DELETE", "/legal/rascunho"); await carregar(); } catch (e) { setErro(e.message); }
  };
  const lab = { ...label, marginTop: 2 };
  const faltam = pendentesPreencher(f.dados);

  return <div style={{ display: "grid", gap: 14, maxWidth: 980 }}>
    <div>
      <div style={{ fontSize: 20, fontWeight: 700 }}>⚖ Termos de Uso e Política de Privacidade</div>
      <div style={{ fontSize: 13, color: C.sub, marginTop: 4, lineHeight: 1.5 }}>
        Vigente: <b style={{ color: C.text }}>{d.vigente ? `versão ${d.vigente.versao}` : "texto-modelo (nada publicado ainda)"}</b>{d.vigente ? ` · publicada em ${dh(d.vigente.publicado_em)} por ${d.vigente.publicado_por || "—"}` : ""}
        {d.rascunho && <> · <span style={{ color: C.warn }}>rascunho salvo em {dh(d.rascunho.atualizado_em)}</span></>}{sujo && <span style={{ color: C.warn }}> · alterações não salvas</span>}
        <br />Publique só depois da revisão do advogado. Ao publicar, os administradores das empresas aceitam de novo no próximo acesso.
      </div>
    </div>

    <div style={{ ...card, padding: 14 }}>
      <div style={{ fontWeight: 700, marginBottom: 8 }}>🏢 Dados da empresa <span style={{ fontWeight: 400, fontSize: 12, color: C.muted }}>— entram no texto onde houver {"{{marcador}}"}</span></div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 10 }}>
        {CAMPOS_DADOS.map(([k, l]) => <div key={k}><span style={lab}>{l.toUpperCase()} <span style={{ color: C.muted, fontWeight: 400 }}>{`{{${k}}}`}</span></span>
          <input value={f.dados[k] || ""} onChange={(e) => muda({ ...f, dados: { ...f.dados, [k]: e.target.value } })} style={{ ...input, borderColor: faltam.includes(l) ? C.warn : undefined }} /></div>)}
      </div>
      {faltam.length > 0 && <div style={{ fontSize: 12.5, color: C.warn, marginTop: 8 }}>🟡 Falta preencher: {faltam.join(", ")}.</div>}
    </div>

    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      {[["termos", "📄 Termos de Uso"], ["privacidade", "🔒 Política de Privacidade"]].map(([k, l]) => <button key={k} type="button" onClick={() => setDoc(k)} style={{ ...btn(C.accent, doc === k), cursor: "pointer" }}>{l}</button>)}
      <span style={{ flex: 1 }} />
      <button type="button" onClick={() => setPrevia(!previa)} style={{ ...btn(C.sub, false), cursor: "pointer" }}>{previa ? "✏ Editar" : "👁 Prévia"}</button>
    </div>

    {previa ? <div style={{ background: "#fff", color: "#0f172a", borderRadius: 10, padding: "6px 22px 22px" }}><Secoes secoes={preencher(secoes, f.dados)} /></div>
      : <div style={{ display: "grid", gap: 10 }}>
        {secoes.map((s, i) => <div key={i} style={{ ...card, padding: 12, display: "grid", gap: 6 }}>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <input value={s.t} onChange={(e) => setSec(i, { t: e.target.value })} style={{ ...input, fontWeight: 700 }} placeholder="Título da seção" />
            <button type="button" title="Subir" onClick={() => mover(i, -1)} disabled={i === 0} style={{ ...btn(C.sub, false), cursor: "pointer", padding: "6px 9px" }}>↑</button>
            <button type="button" title="Descer" onClick={() => mover(i, 1)} disabled={i === secoes.length - 1} style={{ ...btn(C.sub, false), cursor: "pointer", padding: "6px 9px" }}>↓</button>
            <button type="button" title="Remover" onClick={() => tirar(i)} style={{ ...btn(C.sub, false), cursor: "pointer", padding: "6px 9px", color: C.danger }}>✕</button>
          </div>
          <textarea value={paraTexto(s.p)} onChange={(e) => setSec(i, { p: deTexto(e.target.value) })} rows={Math.min(14, Math.max(3, s.p.join("\n").length / 90 + s.p.length))} style={{ ...input, resize: "vertical", lineHeight: 1.5, fontSize: 13.5 }} />
        </div>)}
        <div style={{ fontSize: 12, color: C.muted }}>Parágrafos separados por uma linha em branco. Linha começando com "•" vira item de lista. Use {"{{marca}}"}, {"{{razao_social}}"}, {"{{email_privacidade}}"}… para os dados da empresa.</div>
        <button type="button" onClick={() => muda({ ...f, [doc]: [...secoes, { t: `${secoes.length + 1}. Nova seção`, p: ["Texto da seção."] }] })} style={{ ...btn(C.sub, false), cursor: "pointer", justifySelf: "start" }}>＋ Seção</button>
      </div>}

    <div style={{ ...card, padding: 14, display: "grid", gap: 8 }}>
      <span style={lab}>NOTA DESTA VERSÃO (o que mudou — fica no histórico)</span>
      <input value={f.nota} onChange={(e) => muda({ ...f, nota: e.target.value })} placeholder="ex.: revisão do advogado; inclusão do módulo de turismo" style={input} />
      {erro && <div style={{ color: C.danger, fontSize: 13 }}>⚠ {erro}</div>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button type="button" disabled={env} onClick={salvar} style={{ ...btn(C.sub, false), cursor: "pointer" }}>💾 Salvar rascunho</button>
        {d.rascunho && <button type="button" disabled={env} onClick={descartar} style={{ ...btn(C.sub, false), cursor: "pointer" }}>Descartar rascunho</button>}
        <span style={{ flex: 1 }} />
        <button type="button" disabled={env} onClick={publicar} style={{ ...btn(C.accent), cursor: "pointer" }}>🚀 Publicar nova versão</button>
      </div>
    </div>

    {d.historico.length > 0 && <div style={{ ...card, padding: 14 }}>
      <div style={{ fontWeight: 700, marginBottom: 6 }}>🗂 Versões publicadas</div>
      {d.historico.map((h, i) => <div key={h.id} style={{ fontSize: 13, padding: "6px 0", borderTop: i ? `1px solid ${C.border}` : "none", color: C.sub }}>
        <b style={{ color: C.text }}>{h.versao}</b>{i === 0 ? " · vigente" : ""} · {dh(h.publicado_em)} · {h.publicado_por || "—"}{h.nota ? ` — ${h.nota}` : ""}</div>)}
    </div>}
  </div>;
}
