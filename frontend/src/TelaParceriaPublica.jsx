// TelaParceriaPublica.jsx — etapa T4: 🤝 convite da agência para a empresa de ônibus (#parceria?t=TOKEN) — público, sem login, sem valores
//   Empresa sem conta: cria a conta "🤝 Parceiro de ônibus" (gratuita) e a viagem já aparece ao entrar.
//   Empresa com conta: entra no QuotaFlow e aceita em 🚌 Viagens e embarque (o convite aparece pelo CNPJ).
import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL || "http://localhost:3001/api";
const dBR = (d) => (d ? new Date(d).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");
const K = { fundo: "#f1f5f9", card: "#fff", borda: "#e2e8f0", texto: "#0f172a", sub: "#64748b", azul: "#2563eb", verde: "#16a34a", ver: "#dc2626" };
const inp = { width: "100%", boxSizing: "border-box", border: `1px solid ${K.borda}`, borderRadius: 8, padding: "10px 12px", fontSize: 15, background: "#fff", color: K.texto };
const lbl = { fontSize: 12, color: K.sub, margin: "10px 0 4px", display: "block" };

export default function TelaParceriaPublica() {
  const token = new URLSearchParams(String(window.location.hash || "").split("?")[1] || "").get("t") || "";
  const [d, setD] = useState(null); const [erro, setErro] = useState(null); const [f, setF] = useState({ nome: "", email: "", senha: "", senha2: "", telefone: "", aceite_termos: false });
  const [msg, setMsg] = useState(null); const [ocupado, setOcupado] = useState(false); const [feito, setFeito] = useState(null);
  useEffect(() => {
    fetch(`${API}/parceria-convite/${token}`).then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erro || `Erro ${r.status}`); setD(j); setF((x) => ({ ...x, email: j.email || "" })); })
      .catch((e) => setErro(e.message === "Failed to fetch" ? "Sem internet — tente de novo." : e.message));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const criar = async () => {
    setMsg(null);
    if (!f.nome.trim()) return setMsg("Informe o seu nome."); if (f.senha.length < 6) return setMsg("A senha deve ter ao menos 6 caracteres."); if (f.senha !== f.senha2) return setMsg("As senhas não conferem.");
    if (!f.aceite_termos) return setMsg("Para criar a conta, leia e aceite os Termos de Uso e a Política de Privacidade.");
    setOcupado(true);
    try { const r = await fetch(`${API}/parceria-convite/${token}/conta`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erro || `Erro ${r.status}`); setFeito(j); }
    catch (e) { setMsg(e.message === "Failed to fetch" ? "Sem internet — tente de novo." : e.message); } finally { setOcupado(false); }
  };
  const entrar = () => { window.location.hash = "#login"; };
  const pag = { minHeight: "100vh", background: K.fundo, color: K.texto, fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", padding: 16 };
  const caixa = { maxWidth: 520, margin: "0 auto", background: K.card, borderRadius: 12, padding: 18, border: `1px solid ${K.borda}` };
  const btn = (cor) => ({ width: "100%", background: cor, color: "#fff", border: "none", borderRadius: 10, padding: 13, fontSize: 15, fontWeight: 700, marginTop: 14, cursor: "pointer" });
  if (erro) return <div style={pag}><div style={{ ...caixa, marginTop: 40, textAlign: "center" }}>🤝<div style={{ marginTop: 8 }}>{erro}</div></div></div>;
  if (!d) return <div style={pag}><div style={{ textAlign: "center", marginTop: 60, color: K.sub }}>Carregando…</div></div>;
  return <div style={pag}><div style={caixa}>
    <div style={{ fontSize: 12, color: K.sub }}>Convite de {d.agencia}</div>
    <div style={{ fontSize: 20, fontWeight: 800, marginTop: 2 }}>🤝 {d.viagem.nome}</div>
    <div style={{ fontSize: 13.5, color: K.sub, marginTop: 4 }}>{d.viagem.origem} → {d.viagem.destino} · {d.onibus}</div>
    <div style={{ fontSize: 13.5, marginTop: 4 }}>Saída {dBR(d.viagem.saida_em)}{d.viagem.retorno_em ? ` · Retorno ${dBR(d.viagem.retorno_em)}` : ""}</div>
    <div style={{ fontSize: 13.5, marginTop: 10, lineHeight: 1.5 }}>Empresa convidada: <b>{d.empresa_nome || "—"}</b> · CNPJ {d.cnpj}</div>
    <div style={{ background: K.fundo, borderRadius: 8, padding: "10px 12px", fontSize: 13, marginTop: 12, lineHeight: 1.5 }}>No QuotaFlow você vê a lista de passageiros do seu ônibus, faz o embarque pelo QR do crachá, imprime a relação de passageiros da ANTT e preenche veículo, motoristas e documentos. <b>Gratuito</b> para a empresa de ônibus.</div>
    {feito ? <><div style={{ color: K.verde, marginTop: 14, fontSize: 14.5 }}>✔ {feito.mensagem}</div><button type="button" onClick={entrar} style={btn(K.azul)}>Entrar no QuotaFlow</button></>
      : d.empresa_existe || d.status === "ativo" ? <><div style={{ marginTop: 14, fontSize: 14 }}>{d.status === "ativo" ? "Este convite já foi aceito." : "Sua empresa já tem conta no QuotaFlow."} Entre e abra <b>🚌 Viagens e embarque</b> — o convite está lá para aceitar.</div><button type="button" onClick={entrar} style={btn(K.azul)}>Entrar no QuotaFlow</button></>
      : <>
        <div style={{ fontWeight: 700, marginTop: 16 }}>Criar a conta da empresa</div>
        <label style={lbl}>Seu nome</label><input style={inp} value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} />
        <label style={lbl}>E-mail (será o seu login)</label><input style={inp} type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <label style={lbl}>Telefone</label><input style={inp} inputMode="tel" value={f.telefone} onChange={(e) => setF({ ...f, telefone: e.target.value })} />
        <label style={lbl}>Senha (mín. 6)</label><input style={inp} type="password" value={f.senha} onChange={(e) => setF({ ...f, senha: e.target.value })} />
        <label style={lbl}>Repita a senha</label><input style={inp} type="password" value={f.senha2} onChange={(e) => setF({ ...f, senha2: e.target.value })} />
        <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 13.5, lineHeight: 1.5, marginTop: 14, cursor: "pointer" }}>
          <input type="checkbox" checked={f.aceite_termos} onChange={(e) => setF({ ...f, aceite_termos: e.target.checked })} style={{ width: 20, height: 20, marginTop: 1, flexShrink: 0 }} />
          <span>Li e aceito os <a href="#termos" target="_blank" rel="noopener" style={{ color: K.azul }}>Termos de Uso</a> e a <a href="#privacidade" target="_blank" rel="noopener" style={{ color: K.azul }}>Política de Privacidade</a>, inclusive em nome da empresa.</span>
        </label>
        {msg && <div style={{ color: K.ver, fontSize: 13.5, marginTop: 10 }}>{msg}</div>}
        <button type="button" disabled={ocupado} onClick={criar} style={btn(K.verde)}>{ocupado ? "Criando…" : "Criar conta e aceitar"}</button>
        <div style={{ textAlign: "center", fontSize: 12.5, color: K.sub, marginTop: 10 }}>Já tem conta? <a href="#login" style={{ color: K.azul }}>Entrar</a></div>
      </>}
  </div></div>;
}
