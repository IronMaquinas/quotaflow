// utils/estilosCelular.js — etapa M2: 📱 regras SÓ para tela de celular (até 760 px) — no computador nada muda
//   Telas antigas usam "tabelas" feitas de grid com estilo inline; aqui o CSS com !important vence o inline só no celular:
//   .qf-cab   → cabeçalho da tabela (some no celular)
//   .qf-linha → linha vira cartão de 2 colunas · .qf-larga ocupa a linha toda (o nome) · .qf-acoes alinha à direita (✏ ✕)
//   data-rot="SALDO" → rótulo da coluna aparece em cima do valor (só no celular, já que o cabeçalho some)
//   .qf-conteudo table → tabela HTML rola para o lado (em vez de espremer ou cortar)
//   .qf-grade-2 / .qf-grade-1 → linha de formulário com 3+ campos vira 2 (ou 1) colunas
//   .qf-modal → janela vira tela cheia (sem margem perdida)
const CSS = `@media (max-width: 760px){
  .qf-cab{display:none!important}
  .qf-linha{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;gap:6px 12px!important;padding:12px 14px!important;align-items:start!important}
  .qf-linha>*{min-width:0;overflow-wrap:anywhere;justify-self:start;max-width:100%}
  .qf-linha>.qf-larga,.qf-linha>:first-child{justify-self:stretch}
  .qf-linha>:first-child,.qf-linha>.qf-larga{grid-column:1/-1}
  .qf-linha>.qf-acoes{justify-self:end;grid-column:2}
  .qf-linha [data-rot]::before{content:attr(data-rot);display:block;font-size:9.5px;letter-spacing:.06em;color:#64748b;font-weight:600;margin-bottom:1px}
  .qf-grade-2{grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important}
  .qf-grade-1{grid-template-columns:minmax(0,1fr)!important}
  .qf-conteudo table{display:block;max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}
  .qf-modal{width:100vw!important;max-width:100vw!important;max-height:100vh!important;height:100%;border-radius:0!important;margin:0!important}
  .qf-conteudo input,.qf-conteudo select,.qf-conteudo textarea{font-size:16px!important}
}`;
export function instalarEstilosCelular() {
  if (typeof document === "undefined" || document.getElementById("qf-celular")) return;
  const el = document.createElement("style"); el.id = "qf-celular"; el.textContent = CSS; document.head.appendChild(el);
}
