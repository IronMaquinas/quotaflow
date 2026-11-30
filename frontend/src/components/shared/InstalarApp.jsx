// components/shared/InstalarApp.jsx — etapa M4: 📲 instalar o QuotaFlow como app (PWA), sem loja
//   Android/Chrome: o navegador oferece a instalação (beforeinstallprompt) → botão "Instalar".
//   iPhone/iPad (Safari): não tem botão — mostramos o passo a passo (Compartilhar ⬆ → Adicionar à Tela de Início).
//   Já instalado (abre em tela cheia) → não aparece. "Agora não" some por 14 dias (só neste aparelho).
//   registrarApp(): registra o service worker (só no site publicado) e guarda o convite de instalação do navegador.
import { useEffect, useState } from "react";
import { ALTURA_BARRA } from "./BarraCelular";

const CHAVE = "qf_instalar_dispensado";
let convite = null;
const ouvintes = new Set();
export function registrarApp() {
  if (typeof window === "undefined") return;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); convite = e; ouvintes.forEach((f) => f()); });
  window.addEventListener("appinstalled", () => { convite = null; ouvintes.forEach((f) => f()); });
  if (import.meta.env.PROD && "serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
export const instalado = () => typeof window !== "undefined" && (window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true);
export const ehIOS = () => typeof navigator !== "undefined" && (/iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
const dispensadoRecente = () => { try { const t = Number(localStorage.getItem(CHAVE) || 0); return Date.now() - t < 14 * 864e5; } catch { return false; } };

/** passo a passo (iPhone) ou chamada do navegador (Android); devolve true se instalou */
export async function pedirInstalacao() {
  if (convite) { convite.prompt(); const r = await convite.userChoice.catch(() => null); convite = null; ouvintes.forEach((f) => f()); return r?.outcome === "accepted"; }
  return false;
}

export default function InstalarApp({ C, forcar = false, onFechar }) {
  const [, setTick] = useState(0); const [visivel, setVisivel] = useState(() => forcar || !dispensadoRecente());
  useEffect(() => { const f = () => setTick((x) => x + 1); ouvintes.add(f); return () => ouvintes.delete(f); }, []);
  if (instalado() || !visivel) return null;
  const ios = ehIOS(); if (!ios && !convite && !forcar) return null;
  const fechar = () => { if (!forcar) { try { localStorage.setItem(CHAVE, String(Date.now())); } catch { /* ok */ } } setVisivel(false); onFechar?.(); };
  return <div role="dialog" aria-label="Instalar o app" style={{ position: "fixed", left: 8, right: 8, bottom: `calc(${ALTURA_BARRA + 8}px + env(safe-area-inset-bottom))`, zIndex: forcar ? 1100 : 140, background: C.surface, border: `1px solid ${C.accent}`, borderRadius: 12, padding: "12px 14px", boxShadow: "0 10px 30px #000a", color: C.text, display: "grid", gap: 8 }}>
    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
      <img src="/icones/icone-192.png" alt="" style={{ width: 40, height: 40, borderRadius: 9 }} />
      <div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 14.5 }}>📲 Instale o QuotaFlow no celular</b>
        <div style={{ fontSize: 12.5, color: C.textSub }}>Abre em tela cheia, com ícone na tela inicial — como um app.</div></div>
      <button type="button" onClick={fechar} aria-label="Fechar" style={{ background: "none", border: "none", color: C.muted, fontSize: 20, cursor: "pointer", alignSelf: "flex-start" }}>✕</button>
    </div>
    {ios ? <div style={{ fontSize: 13, lineHeight: 1.5 }}>No Safari, toque em <b>Compartilhar</b> <span style={{ display: "inline-block", border: `1px solid ${C.border}`, borderRadius: 5, padding: "0 5px" }}>⬆</span> e depois em <b>“Adicionar à Tela de Início”</b> ➕.</div>
      : convite ? <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <button type="button" onClick={fechar} style={{ background: "transparent", border: `1px solid ${C.border}`, borderRadius: 8, color: C.muted, padding: "8px 14px", fontFamily: "inherit", cursor: "pointer" }}>Agora não</button>
        <button type="button" onClick={async () => { if (await pedirInstalacao()) setVisivel(false); }} style={{ background: C.accent, border: "none", borderRadius: 8, color: "#fff", padding: "8px 16px", fontWeight: 700, fontFamily: "inherit", cursor: "pointer" }}>Instalar</button></div>
      : <div style={{ fontSize: 13, lineHeight: 1.5 }}>No Chrome, toque no menu <b>⋮</b> e depois em <b>“Instalar app”</b> (ou “Adicionar à tela inicial”).</div>}
  </div>;
}
