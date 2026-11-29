// utils/crachasTurismo.js — etapa T2: 🪪 CRACHÁS dos passageiros em A4 com QR (o Modo Embarque da T3 lê o QR)
//   tamanhos por folha: 2 (grande, pendurar) · 4 (evento) · 8 (porta-crachá) · 10 (cartão de visita) — linha de corte tracejada
//   agrupar: ônibus · ponto de embarque · reserva (família junta) — cada grupo começa numa folha nova
import qrcode from "qrcode-generator";
import { logoHtml } from "./logoEmpresa";

export const TAMANHOS = [
  { n: 2, rotulo: "2 por folha — grande (14,8 × 10,5 cm)", cols: 1, linhas: 2, w: 190, h: 136 },
  { n: 4, rotulo: "4 por folha — evento (10,5 × 14,8 cm)", cols: 2, linhas: 2, w: 97, h: 136 },
  { n: 8, rotulo: "8 por folha — porta-crachá (10,5 × 7,4 cm)", cols: 2, linhas: 4, w: 97, h: 68 },
  { n: 10, rotulo: "10 por folha — cartão (9 × 5,5 cm)", cols: 2, linhas: 5, w: 90, h: 54 },
];
export const AGRUPAR = [{ id: "onibus", rotulo: "Por ônibus" }, { id: "embarque", rotulo: "Por ponto de embarque" }, { id: "reserva", rotulo: "Por reserva (família junta)" }];

const esc = (v) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const data = (v) => (v ? new Date(v).toLocaleDateString("pt-BR") : "");
const iniciais = (n) => String(n || "?").trim().split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join("");
function svgQR(texto) { const q = qrcode(0, "M"); q.addData(String(texto)); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }

function grupos(lista, por) {
  const chave = (c) => (por === "embarque" ? c.embarque || "Saída" : por === "reserva" ? `${c.reserva || "—"} · ${c.responsavel || ""}` : c.onibus || "Sem ônibus definido");
  const ordem = (c) => (por === "onibus" ? `${String(c.onibus_ordem ?? 99).padStart(3, "0")}|${String(c.poltrona || "").padStart(4, "0")}|${c.nome}` : `${chave(c)}|${c.nome}`);
  const m = new Map();
  for (const c of [...lista].sort((a, b) => ordem(a).localeCompare(ordem(b), "pt-BR", { numeric: true }))) { const k = chave(c); if (!m.has(k)) m.set(k, []); m.get(k).push(c); }
  return [...m.entries()];
}

