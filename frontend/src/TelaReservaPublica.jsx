// TelaReservaPublica.jsx — etapa T2: 🔗 página do RESPONSÁVEL DA RESERVA (#reserva?t=TOKEN) — pública, sem login, sem valores, para o celular.
//   Preenche os dados de cada passageiro da reserva (documento, nascimento, telefone, emergência, saúde) e a foto do crachá
//   quando a viagem pede. "Enviar" confere o que falta e avisa a empresa. Depois da saída da viagem, só leitura.
import { useEffect, useState } from "react";
import { comprimirImagem } from "./utils/comprimirImagem";

const API = import.meta.env.VITE_API_URL || "http://localhost:3001/api";
const dBR = (d) => (d ? new Date(d).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");
const SANGUE = ["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const NOMES_FALTA = { documento: "documento", nascimento: "nascimento", telefone: "telefone", foto: "foto" };
const K = { fundo: "#f1f5f9", card: "#fff", borda: "#e2e8f0", texto: "#0f172a", sub: "#64748b", azul: "#2563eb", verde: "#16a34a", ver: "#dc2626", amar: "#b45309" };
const inp = { width: "100%", boxSizing: "border-box", border: `1px solid ${K.borda}`, borderRadius: 8, padding: "10px 12px", fontSize: 15, background: "#fff", color: K.texto };
const lbl = { fontSize: 12, color: K.sub, margin: "10px 0 4px", display: "block" };

export default function TelaReservaPublica() {
  const token = new URLSearchParams(String(window.location.hash || "").split("?")[1] || "").get("t") || "";
  const [d, setD] = useState(null); const [erro, setErro] = useState(null); const [aberto, setAberto] = useState(null); const [form, setForm] = useState({});
  const [msg, setMsg] = useState(null); const [ocupado, setOcupado] = useState(false);
  const chamar = async (metodo, caminho, corpo) => {
    let r; try { r = await fetch(`${API}/reserva-link/${token}${caminho}`, { method: metodo, headers: { "Content-Type": "application/json" }, body: corpo ? JSON.stringify(corpo) : undefined }); }
    catch { throw new Error("Sem internet — tente de novo."); }
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erro || `Erro ${r.status}`); return j;
  };
  const carregar = () => chamar("GET", "").then((j) => { setD(j); setErro(null); }).catch((e) => setErro(e.message));
  useEffect(() => { carregar(); }, []); // eslint-disable-line

  const abrir = (p) => { setAberto(p.id); setMsg(null); setForm({ ...p }); };
  const salvar = async () => {
    setOcupado(true); setMsg(null);
    try { await chamar("PUT", `/passageiros/${aberto}`, form); await carregar(); setAberto(null); setMsg({ ok: true, t: "Dados salvos." }); }
    catch (e) { setMsg({ ok: false, t: e.message }); } finally { setOcupado(false); }
  };
  const foto = async (pid, arq) => {
    if (!arq) return; setOcupado(true); setMsg(null);
    try {
      const { dataUrl: imagem } = await comprimirImagem(arq, { lado: 900, qualidade: 0.82 });
      await chamar("POST", `/passageiros/${pid}/foto`, { imagem }); await carregar(); setMsg({ ok: true, t: "Foto enviada." });
    } catch (e) { setMsg({ ok: false, t: e.message }); } finally { setOcupado(false); }
  };
  const enviar = async () => {
    setOcupado(true); setMsg(null);
    try { const r = await chamar("POST", "/concluir"); await carregar(); setMsg({ ok: true, t: r.mensagem }); } catch (e) { setMsg({ ok: false, t: e.message }); } finally { setOcupado(false); }
  };

  const pag = { minHeight: "100vh", background: K.fundo, color: K.texto, fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", padding: 16 };
  if (erro) return <div style={pag}><div style={{ maxWidth: 520, margin: "40px auto", background: K.card, borderRadius: 12, padding: 20, textAlign: "center" }}>🔗<div style={{ marginTop: 8 }}>{erro}</div></div></div>;
  if (!d) return <div style={pag}><div style={{ textAlign: "center", marginTop: 60, color: K.sub }}>Carregando…</div></div>;
  const v = d.viagem; const faltam = d.passageiros.filter((p) => p.faltando.length).length;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  return (
    <div style={pag}>
      <div style={{ maxWidth: 560, margin: "0 auto" }}>
        <div style={{ background: K.card, borderRadius: 12, padding: 16, marginBottom: 12, border: `1px solid ${K.borda}` }}>
          <div style={{ fontSize: 12, color: K.sub }}>{d.empresa}</div>
          <div style={{ fontSize: 20, fontWeight: 800, marginTop: 2 }}>🚌 {v.nome}</div>
          <div style={{ fontSize: 13, color: K.sub, marginTop: 4 }}>{[v.origem, v.destino].filter(Boolean).join(" → ")}</div>
          <div style={{ fontSize: 13, marginTop: 4 }}>Saída {dBR(v.saida_em)}{v.retorno_em ? ` · Retorno ${dBR(v.retorno_em)}` : ""}</div>
          <div style={{ fontSize: 13, marginTop: 8 }}>Reserva <b>{d.reserva.codigo}</b> · {d.reserva.responsavel}</div>
        </div>
        {d.editavel ? (
          <div style={{ fontSize: 13.5, color: K.texto, marginBottom: 10, lineHeight: 1.5 }}>
            Preencha os dados de cada passageiro{v.foto_obrigatoria ? " e envie uma foto do rosto (vai no crachá)" : ""}. Depois toque em <b>Enviar para a empresa</b>.
          </div>
        ) : <div style={{ fontSize: 13.5, color: K.amar, marginBottom: 10 }}>A viagem já saiu — os dados ficam só para consulta.</div>}
        {msg && <div style={{ background: msg.ok ? "#dcfce7" : "#fee2e2", color: msg.ok ? K.verde : K.ver, borderRadius: 8, padding: "10px 12px", fontSize: 14, marginBottom: 10 }}>{msg.t}</div>}

        {d.passageiros.map((p) => (
          <div key={p.id} style={{ background: K.card, borderRadius: 12, padding: 14, marginBottom: 10, border: `1px solid ${p.faltando.length ? "#fcd34d" : K.borda}` }}>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              {p.foto_url ? <img src={p.foto_url} alt="" style={{ width: 54, height: 66, objectFit: "cover", borderRadius: 8, border: `1px solid ${K.borda}` }} />
                : <div style={{ width: 54, height: 66, borderRadius: 8, background: "#e2e8f0", display: "flex", alignItems: "center", justifyContent: "center", color: K.sub, fontSize: 22 }}>👤</div>}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 16, overflowWrap: "anywhere" }}>{p.nome}</div>
                <div style={{ fontSize: 12.5, color: K.sub }}>{[p.onibus, p.poltrona && `poltrona ${p.poltrona}`].filter(Boolean).join(" · ") || "poltrona a definir"}</div>
                <div style={{ fontSize: 12.5, marginTop: 2, color: p.faltando.length ? K.amar : K.verde }}>{p.faltando.length ? `Falta: ${p.faltando.map((x) => NOMES_FALTA[x] || x).join(", ")}` : "✓ Completo"}</div>
              </div>
            </div>
            {d.editavel && aberto !== p.id && (
              <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                <button type="button" onClick={() => abrir(p)} style={{ flex: 1, background: K.azul, color: "#fff", border: "none", borderRadius: 8, padding: "10px 12px", fontSize: 14, fontWeight: 600 }}>✎ Preencher dados</button>
                {v.foto_obrigatoria && <label style={{ flex: 1, textAlign: "center", background: "#fff", color: K.azul, border: `1px solid ${K.azul}`, borderRadius: 8, padding: "10px 12px", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
                  📷 {p.foto_url ? "Trocar foto" : "Enviar foto"}<input type="file" accept="image/*" capture="user" style={{ display: "none" }} disabled={ocupado} onChange={(e) => foto(p.id, e.target.files?.[0])} /></label>}
              </div>
            )}
            {aberto === p.id && (
              <div style={{ marginTop: 8 }}>
                <label style={lbl}>Nome completo</label><input style={inp} value={form.nome || ""} onChange={set("nome")} />
                <label style={lbl}>Documento (RG ou CPF)</label><input style={inp} value={form.documento || ""} onChange={set("documento")} />
                <label style={lbl}>Órgão emissor (ex.: SSP/SP — para a lista da ANTT)</label><input style={inp} value={form.documento_orgao || ""} onChange={set("documento_orgao")} />
                <label style={lbl}>Data de nascimento</label><input style={inp} type="date" value={form.nascimento || ""} onChange={set("nascimento")} />
                <label style={lbl}>Telefone</label><input style={inp} inputMode="tel" value={form.telefone || ""} onChange={set("telefone")} />
                <label style={lbl}>Contato de emergência (nome)</label><input style={inp} value={form.emergencia_nome || ""} onChange={set("emergencia_nome")} />
                <label style={lbl}>Telefone de emergência</label><input style={inp} inputMode="tel" value={form.emergencia_telefone || ""} onChange={set("emergencia_telefone")} />
                <label style={lbl}>Tipo sanguíneo</label><select style={inp} value={form.tipo_sanguineo || ""} onChange={set("tipo_sanguineo")}>{SANGUE.map((x) => <option key={x} value={x}>{x || "não sei"}</option>)}</select>
                <label style={{ ...lbl, display: "flex", gap: 8, alignItems: "center", color: K.texto }}><input type="checkbox" checked={!!form.plano_saude} onChange={set("plano_saude")} /> Tem plano de saúde</label>
                {form.plano_saude && <><input style={{ ...inp, marginBottom: 6 }} placeholder="Operadora" value={form.plano_saude_nome || ""} onChange={set("plano_saude_nome")} /><input style={inp} placeholder="Nº da carteirinha" value={form.plano_saude_numero || ""} onChange={set("plano_saude_numero")} /></>}
                <label style={{ ...lbl, display: "flex", gap: 8, alignItems: "center", color: K.texto }}><input type="checkbox" checked={!!form.seguro_viagem} onChange={set("seguro_viagem")} /> Tem seguro viagem</label>
                {form.seguro_viagem && <><input style={{ ...inp, marginBottom: 6 }} placeholder="Seguradora" value={form.seguro_nome || ""} onChange={set("seguro_nome")} /><input style={inp} placeholder="Nº da apólice" value={form.seguro_apolice || ""} onChange={set("seguro_apolice")} /></>}
                <label style={{ ...lbl, display: "flex", gap: 8, alignItems: "center", color: K.texto }}><input type="checkbox" checked={!!form.assistencia} onChange={set("assistencia")} /> Precisa de assistência (mobilidade, saúde…)</label>
                <label style={lbl}>Observação</label><textarea style={{ ...inp, minHeight: 60 }} value={form.obs || ""} onChange={set("obs")} />
                <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                  <button type="button" disabled={ocupado} onClick={salvar} style={{ flex: 2, background: K.verde, color: "#fff", border: "none", borderRadius: 8, padding: "12px", fontSize: 15, fontWeight: 700 }}>{ocupado ? "Salvando…" : "Salvar"}</button>
                  <button type="button" onClick={() => setAberto(null)} style={{ flex: 1, background: "#fff", color: K.sub, border: `1px solid ${K.borda}`, borderRadius: 8, padding: "12px", fontSize: 15 }}>Voltar</button>
                </div>
              </div>
            )}
          </div>
        ))}

        {d.editavel && (
          <button type="button" disabled={ocupado} onClick={enviar}
            style={{ width: "100%", background: faltam ? "#94a3b8" : K.verde, color: "#fff", border: "none", borderRadius: 10, padding: "14px", fontSize: 16, fontWeight: 800, margin: "6px 0 24px" }}>
            {d.reserva.enviada_em ? "✓ Enviado — enviar de novo" : faltam ? `Enviar para a empresa (faltam ${faltam})` : "Enviar para a empresa"}
          </button>
        )}
        <div style={{ textAlign: "center", fontSize: 11, color: K.sub, paddingBottom: 20 }}>Seus dados são usados só para esta viagem (lista de passageiros e crachá).</div>
      </div>
    </div>
  );
}
