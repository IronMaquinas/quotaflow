// utils/relacaoAntt.js — etapa T4: 📄 RELAÇÃO DE PASSAGEIROS — fretamento eventual/turístico (modelo inicial sugerido)
//   Base: Resolução ANTT nº 4.777/2015 — art. 36 (nome com ao menos um sobrenome, nº do documento e órgão emissor de TODOS os passageiros),
//   art. 32 (licença: autorizatária, contratante, nota fiscal, veículo, motoristas, embarques, roteiro e horários) e art. 23 (portar com a licença).
//   Uma folha A4 por ônibus; linhas em branco para inclusões/substituições à mão (até 20% — art. 36, §§1º a 4º), antes de sair de cada embarque.
//   Pendências (sem documento, sem órgão emissor, sem sobrenome, sem placa/motorista/licença) aparecem em destaque para corrigir antes de imprimir de vez.
const esc = (v) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const dh = (v) => (v ? new Date(v).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "");
const dd = (v) => (v ? new Date(`${String(v).slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR") : "");

/** abre a janela de impressão; false se o pop-up foi bloqueado; "vazio" se não há ônibus (não abre nada) */
export function imprimirRelacao(d) {
  if (!(d?.onibus || []).length) return "vazio";
  const w = window.open("", "_blank"); if (!w) return false;
  const v = d.viagem || {}; const ct = d.contratante || {};
  const folha = (o) => {
    const extra = Math.max(2, Math.ceil((o.passageiros || []).length * 0.2));
    const linhas = (o.passageiros || []).map((p, i) => `<tr class="${p.documento && p.documento_orgao && !p.sem_sobrenome ? "" : "pend"}"><td>${i + 1}</td><td>${esc(p.nome)}</td><td>${esc(p.documento || "")}</td><td>${esc(p.documento_orgao || "")}</td><td>${esc(p.poltrona || "")}</td><td>${esc(p.embarque || "")}</td></tr>`).join("");
    const branco = Array.from({ length: extra }, (_, i) => `<tr class="br"><td>${(o.passageiros || []).length + i + 1}</td><td></td><td></td><td></td><td></td><td></td></tr>`).join("");
    const a = o.autorizataria || {};
    return `<section class="fl">
      <h1>RELAÇÃO DE PASSAGEIROS — FRETAMENTO EVENTUAL / TURÍSTICO</h1>
      <div class="sub">Resolução ANTT nº 4.777/2015 · portar junto com a Licença de Viagem · ${esc(o.nome || "")}</div>
      ${(o.pendencias || []).length ? `<div class="alerta">⚠ Conferir antes de viajar: ${esc(o.pendencias.join(" · "))}</div>` : ""}
      <table class="cab"><tr><th>Autorizatária (transportadora)</th><td>${esc(a.nome || "________________________")}${a.cnpj ? ` · CNPJ ${esc(a.cnpj)}` : ""}</td><th>Registro ANTT</th><td>${esc(o.antt_registro || "")}</td></tr>
        <tr><th>Contratante</th><td>${esc(ct.nome || "")}${ct.cnpj ? ` · CNPJ ${esc(ct.cnpj)}` : ""}</td><th>Licença de viagem nº</th><td>${esc(o.antt_licenca || "")}</td></tr>
        <tr><th>Veículo (placa)</th><td>${esc(o.placa || "")}${o.renavam ? ` · RENAVAM ${esc(o.renavam)}` : ""}</td><th>Nota fiscal nº</th><td>${esc(o.nota_fiscal || "")}</td></tr>
        <tr><th>Motorista(s)</th><td colspan="3">${(o.motoristas || []).map((m) => `${esc(m.nome)}${m.cnh_validade ? ` (CNH val. ${dd(m.cnh_validade)})` : ""}`).join(" · ") || ""}</td></tr>
        <tr><th>Origem → destino</th><td>${esc(v.origem || "")} → ${esc(v.destino || "")}</td><th>Saída / retorno</th><td>${dh(v.saida_em)}${v.retorno_em ? ` / ${dh(v.retorno_em)}` : ""}</td></tr>
        <tr><th>Embarque(s)</th><td colspan="3">${esc((v.embarques || []).join(" · "))}</td></tr>
        ${(v.roteiro || []).length ? `<tr><th>Roteiro / paradas</th><td colspan="3">${esc(v.roteiro.join(" → "))}</td></tr>` : ""}</table>
      <table class="ps"><thead><tr><th>#</th><th>Nome completo</th><th>Documento</th><th>Órgão emissor</th><th>Poltrona</th><th>Embarque</th></tr></thead><tbody>${linhas}
        <tr class="sep"><td colspan="6">Inclusões / substituições (até 20% — preencher à mão, de forma legível, antes da saída de cada ponto de embarque)</td></tr>${branco}</tbody></table>
      <div class="tot">Total: <b>${(o.passageiros || []).length}</b> passageiro(s) relacionados</div>
      <div class="ass"><div>Motorista</div><div>Responsável pela transportadora</div></div>
      <div class="rod">${esc(v.nome || "")}${v.numero ? ` · ${esc(v.numero)}` : ""} · gerado em ${dh(new Date())} · modelo sugerido — confira as exigências vigentes da ANTT</div>
    </section>`;
  };
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Relação de passageiros — ${esc(v.nome || "")}</title><style>
    @page{size:A4;margin:10mm} *{box-sizing:border-box} body{margin:0;font:10.5px Arial,sans-serif;color:#111}
    @media screen{body{background:#888}.fl{background:#fff;margin:12px auto;box-shadow:0 2px 10px #0005;padding:10mm}}
    .fl{width:210mm;min-height:297mm;page-break-after:always}
    h1{font-size:14px;margin:0 0 2px;text-align:center} .sub{text-align:center;color:#444;font-size:10px;margin-bottom:6px}
    .alerta{border:1px solid #b45309;color:#92400e;background:#fffbeb;padding:4px 6px;margin:4px 0;font-size:10px}
    table{width:100%;border-collapse:collapse} .cab th,.cab td{border:1px solid #999;padding:3px 5px;text-align:left;vertical-align:top} .cab th{background:#f1f5f9;width:21%;font-weight:bold;font-size:9.5px}
    .ps{margin-top:6px} .ps th,.ps td{border:1px solid #999;padding:3px 4px;text-align:left} .ps th{background:#e2e8f0;font-size:9.5px} .ps td:first-child{width:6mm;text-align:center}
    .ps tr.pend td{background:#fef3c7} .ps tr.br td{height:7mm} .ps tr.sep td{background:#f8fafc;font-size:9px;color:#444;text-align:center}
    .tot{margin-top:4px} .ass{display:flex;gap:20mm;margin-top:14mm} .ass div{flex:1;border-top:1px solid #111;text-align:center;padding-top:2px}
    .rod{margin-top:6mm;font-size:8.5px;color:#666;text-align:center}
    @media print{.fl{width:auto;min-height:0;padding:0}.fl:last-child{page-break-after:auto}.ps tr.pend td{background:#fff}.alerta{display:none}}
  </style></head><body>${d.onibus.map(folha).join("")}
  <script>window.onload=()=>setTimeout(()=>print(),400)</script></body></html>`);
  w.document.close();
  return true;
}