/** abre a janela de impressão; devolve false se o navegador bloqueou o pop-up */
export function imprimirCrachas(dados, { tamanho = 8, agrupar = "onibus", ids = null } = {}) {
  const T = TAMANHOS.find((t) => t.n === Number(tamanho)) || TAMANHOS[2];
  const lista = (dados.crachas || []).filter((c) => !ids || ids.includes(c.id));
  if (!lista.length) return true;
  const w = window.open("", "_blank"); if (!w) return false;
  const v = dados.viagem || {}; const grande = T.n <= 4; const mini = T.n === 10;
  const fotoPx = mini ? 15 : grande ? 34 : 20; const qrMm = mini ? 17 : grande ? 32 : 22;
  const card = (c) => `<div class="cr"><div class="top">${logoHtml ? logoHtml({ altura: mini ? 14 : 22 }) || "" : ""}<div class="emp">${esc(dados.empresa)}</div><div class="via">${esc(v.nome)}${v.saida_em ? ` · ${data(v.saida_em)}` : ""}</div></div>
    <div class="mid">${c.foto_url ? `<img class="ft" src="${esc(c.foto_url)}">` : `<div class="ft ini">${esc(iniciais(c.nome))}</div>`}
      <div class="info"><div class="nm">${esc(c.nome)}</div>
        <div class="ln">${c.onibus ? `🚌 ${esc(c.onibus)}` : ""}${c.poltrona ? ` · <b>Poltrona ${esc(c.poltrona)}</b>` : ""}</div>
        ${mini ? "" : `<div class="ln">📍 Embarque: ${esc(c.embarque || "Saída")}</div>`}
        ${!mini && (c.tipo_sanguineo || c.emergencia_telefone) ? `<div class="ln sm">${c.tipo_sanguineo ? `🩸 ${esc(c.tipo_sanguineo)}` : ""}${c.emergencia_telefone ? ` · Emergência ${esc(c.emergencia_telefone)}` : ""}</div>` : ""}
        ${c.assistencia ? '<div class="tag">precisa de assistência</div>' : ""}</div>
      <div class="qr">${svgQR(`QF:${c.qr}`)}</div></div></div>`;
  const porFolha = T.n;
  const folhas = [];
  for (const [nome, cs] of grupos(lista, agrupar)) for (let i = 0; i < cs.length; i += porFolha) folhas.push({ nome, cs: cs.slice(i, i + porFolha) });
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Crachás — ${esc(v.nome)}</title><style>
    @page{size:A4;margin:8mm} *{box-sizing:border-box} body{margin:0;font:11px Arial,sans-serif;color:#111}
    @media screen{body{background:#888}.fl{background:#fff;margin:12px auto;box-shadow:0 2px 10px #0005}}
    .fl{width:194mm;height:281mm;page-break-after:always;display:flex;flex-direction:column}
    .gr{font-size:9px;color:#666;padding:0 0 2mm}
    .grade{display:grid;grid-template-columns:repeat(${T.cols},${T.w}mm);grid-auto-rows:${T.h}mm;justify-content:center;gap:0}
    .cr{border:1px dashed #999;padding:${mini ? 2.5 : 4}mm;display:flex;flex-direction:column;overflow:hidden}
    .top{text-align:center;border-bottom:1px solid #ddd;padding-bottom:${mini ? 1 : 2}mm;margin-bottom:${mini ? 1.5 : 3}mm} .top img{max-height:${mini ? 5 : 9}mm}
    .emp{font-weight:bold;font-size:${mini ? 8 : grande ? 14 : 10}px} .via{color:#444;font-size:${mini ? 7.5 : grande ? 12 : 9}px}
    .mid{flex:1;display:flex;gap:${mini ? 2 : 3}mm;align-items:${grande ? "flex-start" : "center"};${grande ? "flex-direction:column;align-items:center;text-align:center" : ""}}
    .ft{width:${fotoPx}mm;height:${Math.round(fotoPx * 1.25)}mm;object-fit:cover;border-radius:2mm;border:1px solid #ccc;flex:none}
    .ini{display:flex;align-items:center;justify-content:center;background:#e2e8f0;color:#475569;font-size:${mini ? 14 : 22}px;font-weight:bold}
    .info{flex:1;min-width:0} .nm{font-weight:bold;font-size:${mini ? 10 : grande ? 20 : 13}px;line-height:1.15;margin-bottom:1mm;overflow-wrap:anywhere}
    .ln{font-size:${mini ? 8 : grande ? 13 : 9.5}px;margin-top:.6mm} .sm{color:#444;font-size:${mini ? 7 : grande ? 11 : 8.5}px}
    .tag{display:inline-block;margin-top:1mm;border:1px solid #b45309;color:#b45309;border-radius:2mm;padding:0 1.5mm;font-size:${mini ? 7 : 8.5}px}
    .qr{width:${qrMm}mm;height:${qrMm}mm;flex:none} .qr svg{width:100%;height:100%}
  </style></head><body>
  ${folhas.map((f) => `<div class="fl"><div class="gr">${esc(AGRUPAR.find((a) => a.id === agrupar)?.rotulo || "")}: <b>${esc(f.nome)}</b></div><div class="grade">${f.cs.map(card).join("")}</div></div>`).join("")}
  <script>window.onload=()=>setTimeout(()=>print(),500)</script></body></html>`);
  w.document.close();
  return true;
}
