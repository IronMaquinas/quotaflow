// plataforma/FundadoresPlataforma.jsx — etapa Q41: 🎁 campanha de fundadores (só o admin da plataforma)
//   • Campanhas: código do link (#signup?promo=CODIGO), desconto do 1º período e depois, vagas, teto de usuários, data final, ativa.
//   • Empresas que entraram pelo link: aprovar (vira fundadora — e-mail de boas-vindas) ou recusar (segue sem desconto, libera a vaga).
//   • Teto de usuários de cada empresa (vazio = sem teto). O desconto entra sozinho na assinatura: 75% → 50% na data certa.
import { useEffect, useState } from "react";
import { confirmar } from "../components/shared/dialogos";
import { Toggle } from "./ModulosPlataforma";

const VAZIA = { codigo: "", nome: "", desconto_inicial: 75, meses_inicial: 12, desconto_depois: 50, vagas: 15, max_usuarios: 10, ate: "", ativa: true };
const ST = { pendente: ["⏳ Aguardando você", "warn"], fundador: ["🎁 Fundadora", "success"], recusado: ["✕ Recusada", "muted"], encerrado: ["⏹ Encerrada (cancelou)", "muted"] };
const dBR = (v) => (v ? new Date(String(v).length === 10 ? `${v}T12:00:00` : v).toLocaleDateString("pt-BR") : "—");
const linkDe = (codigo) => `${window.location.origin}/#signup?promo=${encodeURIComponent(codigo)}`;

