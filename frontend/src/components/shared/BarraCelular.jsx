// components/shared/BarraCelular.jsx — etapa M1: 📱 navegação no CELULAR
//   • sem a barra lateral: barra inferior com até 4 telas favoritas + ☰ Menu (o menu completo abre por cima, em seções)
//   • favoritos do usuário (usuarios.barra_mobile, vale em qualquer celular); sem escolha → sugestão pelo perfil
//   • ⭐ no menu ☰ fixa/tira a tela da barra — só com o toggle "Editar" ligado (evita toque acidental); "📱 Personalizar barra de menu inferior" ordena e volta à sugestão
//   • só telas que o perfil e os módulos liberam (vem pronto em navItems); módulo desligado → o favorito some sozinho
import { Fragment, useEffect, useState } from "react";
import { Toggle } from "../../plataforma/ModulosPlataforma";

export const LIMITE = 4;
// sugestão por perfil (a primeira que couber nas telas liberadas); multi-perfil soma na ordem do perfil principal
const SUGESTAO = {
  operacao: ["home", "programacao", "ordem_servico", "inspecoes", "foto_cartao", "equipamentos"],
  comprador: ["home", "compradora", "tecnico", "estoque", "recebimento"],
  qualidade: ["home", "nao_conformidades", "inspecoes", "auditorias", "documentos"],
  financeiro: ["home", "financeiro", "valor_gerado", "meus_treinamentos"],
  comercial: ["home", "comercial", "turismo", "nps"],
  fiscal: ["home", "plano", "minhas_viagens"],
  gestor: ["home", "aprovacoes", "plano", "metas", "programacao"],
  admin: ["home", "aprovacoes", "plano", "usuarios", "configuracoes"],
};
// nomes curtos para caber embaixo do ícone
const CURTO = { home: "Início", aprovacoes: "Aprovações", plano: "Tarefas", calendario: "Calendário", programacao: "Programação", ordem_servico: "OS", equipamentos: "Frota",
  inspecoes: "Inspeções", foto_cartao: "Campo", turismo: "Viagens", contratos: "Contratos", patio: "Pátio", tecnico: "Requisição", compradora: "Compras", spot: "Spot",
  recebimento: "Receber", retirada: "Retirada", estoque: "Estoque", historico_estoque: "Movim.", ordensvenda: "OV", catalogo: "Catálogo", fornecedores: "Fornec.",
  monitor_cnpj: "CNPJs", nao_conformidades: "NCs", auditorias: "Auditorias", analise_critica: "Análise", documentos: "Docs", pessoas: "Pessoas", comercial: "Comercial",
  financeiro: "Financeiro", metas: "Metas", valor_gerado: "Valor", nps: "NPS", suprimentos: "Suprim.", benchmark: "Bench.", minhas_viagens: "Minhas viag.",
  meus_treinamentos: "Treinos", portalfornecedor: "Portal", usuarios: "Usuários", configuracoes: "Config.", meu_plano: "Plano" };
const icone = (n) => String(n?.l || "").split(" ")[0];
const nome = (n) => String(n?.l || "").split(" ").slice(1).join(" ");

/** telas da barra: escolha do usuário (filtrada pelo que ele pode abrir) ou a sugestão do perfil */
export function barraDe(usuario, navItems) {
  const pode = new Set(navItems.map((n) => n.id));
  const minha = Array.isArray(usuario?.barra_mobile) ? usuario.barra_mobile.filter((t) => pode.has(t)) : null;
  if (minha && minha.length) return minha.slice(0, LIMITE);
  const perfis = [usuario?.perfil, ...(Array.isArray(usuario?.perfis) ? usuario.perfis : [])].filter(Boolean);
  const out = [];
  for (const p of perfis) for (const t of SUGESTAO[p] || []) if (pode.has(t) && !out.includes(t)) out.push(t);
  for (const n of navItems) if (out.length < LIMITE && !out.includes(n.id)) out.push(n.id);
  return out.slice(0, LIMITE);
}
export const temEscolha = (usuario) => Array.isArray(usuario?.barra_mobile) && usuario.barra_mobile.length > 0;

