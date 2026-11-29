// components/turismo/LerCnhPassageiro.jsx — etapa T2.1: 🪪 ler a CNH do passageiro (módulo adicional "Leitura de documentos")
//   PDF da CNH digital ou foto da CNH física → nome, CPF (no campo RG/CPF), nascimento e a foto do rosto para o crachá.
//   Nada é gravado aqui: o formulário recebe os campos e a foto (_foto, dataURL); a equipe confere e salva.
//   Foto: ✂ ajustar o recorte, 📷 trocar por outra (de preferência uma foto de crachá) ou ✕ tirar.
//   Sem o módulo: botão com cadeado que leva ao ⭐ Meu plano.
import { useRef, useState } from "react";
import apiService from "../../services/apiService";
import { cnhParaImagem, recortarFoto } from "../../utils/lerCnh";
import { moduloAtivo, irParaMeuPlano } from "../../utils/modulosSessao";
import AjustarFoto from "../pessoas/AjustarFoto";

const fmtCpf = (c) => { const d = String(c || "").replace(/\D/g, ""); return d.length === 11 ? `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}` : c || ""; };

export default function LerCnhPassageiro({ C, s, p, set }) {
  const inp = useRef(null); const inpFoto = useRef(null);
  const [lendo, setLendo] = useState(false); const [aviso, setAviso] = useState(null); const [ajustar, setAjustar] = useState(null); const [origem, setOrigem] = useState(null);
  const liberado = moduloAtivo("leitura_documentos");
  const foto = p._foto || (p._foto_remover ? null : p._foto_url) || null;

  const ler = async (file) => {
    if (!file) return; setAviso(null); setLendo(true);
    try {
      const img = await cnhParaImagem(file);
      const r = await apiService.post("/turismo/ler-cnh", { base64: img.base64, mime: img.mime });
      const c = r.cnh;
      if (!c?.eh_cnh) { setAviso({ erro: true, t: c?.aviso || "Não parece ser uma CNH." }); return; }
      const ft = c.foto ? await recortarFoto(img.dataUrl, c.foto).catch(() => null) : null;
      const novo = { ...p }; const lidos = [];
      if (c.nome) { novo.nome = c.nome; lidos.push("nome"); }
      if (c.cpf) { novo.documento = fmtCpf(c.cpf); lidos.push("CPF"); }
      if (c.data_nascimento) { novo.nascimento = c.data_nascimento; lidos.push("nascimento"); }
      if (ft) { novo._foto = ft.dataUrl; delete novo._foto_remover; lidos.push("foto"); }
      set(novo); setOrigem(c.foto ? { src: img.dataUrl, box: c.foto } : null);
      const alertas = c.avisos || [];
      setAviso({ erro: false, t: `✔ Preenchido: ${lidos.join(", ") || "nada legível"}. Confira antes de salvar.${alertas.length ? ` ⚠ ${alertas.join(" · ")}` : ""}` });
    } catch (e) { setAviso({ erro: true, t: e?.response?.data?.erro || e.message || "Não consegui ler a CNH." }); }
    finally { setLendo(false); if (inp.current) inp.current.value = ""; }
  };
  const outraFoto = async (file) => { if (!file) return; try { const img = await cnhParaImagem(file); setAjustar({ src: img.dataUrl, inicial: null }); } catch (e) { setAviso({ erro: true, t: e.message }); } finally { if (inpFoto.current) inpFoto.current.value = ""; } };
  const tirar = () => { const { _foto, ...resto } = p; set({ ...resto, ...(p._foto_url ? { _foto_remover: true } : {}) }); };

  const lnk = { background: "none", border: "none", color: C.accent, cursor: "pointer", padding: 0, fontSize: 12 };
  return <div style={{ flex: "1 1 100%", display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", border: `1px dashed ${C.border}`, borderRadius: 8, padding: "6px 8px" }}>
    <input ref={inp} type="file" accept="application/pdf,image/*" style={{ display: "none" }} onChange={(e) => ler(e.target.files?.[0])} />
    <input ref={inpFoto} type="file" accept="image/*" capture="user" style={{ display: "none" }} onChange={(e) => outraFoto(e.target.files?.[0])} />
    {foto ? <img src={foto} alt="Foto do crachá" style={{ width: 46, height: 58, objectFit: "cover", borderRadius: 6, border: `1px solid ${C.border}`, background: "#fff" }} />
      : <div style={{ width: 46, height: 58, borderRadius: 6, border: `1px dashed ${C.border}`, fontSize: 10, color: C.muted, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" }}>sem foto</div>}
    <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
      {origem && foto && p._foto && <button type="button" onClick={() => setAjustar({ src: origem.src, inicial: origem.box })} style={lnk}>✂ Ajustar recorte</button>}
      <button type="button" onClick={() => inpFoto.current?.click()} style={lnk}>📷 {foto ? "Trocar foto" : "Enviar foto"}</button>
      {foto && <button type="button" onClick={tirar} style={{ ...lnk, color: C.danger || "#ef4444" }}>✕ Tirar foto</button>}
    </div>
    <div style={{ flex: "1 1 200px", fontSize: 12, color: aviso ? (aviso.erro ? C.warn : C.ok || "#4caf50") : C.textSub }}>
      {aviso ? aviso.t : liberado ? "🪪 Tem CNH? Anexe o PDF ou a foto e o sistema preenche nome, CPF, nascimento e a foto." : "🪪 Preencher pela CNH — disponível no plano premium (Leitura de documentos)."}
      {p._foto_remover && <div style={{ color: C.warn }}>A foto será retirada ao salvar.</div>}</div>
    {liberado ? <button type="button" disabled={lendo} onClick={() => inp.current?.click()} style={{ ...s.btn(true), cursor: "pointer", padding: "6px 12px", fontSize: 12.5 }}>{lendo ? "Lendo a CNH…" : "📎 Ler CNH"}</button>
      : <button type="button" onClick={irParaMeuPlano} style={{ ...s.btn(false), cursor: "pointer", padding: "6px 12px", fontSize: 12.5 }}>🔒 Ver plano</button>}
    {ajustar && <AjustarFoto C={C} s={s} src={ajustar.src} inicial={ajustar.inicial} onPronto={(r) => { const { _foto_remover, ...resto } = p; set({ ...resto, _foto: r.dataUrl }); setAjustar(null); }} onCancelar={() => setAjustar(null)} />}
  </div>;
}