export default function FundadoresPlataforma({ token, chamar, C, input, label, card, btn, onAviso }) {
  const [d, setD] = useState(null); const [erro, setErro] = useState(""); const [form, setForm] = useState(null); const [env, setEnv] = useState(false);
  const [recusa, setRecusa] = useState(null); const [tetos, setTetos] = useState({});
  const carregar = async () => { try { setD(await chamar(token, "GET", "/fundadores")); setErro(""); } catch (e) { setErro(e.message); } };
  useEffect(() => { carregar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const salvarCampanha = async () => {
    setEnv(true); setErro("");
    try { setD(form.id ? await chamar(token, "PUT", `/campanhas/${form.id}`, form) : await chamar(token, "POST", "/campanhas", form)); setForm(null); onAviso?.("🎁 Campanha salva."); }
    catch (e) { setErro(e.message); } finally { setEnv(false); }
  };
  const decidir = async (t, aprovar, motivo) => {
    if (aprovar && !(await confirmar(`Aprovar ${t.nome} como fundadora? Ela recebe um e-mail e o desconto entra sozinho quando a assinatura for ativada.`, { titulo: "🎁 Aprovar fundadora", confirmarTexto: "Aprovar" }))) return;
    setEnv(true); setErro("");
    try { setD(await chamar(token, "POST", `/fundadores/${t.id}/decidir`, { aprovar, motivo })); setRecusa(null); onAviso?.(aprovar ? `🎁 ${t.nome} agora é fundadora.` : `${t.nome} segue sem desconto — a vaga foi liberada.`); }
    catch (e) { setErro(e.message); } finally { setEnv(false); }
  };
  const salvarTeto = async (t) => {
    setEnv(true); setErro("");
    try { await chamar(token, "PUT", `/empresas/${t.id}/max-usuarios`, { max_usuarios: tetos[t.id] }); setTetos((x) => { const n = { ...x }; delete n[t.id]; return n; }); await carregar(); onAviso?.(`👥 Teto de ${t.nome} atualizado.`); }
    catch (e) { setErro(e.message); } finally { setEnv(false); }
  };
  const copiar = async (codigo) => { try { await navigator.clipboard.writeText(linkDe(codigo)); onAviso?.("🔗 Link copiado — é só colar no post."); } catch { onAviso?.(linkDe(codigo)); } };

  if (erro && !d) return <div style={{ ...card, padding: 16, color: C.danger }}>⚠ {erro}</div>;
  if (!d) return <div style={{ color: C.muted }}>Carregando…</div>;
  const campo = (k, rot, tipo = "text", extra = {}) => <div key={k}><span style={label}>{rot}</span>
    <input type={tipo} value={form[k] ?? ""} onChange={(e) => setForm({ ...form, [k]: e.target.value })} style={input} {...extra} /></div>;
  const cor = (k) => C[k] || C.sub;

  return <div style={{ display: "grid", gap: 14, maxWidth: 1080 }}>
    <div>
      <div style={{ fontSize: 20, fontWeight: 700 }}>🎁 Fundadores</div>
      <div style={{ fontSize: 13, color: C.sub, marginTop: 4, lineHeight: 1.5 }}>
        Quem cria a conta pelo link da campanha segura uma vaga e fica <b style={{ color: C.text }}>aguardando você</b>. Aprovada, vira fundadora: o desconto entra sozinho na assinatura —
        o 1º desconto conta da <b style={{ color: C.text }}>1ª cobrança</b> (início da assinatura ativa) e depois vale o 2º desconto para sempre. Cancelou a assinatura → perde o desconto, mesmo se voltar.
      </div>
    </div>
    {erro && <div style={{ color: C.danger, fontSize: 13 }}>⚠ {erro}</div>}

    {form ? <div style={{ ...card, padding: 14, display: "grid", gap: 10 }}>
      <div style={{ fontWeight: 700 }}>{form.id ? "✏ Editar campanha" : "＋ Nova campanha"}</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: 10 }}>
        {campo("nome", "NOME (APARECE NO CADASTRO)", "text", { placeholder: "Fundadores Black Belt" })}
        {campo("codigo", "CÓDIGO DO LINK", "text", { placeholder: "FUNDADORES" })}
        {campo("desconto_inicial", "1º DESCONTO (%)", "number", { min: 0, max: 100 })}
        {campo("meses_inicial", "POR QUANTOS MESES", "number", { min: 1 })}
        {campo("desconto_depois", "DEPOIS, PARA SEMPRE (%)", "number", { min: 0, max: 100 })}
        {campo("vagas", "VAGAS", "number", { min: 1 })}
        {campo("max_usuarios", "TETO DE USUÁRIOS (VAZIO = SEM)", "number", { min: 1 })}
        {campo("ate", "ADERIR ATÉ (OPCIONAL)", "date")}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}><Toggle C={C} ligado={form.ativa !== false} onChange={(v) => setForm({ ...form, ativa: v })} rotulo="Campanha ativa" /><span style={{ fontSize: 13 }}>{form.ativa !== false ? "Ativa — o link aceita cadastros" : "Encerrada — o link avisa e o cadastro segue sem desconto"}</span></div>
      <div style={{ fontSize: 12, color: C.muted }}>O teto de usuários vale para as empresas que entrarem daqui para frente; para quem já entrou, ajuste na lista abaixo.</div>
      <div style={{ display: "flex", gap: 8 }}><button type="button" disabled={env} onClick={salvarCampanha} style={{ ...btn(C.accent), cursor: "pointer" }}>💾 Salvar</button><button type="button" onClick={() => setForm(null)} style={{ ...btn(C.sub, false), cursor: "pointer" }}>Cancelar</button></div>
    </div> : <button type="button" onClick={() => setForm({ ...VAZIA })} style={{ ...btn(C.accent), cursor: "pointer", justifySelf: "start" }}>＋ Nova campanha</button>}

    {!d.campanhas.length && !form && <div style={{ ...card, padding: 16, color: C.sub, fontSize: 13 }}>Nenhuma campanha ainda. Crie a primeira e copie o link para o LinkedIn.</div>}

    {d.campanhas.map((c) => {
      const usadas = c.empresas.filter((e) => ["pendente", "fundador"].includes(e.status)).length;
      return <div key={c.id} style={{ ...card, padding: 14, display: "grid", gap: 10 }}>
        <div style={{ display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap" }}>
          <b style={{ fontSize: 16 }}>🎁 {c.nome}</b><span style={{ fontSize: 12.5, color: C.muted }}>{c.codigo}</span>
          <span style={{ fontSize: 12.5, color: c.aberta ? C.success : C.warn }}>{c.aberta ? "● aberta" : `● ${c.motivo || "fechada"}`}</span>
          <span style={{ flex: 1 }} />
          <button type="button" onClick={() => copiar(c.codigo)} style={{ ...btn(C.accent, false), cursor: "pointer" }}>🔗 Copiar link</button>
          <button type="button" onClick={() => setForm({ ...c, ate: c.ate ? String(c.ate).slice(0, 10) : "", max_usuarios: c.max_usuarios ?? "" })} style={{ ...btn(C.sub, false), cursor: "pointer" }}>✏ Editar</button>
        </div>
        <div style={{ fontSize: 13, color: C.sub, lineHeight: 1.6 }}>
          <b style={{ color: C.text }}>{Number(c.desconto_inicial)}%</b> nos primeiros {c.meses_inicial} meses → <b style={{ color: C.text }}>{Number(c.desconto_depois)}%</b> para sempre ·
          vagas <b style={{ color: C.text }}>{usadas} de {c.vagas}</b> ({c.vagas_restantes} livres) · teto {c.max_usuarios ? `${c.max_usuarios} usuários` : "sem teto"}{c.ate ? ` · aderir até ${dBR(c.ate)}` : ""}
          <div style={{ fontSize: 12, color: C.muted, wordBreak: "break-all" }}>{linkDe(c.codigo)}</div>
        </div>
        {c.empresas.length > 0 && <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead><tr style={{ color: C.muted, fontSize: 11, textAlign: "left" }}>{["EMPRESA", "SITUAÇÃO", "USUÁRIOS / TETO", "ASSINATURA", "DESCONTO", ""].map((h) => <th key={h} style={{ padding: "6px 8px", borderBottom: `1px solid ${C.border}`, fontWeight: 600 }}>{h}</th>)}</tr></thead>
          <tbody>{c.empresas.map((e) => {
            const [rot, k] = ST[e.status] || [e.status, "sub"]; const tt = tetos[e.id];
            return <tr key={e.id} style={{ borderBottom: `1px solid ${C.border}` }}>
              <td style={{ padding: "8px" }}><b>{e.nome}</b><div style={{ fontSize: 11.5, color: C.muted }}>{e.cnpj || "—"} · {e.email || "—"} · desde {dBR(e.desde)}</div>{e.obs && <div style={{ fontSize: 11.5, color: C.muted }}>{e.obs}</div>}</td>
              <td style={{ padding: "8px", color: cor(k), whiteSpace: "nowrap" }}>{rot}</td>
              <td style={{ padding: "8px", whiteSpace: "nowrap" }}>
                <span style={{ color: e.max_usuarios != null && e.usuarios >= e.max_usuarios ? C.warn : C.text }}>{e.usuarios}</span> /
                <input type="number" min={1} value={tt ?? (e.max_usuarios ?? "")} placeholder="sem" onChange={(x) => setTetos({ ...tetos, [e.id]: x.target.value })} style={{ ...input, width: 70, padding: "4px 6px", display: "inline-block", marginLeft: 4 }} />
                {tt !== undefined && <button type="button" disabled={env} onClick={() => salvarTeto(e)} style={{ ...btn(C.accent), cursor: "pointer", padding: "4px 8px", marginLeft: 4 }}>OK</button>}
              </td>
              <td style={{ padding: "8px", color: C.sub }}>{e.assinatura || "—"}{e.primeira_cobranca ? <div style={{ fontSize: 11.5, color: C.muted }}>1ª cobrança {dBR(e.primeira_cobranca)}</div> : null}</td>
              <td style={{ padding: "8px", color: C.sub }}>{e.fase ? <>{e.fase.pct}%<div style={{ fontSize: 11.5, color: C.muted }}>{e.fase.fase === "inicial" ? `vira ${Number(c.desconto_depois)}% em ${dBR(e.fase.muda_em)}` : "para sempre"}</div></> : e.status === "fundador" ? <span style={{ fontSize: 12 }}>entra ao ativar</span> : "—"}</td>
              <td style={{ padding: "8px", whiteSpace: "nowrap" }}>{e.status === "pendente" && (recusa?.id === e.id
                ? <span style={{ display: "inline-flex", gap: 6 }}><input value={recusa.motivo} onChange={(x) => setRecusa({ ...recusa, motivo: x.target.value })} placeholder="motivo (só para você)" style={{ ...input, width: 170, padding: "4px 6px" }} />
                  <button type="button" disabled={env} onClick={() => decidir(e, false, recusa.motivo)} style={{ ...btn(C.danger), cursor: "pointer", padding: "4px 8px" }}>Recusar</button><button type="button" onClick={() => setRecusa(null)} style={{ ...btn(C.sub, false), cursor: "pointer", padding: "4px 8px" }}>✕</button></span>
                : <span style={{ display: "inline-flex", gap: 6 }}><button type="button" disabled={env} onClick={() => decidir(e, true)} style={{ ...btn(C.success), cursor: "pointer", padding: "5px 10px" }}>✓ Aprovar</button>
                  <button type="button" onClick={() => setRecusa({ id: e.id, motivo: "" })} style={{ ...btn(C.sub, false), cursor: "pointer", padding: "5px 10px" }}>Recusar</button></span>)}</td>
            </tr>;
          })}</tbody></table></div>}
      </div>;
    })}
  </div>;
}