/** hook: true em tela estreita (celular / janela pequena) */
export function useCelular(max = 760) {
  const q = `(max-width: ${max}px)`;
  const [sim, setSim] = useState(() => typeof window !== "undefined" && window.matchMedia?.(q).matches);
  useEffect(() => { const m = window.matchMedia?.(q); if (!m) return undefined; const f = () => setSim(m.matches); f(); m.addEventListener?.("change", f); return () => m.removeEventListener?.("change", f); }, [q]);
  return !!sim;
}
export const ALTURA_BARRA = 60;

export default function BarraCelular({ C, navItems, tela, navegar, usuario, perfil, onSalvar, onPerfil, onSair, onPersonalizar, onInstalar }) {
  const [menu, setMenu] = useState(false); const [aviso, setAviso] = useState(""); const [editar, setEditar] = useState(false);
  const barra = barraDe(usuario, navItems);
  const itens = barra.map((id) => navItems.find((n) => n.id === id)).filter(Boolean);
  useEffect(() => { if (!menu) return undefined; const f = (e) => { if (e.key === "Escape") setMenu(false); }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [menu]);
  const ir = (id) => { setMenu(false); setEditar(false); navegar(id); };
  const estrela = async (id) => {
    const atual = barraDe(usuario, navItems);
    const novo = atual.includes(id) ? atual.filter((x) => x !== id) : atual.length >= LIMITE ? null : [...atual, id];
    if (!novo) { setAviso(`A barra já tem ${LIMITE} telas — tire uma (⭐) para fixar esta.`); setTimeout(() => setAviso(""), 3500); return; }
    if (!novo.length) { setAviso("Deixe ao menos 1 tela na barra."); setTimeout(() => setAviso(""), 3500); return; }
    await onSalvar(novo);
  };
  const btn = (ativo) => ({ flex: 1, minWidth: 0, background: "none", border: "none", color: ativo ? C.accent : C.muted, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, cursor: "pointer", fontFamily: "inherit", padding: "6px 2px", position: "relative" });
  const rot = { fontSize: 10.5, lineHeight: 1.1, maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };
  return <>
    <nav aria-label="Atalhos" style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 120, height: ALTURA_BARRA, paddingBottom: "env(safe-area-inset-bottom)", background: C.surface, borderTop: `1px solid ${C.border}`, display: "flex", boxShadow: "0 -4px 16px #0006" }}>
      {itens.map((n) => <button key={n.id} type="button" onClick={() => ir(n.id)} style={btn(tela === n.id)} aria-current={tela === n.id ? "page" : undefined}>
        <span style={{ fontSize: 20, lineHeight: 1 }}>{icone(n)}</span><span style={rot}>{CURTO[n.id] || nome(n)}</span>
        {n.badge ? <span style={{ position: "absolute", top: 3, right: "calc(50% - 22px)", background: "#4CAF50", color: "#fff", fontSize: 10, fontWeight: 700, borderRadius: 9, padding: "0 5px", minWidth: 16, textAlign: "center" }}>{n.badge}</span> : null}
      </button>)}
      <button type="button" onClick={() => setMenu(true)} style={btn(menu || !barra.includes(tela))}><span style={{ fontSize: 20, lineHeight: 1 }}>☰</span><span style={rot}>Menu</span></button>
    </nav>
    {menu && <div onClick={() => { setMenu(false); setEditar(false); }} style={{ position: "fixed", inset: 0, zIndex: 950, background: "#000a" }}>
      <div onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Menu" style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "min(86vw, 340px)", background: C.surface, borderRight: `1px solid ${C.border}`, display: "flex", flexDirection: "column", boxShadow: "8px 0 30px #0008" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "14px 14px 12px", borderBottom: `1px solid ${C.border}` }}>
          <div style={{ width: 4, height: 22, background: "#f87171", borderRadius: 2 }} /><span style={{ fontSize: 16, fontWeight: 700, flex: 1 }}>QuotaFlow</span>
          <button type="button" onClick={() => setMenu(false)} aria-label="Fechar" style={{ background: "none", border: "none", color: C.muted, fontSize: 22, cursor: "pointer", padding: "0 4px" }}>✕</button>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 14px 0" }}>
          <div style={{ flex: 1, fontSize: 11.5, color: C.muted }}>⭐ = está na barra de menu inferior (até {LIMITE}).{editar ? " Toque na estrela para fixar ou remover." : " Ligue para editar."}</div>
          <Toggle C={C} ligado={editar} onChange={setEditar} rotulo="Editar" />
        </div>
        {aviso && <div style={{ fontSize: 12, color: C.warn || "#f59e0b", padding: "6px 14px 0" }}>{aviso}</div>}
        <div style={{ flex: 1, overflowY: "auto", padding: "4px 8px 8px" }}>
          {navItems.map((n, i) => <Fragment key={n.id}>
            {(i === 0 || navItems[i - 1].sec !== n.sec) && <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.09em", color: C.muted, opacity: 0.8, padding: "12px 8px 4px" }}>{n.sec}</div>}
            <div style={{ display: "flex", alignItems: "center", borderRadius: 8, background: tela === n.id ? "#1e2a3f" : "transparent" }}>
              <button type="button" onClick={() => ir(n.id)} style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 10, background: "none", border: "none", color: tela === n.id ? C.accent : C.text, fontSize: 14.5, padding: "11px 8px", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
                <span style={{ width: 24, textAlign: "center" }}>{icone(n)}</span><span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{nome(n)}</span>
                {n.badge ? <span style={{ background: "#4CAF50", color: "#fff", fontSize: 11, fontWeight: 700, borderRadius: 10, padding: "1px 7px" }}>{n.badge}</span> : null}
              </button>
              {editar ? <button type="button" onClick={() => estrela(n.id)} aria-label={barra.includes(n.id) ? "Remover da barra" : "Fixar na barra"} style={{ background: "none", border: "none", fontSize: 20, padding: "8px 12px", cursor: "pointer", color: barra.includes(n.id) ? "#fbbf24" : C.muted, opacity: barra.includes(n.id) ? 1 : 0.7 }}>{barra.includes(n.id) ? "★" : "☆"}</button>
                : barra.includes(n.id) ? <span aria-label="Na barra de menu inferior" style={{ fontSize: 15, padding: "8px 12px", color: "#fbbf24", opacity: 0.8 }}>★</span> : null}
            </div>
          </Fragment>)}
        </div>
        <div style={{ borderTop: `1px solid ${C.border}`, padding: "10px 14px calc(10px + env(safe-area-inset-bottom))", display: "grid", gap: 8 }}>
          <button type="button" onClick={() => { setMenu(false); setEditar(false); onPersonalizar(); }} style={{ background: "none", border: `1px solid ${C.border}`, borderRadius: 8, color: C.text, padding: "9px 10px", fontSize: 13.5, cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>📱 Personalizar barra de menu inferior</button>
          {onInstalar && !(window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone) && <button type="button" onClick={() => { setMenu(false); setEditar(false); onInstalar(); }} style={{ background: "none", border: `1px solid ${C.border}`, borderRadius: 8, color: C.text, padding: "9px 10px", fontSize: 13.5, cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>📲 Instalar o app no celular</button>}
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button type="button" onClick={() => { setMenu(false); onPerfil(); }} style={{ flex: 1, minWidth: 0, background: "none", border: "none", padding: 0, textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>
              <div style={{ fontSize: 13, color: C.text, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{usuario?.nome}</div>
              <div style={{ fontSize: 11, color: perfil?.c || C.muted }}>{perfil?.icon} {perfil?.l} · meu perfil</div>
            </button>
            <button type="button" onClick={onSair} style={{ background: "transparent", border: `1px solid ${C.border}`, borderRadius: 6, padding: "7px 14px", color: C.muted, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit" }}>Sair</button>
          </div>
        </div>
      </div>
    </div>}
  </>;
}

/** 📱 editor da barra: escolher até 4 telas e a ordem (↑ ↓); "voltar à sugestão" grava null */
export function EditorBarra({ C, s, navItems, usuario, onSalvar, onFechar }) {
  const [sel, setSel] = useState(() => barraDe(usuario, navItems)); const [env, setEnv] = useState(false); const [erro, setErro] = useState("");
  const alterna = (id) => setSel((x) => (x.includes(id) ? x.filter((y) => y !== id) : x.length >= LIMITE ? x : [...x, id]));
  const mover = (i, d) => setSel((x) => { const y = [...x]; const j = i + d; if (j < 0 || j >= y.length) return x; [y[i], y[j]] = [y[j], y[i]]; return y; });
  const salvar = async (v) => { setEnv(true); setErro(""); try { await onSalvar(v); onFechar(); } catch (e) { setErro(e?.response?.data?.erro || e.message); } finally { setEnv(false); } };
  const porId = (id) => navItems.find((n) => n.id === id);
  return <div onClick={onFechar} style={{ position: "fixed", inset: 0, zIndex: 1000, background: "#000a", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
    <div onClick={(e) => e.stopPropagation()} style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, width: "min(460px, 100%)", maxHeight: "92vh", display: "flex", flexDirection: "column", color: C.text }}>
      <div style={{ padding: "14px 16px 8px" }}><b style={{ fontSize: 15.5 }}>📱 Barra de menu inferior</b>
        <div style={{ fontSize: 12.5, color: C.muted, marginTop: 4 }}>Escolha até {LIMITE} telas para a barra de menu inferior. O ☰ Menu fica sempre na última posição. Vale em qualquer celular em que você entrar.</div></div>
      <div style={{ display: "flex", gap: 6, padding: "6px 16px 10px", borderBottom: `1px solid ${C.border}` }}>
        {Array.from({ length: LIMITE }, (_, i) => { const n = porId(sel[i]); return <div key={i} style={{ flex: 1, minWidth: 0, border: `1px dashed ${n ? C.accent : C.border}`, borderRadius: 8, padding: "6px 2px", textAlign: "center", fontSize: 10.5, color: n ? C.text : C.muted }}>
          <div style={{ fontSize: 18 }}>{n ? icone(n) : "·"}</div><div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{n ? CURTO[n.id] || nome(n) : "vazio"}</div>
          {n && <div style={{ display: "flex", justifyContent: "center", gap: 2, marginTop: 2 }}><button type="button" onClick={() => mover(i, -1)} disabled={i === 0} style={{ background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: 13 }}>◀</button><button type="button" onClick={() => mover(i, 1)} disabled={i === sel.length - 1} style={{ background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: 13 }}>▶</button></div>}
        </div>; })}
        <div style={{ flex: 1, minWidth: 0, border: `1px solid ${C.border}`, borderRadius: 8, padding: "6px 2px", textAlign: "center", fontSize: 10.5, color: C.muted }}><div style={{ fontSize: 18 }}>☰</div>Menu</div>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: "4px 10px" }}>
        {navItems.map((n, i) => { const on = sel.includes(n.id); const cheio = !on && sel.length >= LIMITE;
          return <Fragment key={n.id}>{(i === 0 || navItems[i - 1].sec !== n.sec) && <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.09em", color: C.muted, padding: "10px 6px 3px" }}>{n.sec}</div>}
            <label style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 6px", fontSize: 14, cursor: cheio ? "not-allowed" : "pointer", opacity: cheio ? 0.45 : 1 }}>
              <input type="checkbox" checked={on} disabled={cheio} onChange={() => alterna(n.id)} style={{ width: 18, height: 18 }} /><span style={{ width: 22, textAlign: "center" }}>{icone(n)}</span>{nome(n)}</label></Fragment>; })}
      </div>
      {erro && <div style={{ color: C.warn || "#f59e0b", fontSize: 12.5, padding: "6px 16px 0" }}>⚠ {erro}</div>}
      <div style={{ display: "flex", gap: 8, padding: "10px 16px 14px", borderTop: `1px solid ${C.border}`, flexWrap: "wrap" }}>
        <button type="button" disabled={env} onClick={() => salvar(null)} style={{ ...s.btn(false), cursor: "pointer", padding: "9px 12px" }}>↺ Sugestão do perfil</button>
        <div style={{ display: "flex", gap: 8, marginLeft: "auto" }}>
          <button type="button" onClick={onFechar} style={{ ...s.btn(false), cursor: "pointer", padding: "9px 12px" }}>Cancelar</button>
          <button type="button" disabled={env || !sel.length} onClick={() => salvar(sel)} style={{ ...s.btn(true), cursor: "pointer" }}>{env ? "Salvando…" : "Salvar"}</button>
        </div>
      </div>
    </div>
  </div>;
}
