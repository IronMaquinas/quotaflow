// components/turismo/ModoEmbarque.jsx — etapa T3: 🚦 MODO EMBARQUE (celular do guia / da equipe)
//   Ida: saída e cada ponto de embarque. Volta: retorno (todos embarcam) e cada ponto de desembarque até a saída.
//   Por ponto: ✔ embarcou/desceu · ✖ ausente (motivo) · ↔ mudança (motivo + outro ponto) · desfazer. Quem e quando ficam gravados.
//   📷 Ler crachá: câmera lendo o QR (leitor nativo do navegador; no iPhone, leitura por jsQR) — confirma com foto, nome e poltrona.
//   Atualiza sozinho a cada 20 s (mais de um guia na mesma viagem).
import { useEffect, useRef, useState } from "react";
import apiService from "../../services/apiService";
import { avisar } from "../shared/dialogos";

const erroDe = (e) => e?.response?.data?.erro || e?.message || "Falha";
const hora = (d) => (d ? new Date(d).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "");
const ROT = { embarcou: "✔ Embarcou", desembarcou: "✔ Desceu", ausente: "✖ Ausente", mudou: "↔ Mudança" };

export default function ModoEmbarque({ C, s, viagemId, base = null }) { // T4: base = rota da empresa de ônibus parceira
  const API = base || `/turismo/viagens/${viagemId}`;
  const [trecho, setTrecho] = useState(() => { try { return localStorage.getItem("embarque_trecho") || "ida"; } catch { return "ida"; } });
  const [onibus, setOnibus] = useState(""); const [d, setD] = useState(null); const [erro, setErro] = useState(""); const [ponto, setPonto] = useState(null);
  const [soFaltam, setSoFaltam] = useState(false); const [motivo, setMotivo] = useState(null); const [ler, setLer] = useState(false); const [busca, setBusca] = useState("");
  const carregar = () => apiService.get(`${API}/embarque?trecho=${trecho}${onibus ? `&onibus=${onibus}` : ""}`).then((r) => { setD(r); setErro(""); }).catch((e) => setErro(erroDe(e)));
  useEffect(() => { setD(null); setPonto(null); carregar(); try { localStorage.setItem("embarque_trecho", trecho); } catch { /* ok */ } }, [trecho, onibus, viagemId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const t = setInterval(() => { if (!document.hidden && !motivo && !ler) carregar(); }, 20000); return () => clearInterval(t); }); // eslint-disable-line react-hooks/exhaustive-deps

  if (erro && !d) return <div style={{ ...s.card, padding: 14, color: C.warn }}>⚠ {erro}</div>;
  if (!d) return <div style={{ color: C.textSub, padding: 10 }}>Carregando…</div>;
  const pt = d.pontos.find((x) => `${x.etapa}:${x.id}` === ponto) || d.pontos.find((x) => x.faltam > 0) || d.pontos[0];
  const chave = pt ? `${pt.etapa}:${pt.id}` : null;
  const daqui = pt ? d.passageiros.filter((p) => p[pt.etapa]?.ponto === pt.id || (p[pt.etapa]?.registro?.status === "mudou" && p[pt.etapa].registro.ponto_real_id === pt.id)) : [];
  const q = busca.trim().toLowerCase();
  const lista = daqui.filter((p) => (!soFaltam || !p[pt.etapa].registro) && (!q || p.nome.toLowerCase().includes(q) || String(p.poltrona || "") === q));
  const tot = d.pontos.reduce((t, x) => ({ esp: t.esp + x.esperados, ok: t.ok + x.ok, aus: t.aus + x.ausentes, mud: t.mud + x.mudaram, falta: t.falta + x.faltam }), { esp: 0, ok: 0, aus: 0, mud: 0, falta: 0 });
  const outros = d.pontos.filter((x) => x.etapa === pt?.etapa && x.id !== pt?.id);

  const marcar = async (p, status, extra = {}) => {
    try { const r = await apiService.post(`${API}/embarque`, { trecho, etapa: pt.etapa, passageiro_id: p.id, status, onibus_id: onibus || undefined, ponto_atual: pt.id, ...extra });
      if (r.avisos?.length) avisar(`⚠ ${r.avisos.join("\n")}`); carregar(); return true; } catch (e) { avisar(`⚠ ${erroDe(e)}`); return false; }
  };
  const bt = (cor, ativo) => ({ minWidth: 44, height: 40, borderRadius: 8, border: `1px solid ${ativo ? cor : C.border}`, background: ativo ? cor : "transparent", color: ativo ? "#fff" : cor, fontSize: 17, fontWeight: 700, cursor: "pointer" });
  const corSt = { embarcou: "#16a34a", desembarcou: "#16a34a", ausente: "#dc2626", mudou: "#d97706" };
  const okSt = pt?.etapa === "desembarque" ? "desembarcou" : "embarcou";

  return <div style={{ display: "grid", gap: 10 }}>
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
      {[["ida", "➡ Ida"], ["volta", "⬅ Volta"]].map(([k, l]) => <button key={k} type="button" onClick={() => setTrecho(k)} style={{ ...s.btn(trecho === k), cursor: "pointer" }}>{l}</button>)}
      {d.onibus.length > 1 && <select value={onibus} onChange={(e) => setOnibus(e.target.value)} style={s.input}><option value="">Todos os ônibus</option>{d.onibus.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}</select>}
      <span style={{ flex: 1 }} />
      <button type="button" onClick={() => setLer(true)} style={{ ...s.btn(true), cursor: "pointer", padding: "9px 16px", fontSize: 14 }}>📷 Ler crachá</button>
    </div>
    <div style={{ fontSize: 13, color: C.textSub }}>{trecho === "ida" ? "Ida" : "Volta"}: <b style={{ color: C.text }}>{tot.ok}</b> de {tot.esp} {trecho === "ida" ? "embarcados" : "marcados"}{tot.aus ? ` · ✖ ${tot.aus} ausente(s)` : ""}{tot.mud ? ` · ↔ ${tot.mud} mudança(s)` : ""}{tot.falta ? ` · ${tot.falta} sem marcação` : " · ✔ todos marcados"}</div>

    <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 4 }}>
      {d.pontos.map((x, i) => { const k = `${x.etapa}:${x.id}`; const sel = k === chave; const feito = x.esperados > 0 && !x.faltam;
        return <button key={k} type="button" onClick={() => setPonto(k)} style={{ flex: "0 0 auto", textAlign: "left", borderRadius: 10, padding: "8px 12px", cursor: "pointer", border: `2px solid ${sel ? C.accent : C.border}`, background: sel ? `${C.accent}22` : "transparent", color: C.text, minWidth: 140 }}>
          <div style={{ fontSize: 11, color: C.textSub }}>{i + 1}. {x.etapa === "embarque" ? "🟢 embarque" : "🔴 desembarque"}</div>
          <div style={{ fontWeight: 700, fontSize: 13.5, whiteSpace: "nowrap", maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis" }}>{feito ? "✔ " : ""}{x.nome}</div>
          <div style={{ fontSize: 12, color: C.textSub }}>{x.ok}/{x.esperados}{x.ausentes ? ` · ✖${x.ausentes}` : ""}{x.mudaram ? ` · ↔${x.mudaram}` : ""}{x.vieram ? ` · +${x.vieram}` : ""}</div>
        </button>; })}
    </div>

    {pt && <div style={{ ...s.card, padding: "10px 12px", display: "grid", gap: 8 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <b style={{ fontSize: 14.5 }}>{pt.etapa === "embarque" ? "Embarcam" : "Descem"} em {pt.nome}</b>
        <span style={{ flex: 1 }} />
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="🔎 nome ou poltrona" style={{ ...s.input, width: 160 }} />
        <label style={{ fontSize: 12.5, display: "flex", gap: 5, alignItems: "center", cursor: "pointer" }}><input type="checkbox" checked={soFaltam} onChange={(e) => setSoFaltam(e.target.checked)} /> só os que faltam</label>
      </div>
      {!lista.length && <div style={{ color: C.textSub, fontSize: 13 }}>{daqui.length ? "Ninguém neste filtro." : "Nenhum passageiro neste ponto."}</div>}
      {lista.map((p) => { const reg = p[pt.etapa].registro; const veio = reg?.status === "mudou" && reg.ponto_real_id === pt.id && p[pt.etapa].ponto !== pt.id;
        return <div key={p.id} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", borderTop: `1px solid ${C.border}`, paddingTop: 8 }}>
          <div style={{ width: 40, textAlign: "center", fontWeight: 800, fontSize: 15, color: C.textSub }}>{p.poltrona || "—"}</div>
          <div style={{ flex: "1 1 160px", minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 14 }}>{p.nome}{p.assistencia ? " ♿" : ""}{p.menor ? " 🧒" : ""}</div>
            <div style={{ fontSize: 11.5, color: C.textSub }}>{[!onibus && p.onibus, p.reserva && `${p.reserva} · ${p.responsavel}`, p.telefone].filter(Boolean).join(" · ")}</div>
            {reg && <div style={{ fontSize: 11.5, color: corSt[reg.status] }}>{ROT[reg.status]}{veio ? ` (era de ${d.pontos.find((x) => x.id === p[pt.etapa].ponto && x.etapa === pt.etapa)?.nome || "outro ponto"})` : ""}{reg.status === "mudou" && reg.ponto_real_id && !veio ? ` → ${d.pontos.find((x) => x.id === reg.ponto_real_id && x.etapa === pt.etapa)?.nome || reg.ponto_real_id}` : ""}{reg.motivo ? ` — ${reg.motivo}` : ""} · {reg.por} {hora(reg.em)}{reg.via === "qr" ? " · QR" : ""}</div>}
          </div>
          <div style={{ display: "flex", gap: 5 }}>
            <button type="button" title={pt.etapa === "embarque" ? "Embarcou" : "Desceu"} onClick={() => marcar(p, okSt)} style={bt("#16a34a", reg?.status === okSt)}>✔</button>
            {pt.etapa === "embarque" && <button type="button" title="Ausente" onClick={() => setMotivo({ p, status: "ausente", texto: reg?.status === "ausente" ? reg.motivo : "" })} style={bt("#dc2626", reg?.status === "ausente")}>✖</button>}
            <button type="button" title="Mudança" onClick={() => setMotivo({ p, status: "mudou", texto: reg?.status === "mudou" ? reg.motivo : "", ponto: reg?.ponto_real_id || "" })} style={bt("#d97706", reg?.status === "mudou")}>↔</button>
            {reg && <button type="button" title="Desfazer" onClick={() => marcar(p, null)} style={{ ...bt(C.textSub, false), fontSize: 13 }}>↺</button>}
          </div>
        </div>; })}
    </div>}

    {motivo && <ModalMotivo C={C} s={s} m={motivo} outros={outros} etapa={pt.etapa} trecho={trecho} onFechar={() => setMotivo(null)}
      onOk={async (texto, novo) => { if (await marcar(motivo.p, motivo.status, { motivo: texto, ponto_real_id: novo || null })) setMotivo(null); }} />}
    {ler && <LeitorCracha C={C} s={s} api={API} trecho={trecho} etapa={pt?.etapa || "embarque"} ponto={pt} onibus={onibus} onFechar={() => { setLer(false); carregar(); }} />}
  </div>;
}

function ModalMotivo({ C, s, m, outros, etapa, trecho, onFechar, onOk }) {
  const [texto, setTexto] = useState(m.texto || ""); const [novo, setNovo] = useState(m.ponto || "");
  const ausente = m.status === "ausente";
  const sugest = ausente ? ["Não apareceu", "Desistiu da viagem", "Avisou que não vai", "Telefone não atende"]
    : etapa === "desembarque" ? ["Desceu em outro ponto", "Ficou no destino", "Família buscou"] : trecho === "volta" ? ["Volta por conta própria", "Volta em outro ônibus"] : ["Embarcou em outro ponto", "Trocou de ônibus", "Vai por conta própria"];
  return <div onClick={onFechar} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.6)", zIndex: 700, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
    <div onClick={(e) => e.stopPropagation()} style={{ ...s.card, padding: "16px 18px", width: "min(440px, 100%)", display: "grid", gap: 10, color: C.text }}>
      <b>{ausente ? "✖ Ausente" : "↔ Mudança"} — {m.p.nome}</b>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{sugest.map((x) => <button key={x} type="button" onClick={() => setTexto(x)} style={{ ...s.btn(texto === x), cursor: "pointer", fontSize: 12, padding: "4px 10px" }}>{x}</button>)}</div>
      <textarea value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Motivo (obrigatório)" rows={3} style={{ ...s.input, width: "100%", resize: "vertical" }} />
      {!ausente && outros.length > 0 && <label style={{ fontSize: 12.5, display: "grid", gap: 4 }}>{etapa === "embarque" ? "Embarcou em" : "Desceu em"} (opcional)
        <select value={novo} onChange={(e) => setNovo(e.target.value)} style={s.input}><option value="">— não se aplica —</option>{outros.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></label>}
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}><button type="button" onClick={onFechar} style={{ ...s.btn(false), cursor: "pointer" }}>Voltar</button>
        <button type="button" disabled={texto.trim().length < 3} onClick={() => onOk(texto.trim(), novo)} style={{ ...s.btn(true), cursor: "pointer" }}>Registrar</button></div>
    </div></div>;
}

// 📷 câmera lendo o QR do crachá ("QF:<token>"). BarcodeDetector (Android/Chrome) ou jsQR (iPhone e o resto).
function LeitorCracha({ C, s, api, trecho, etapa, ponto, onibus, onFechar }) {
  const video = useRef(null); const canvas = useRef(null); const ultimo = useRef({ t: "", em: 0 }); const ocupado = useRef(false);
  const [res, setRes] = useState(null); const [erro, setErro] = useState(""); const [n, setN] = useState(0);
  useEffect(() => {
    let parar = false; let stream = null; let det = null; let jsQR = null; let timer = null;
    (async () => {
      try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false }); }
      catch { setErro("Não consegui abrir a câmera — libere o acesso no navegador (ou marque pela lista)."); return; }
      if (parar) { stream.getTracks().forEach((t) => t.stop()); return; }
      video.current.srcObject = stream; await video.current.play().catch(() => {});
      try { if ("BarcodeDetector" in window && (await window.BarcodeDetector.getSupportedFormats()).includes("qr_code")) det = new window.BarcodeDetector({ formats: ["qr_code"] }); } catch { det = null; }
      if (!det) jsQR = (await import("jsqr")).default;
      const passo = async () => {
        if (parar) return;
        try {
          const v = video.current; let texto = null;
          if (v && v.readyState >= 2) {
            if (det) { const r = await det.detect(v); texto = r[0]?.rawValue || null; }
            else { const c = canvas.current; const w = 480; const h = Math.round((v.videoHeight / v.videoWidth) * w) || 360; c.width = w; c.height = h; const ctx = c.getContext("2d", { willReadFrequently: true }); ctx.drawImage(v, 0, 0, w, h); const r = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: "dontInvert" }); texto = r?.data || null; }
          }
          if (texto && !ocupado.current && !(texto === ultimo.current.t && Date.now() - ultimo.current.em < 4000)) { ultimo.current = { t: texto, em: Date.now() }; await enviar(texto); }
        } catch { /* quadro ruim: segue */ }
        timer = setTimeout(passo, 250);
      };
      passo();
    })();
    return () => { parar = true; clearTimeout(timer); if (stream) stream.getTracks().forEach((t) => t.stop()); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const enviar = async (texto) => {
    ocupado.current = true;
    try { const r = await apiService.post(`${api}/embarque`, { trecho, etapa, qr: texto, onibus_id: onibus || undefined, ponto_atual: ponto?.id });
      setRes({ ok: true, ...r }); setN((x) => x + (r.ja ? 0 : 1)); try { navigator.vibrate?.(120); } catch { /* ok */ } }
    catch (e) { setRes({ ok: false, erro: erroDe(e) }); try { navigator.vibrate?.([80, 60, 80]); } catch { /* ok */ } }
    finally { ocupado.current = false; }
  };
  const P = res?.passageiro;
  return <div style={{ position: "fixed", inset: 0, background: "#000", zIndex: 800, display: "flex", flexDirection: "column" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px", color: "#fff" }}>
      <b style={{ flex: 1, fontSize: 14 }}>📷 {trecho === "ida" ? "Ida" : "Volta"} · {etapa === "embarque" ? "embarque" : "desembarque"}{ponto ? ` · ${ponto.nome}` : ""}{n ? ` · ${n} lido(s)` : ""}</b>
      <button type="button" onClick={onFechar} style={{ ...s.btn(false), cursor: "pointer", background: "#fff", color: "#000" }}>Fechar</button>
    </div>
    <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
      <video ref={video} playsInline muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      <canvas ref={canvas} style={{ display: "none" }} />
      <div style={{ position: "absolute", left: "50%", top: "45%", width: 230, height: 230, transform: "translate(-50%,-50%)", border: "3px solid #ffffffcc", borderRadius: 16, pointerEvents: "none" }} />
      {erro && <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", padding: 24, textAlign: "center" }}>{erro}</div>}
    </div>
    <div style={{ minHeight: 110, padding: 12, background: res ? (res.ok ? (res.avisos?.length ? "#92400e" : "#14532d") : "#7f1d1d") : "#111", color: "#fff", display: "flex", gap: 12, alignItems: "center" }}>
      {!res ? <span style={{ opacity: .8 }}>Aponte para o QR do crachá.</span> : res.ok ? <>
        {P?.foto_url ? <img src={P.foto_url} alt="" style={{ width: 64, height: 80, objectFit: "cover", borderRadius: 8 }} /> : <div style={{ width: 64, height: 80, borderRadius: 8, background: "#ffffff22", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26 }}>👤</div>}
        <div><div style={{ fontSize: 18, fontWeight: 800 }}>{res.ja ? "Já marcado · " : "✔ "}{P?.nome}</div><div style={{ fontSize: 14 }}>{[P?.onibus, P?.poltrona && `poltrona ${P.poltrona}`].filter(Boolean).join(" · ")}</div>
          {res.avisos?.map((a) => <div key={a} style={{ fontSize: 13, marginTop: 2 }}>⚠ {a}</div>)}</div></> : <div style={{ fontSize: 15, fontWeight: 700 }}>✖ {res.erro}</div>}
    </div>
  </div>;
}
