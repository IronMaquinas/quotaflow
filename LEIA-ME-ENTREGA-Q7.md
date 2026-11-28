# Entrega Q7 — ⏱ Lead time e o sistema aprende com as compras

**DEPLOY:** rode ANTES a migration `backend/migrations/133_lead_time_compras.sql` no Supabase (idempotente). Depois copie os arquivos, rode `node verificar-entrega.js` na pasta backend (deve dar "✓ Todos os 477 arquivos") e faça o deploy (backend + frontend).
Obs.: o readme.md desta entrega também traz a linha da Q6 (ela não tinha subido no GitHub).

## O que mudou
- Na 1ª entrega de cada item da OC, o sistema guarda o último valor pago e o lead time (aprovação → entrega), por item e fornecedor.
- Catálogo → detalhe do item: lead time informado (editável), última compra e o aprendido por fornecedor.
- Montar cotação: preço de referência (última compra ou catálogo, o mais recente) e o último valor/dias de cada fornecedor sugerido.
- OS gerada pelo plano com material cria a tarefa "📦 Gerar requisição de material" no prazo (lead time + folga). Conclui sozinha ao gerar a requisição; cancela e transfere junto com a OS.
- Folga para cotar (padrão 7 dias) em 📅 Calendário → Planos; passo novo no 👋 Bem-vindo.
- Lista do catálogo mostrava fornecedores de outros itens — corrigido.

## Arquivos
- backend/migrations/133_lead_time_compras.sql, backend/services/comprasHistorico.js, backend/services/lembreteRM.js (novos)
- backend: routes/catalogo.js, routes/cotacoes.js, routes/manutencao.js, routes/ordensVenda.js, services/CotacaoService.js, services/osFluxo.js, services/planosManutencao.js, services/recebimentoOV.js, services/roteiroInicial.js, services/tarefas.js
- frontend: catalogo/PainelComprasItem.jsx (novo), catalogo/TelaCatalogo.jsx, cotacoes/TelaCotacoesNovaComAbas.jsx, manutencao/TelaPlanosManutencao.jsx
- readme.md
