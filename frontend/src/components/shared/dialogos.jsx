// components/shared/dialogos.jsx — etapa Q22: 💬 avisos e confirmações no modal escuro do app (fim do alert/confirm do navegador)
//
// Uso em qualquer arquivo (tela, serviço, utilitário):
//   import { avisar, confirmar } from "../shared/dialogos";
//   avisar("Salvo!");                                   // não trava a tela; fecha no OK / Esc / clique fora
//   if (!(await confirmar("Excluir esta OS?"))) return; // true só no botão de confirmar
//   confirmar("Desativar?", { titulo: "Equipamento", confirmarTexto: "Desativar", perigo: true })
// O <Dialogos /> fica montado uma vez só (main.jsx) e serve o app, o portal do fornecedor, o Console e as telas públicas.
import { useEffect, useState } from "react";

let fila = [];
let ouvinte = null;
let seq = 0;
const avisarOuvinte = () => ouvinte && ouvinte([...fila]);

function abrir(d) {
  return new Promise((resolve) => {
    fila.push({ ...d, id: ++seq, resolve });
    if (ouvinte) avisarOuvinte();
    else { // sem o <Dialogos /> montado (não deveria acontecer): cai no do navegador para não perder a mensagem
      const it = fila.pop();
      if (d.tipo === "confirmar") resolve(window.confirm(d.texto)); else { window.alert(d.texto); resolve(true); } // eslint-disable-line no-alert
      void it;
    }
  });
}

const textoDe = (msg) => (msg instanceof Error ? msg.message : msg == null ? "" : typeof msg === "string" ? msg : String(msg));

export function avisar(msg, opcoes = {}) {
  const texto = textoDe(msg);
  const erro = opcoes.tipo === "erro" || /^\s*(❌|⚠|erro\b)/i.test(texto);
  return abrir({ tipo: "aviso", texto, titulo: opcoes.titulo || null, erro });
}

export function confirmar(msg, opcoes = {}) {
  return abrir({ tipo: "confirmar", texto: textoDe(msg), titulo: opcoes.titulo || null, confirmarTexto: opcoes.confirmarTexto || "Confirmar",
    cancelarTexto: opcoes.cancelarTexto || "Cancelar", perigo: opcoes.perigo ?? /excluir|remover|cancelar|desativar|apagar|quarentena/i.test(textoDe(msg)) });
}

const C = { fundo: "#0f172a", borda: "#334155", texto: "#e2e8f0", sub: "#94a3b8", azul: "#3b82f6", vermelho: "#ef4444" };

export default function Dialogos() {
  const [lista, setLista] = useState([]);
  useEffect(() => { ouvinte = setLista; setLista([...fila]); return () => { if (ouvinte === setLista) ouvinte = null; }; }, []);
  const d = lista[0];
  const fechar = (valor) => {
    if (!d) return;
    fila = fila.filter((x) => x.id !== d.id); avisarOuvinte();
    d.resolve(d.tipo === "confirmar" ? valor : true);
  };
  useEffect(() => {
    if (!d) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); fechar(false); }
      else if (e.key === "Enter") { e.preventDefault(); fechar(true); }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [d?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return null;
  const confirma = d.tipo === "confirmar";
  const cor = confirma ? (d.perigo ? C.vermelho : C.azul) : d.erro ? C.vermelho : C.azul;
  return (
    <div onClick={() => fechar(false)} role="presentation"
      style={{ position: "fixed", inset: 0, background: "#000000a0", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10000, padding: 16 }}>
      <div role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}
        style={{ background: C.fundo, border: `1px solid ${C.borda}`, borderTop: `3px solid ${cor}`, borderRadius: 10, width: 440, maxWidth: "100%", padding: "18px 20px", boxShadow: "0 20px 50px #00000080" }}>
        {d.titulo && <div style={{ fontSize: 15, fontWeight: 700, color: C.texto, marginBottom: 8 }}>{d.titulo}</div>}
        <div style={{ fontSize: 14, color: C.texto, lineHeight: 1.5, whiteSpace: "pre-wrap", overflowWrap: "anywhere", maxHeight: "60vh", overflowY: "auto" }}>{d.texto}</div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16, flexWrap: "wrap" }}>
          {confirma && <button type="button" onClick={() => fechar(false)}
            style={{ background: "transparent", color: C.sub, border: `1px solid ${C.borda}`, borderRadius: 6, padding: "8px 16px", fontSize: 13, cursor: "pointer" }}>{d.cancelarTexto}</button>}
          <button type="button" autoFocus onClick={() => fechar(true)}
            style={{ background: cor, color: "#fff", border: "none", borderRadius: 6, padding: "8px 18px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>{confirma ? d.confirmarTexto : "OK"}</button>
        </div>
        {lista.length > 1 && <div style={{ fontSize: 11, color: C.sub, marginTop: 8, textAlign: "right" }}>+{lista.length - 1} mensagem(ns)</div>}
      </div>
    </div>
  );
}
