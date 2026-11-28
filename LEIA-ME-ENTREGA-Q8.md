# Entrega Q8 — ⏱ Aprendizado por média + 📈→🚛 comercial e operação

**DEPLOY:** rode ANTES a migration `backend/migrations/135_compras_historico_media.sql` no Supabase (idempotente). Depois copie os arquivos, rode `node verificar-entrega.js` na pasta backend (deve dar "✓ Todos os 481 arquivos") e faça o deploy (backend + frontend).

## O que mudou
- Lead time para planejar: média das 3 últimas entregas (12 meses), para cima; se a última foi mais longa, vale a última.
- Preço de referência: última compra, com a média das 3 últimas e a variação (%) ao lado.
- Pedido de venda cancelado cancela a AT programada e descarta o rascunho; com AT em execução não cancela. AT não reabre nem inicia em pedido cancelado.

## Arquivos
- backend/migrations/135_compras_historico_media.sql (novo)
- backend: services/comprasHistorico.js, services/pedidosVenda.js, services/execucoes.js
- frontend: catalogo/PainelComprasItem.jsx, cotacoes/TelaCotacoesNovaComAbas.jsx
- readme.md
