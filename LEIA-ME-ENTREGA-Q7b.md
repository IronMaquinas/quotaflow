# Entrega Q7b — 📦 Suprimentos: estoque, cancelar OC, reservas

**DEPLOY:** rode ANTES a migration `backend/migrations/134_cancelar_oc.sql` no Supabase (só colunas, idempotente). Depois copie os arquivos, rode `node verificar-entrega.js` na pasta backend (deve dar "✓ Todos os 480 arquivos") e faça o deploy (backend + frontend).

## O que mudou
- Cancelar ordem de compra (inteira, ou só o saldo que falta quando já houve entrega). Fornecedor avisado por e-mail se a OC já tinha sido aprovada.
- Tela da OC: botões pelo caminho (Aprovar, Rejeitar, Faturar, Reabrir, Cancelar) no modal do app.
- Mudar o saldo de um item virou ajuste de inventário: motivo obrigatório, endereço, movimentação registrada (admin, gestor, comprador).
- Saldo inicial do cadastro registrado como entrada; item com saldo/histórico não pode ser excluído (desative).
- Movimentos manuais e transferência com as travas certas (sem movimento fantasma, sem quantidade negativa).
- OS cancelada libera as reservas de estoque.
- Catálogo: texto do lead time mais claro; fornecedor sem preço/prazo mostra "não informado".

## Arquivos
- backend/migrations/134_cancelar_oc.sql, backend/services/ajusteEstoque.js (novos)
- backend: routes/ordensVenda.js, routes/estoque/itensConsumo.js, routes/estoque/movimentacoes.js, services/recebimentoOV.js, services/osFluxo.js
- frontend: ordensvenda/TelaOrdensVenda.jsx, estoque/TelaEstoqueConsumiveis.jsx, catalogo/TelaCatalogo.jsx, catalogo/PainelComprasItem.jsx
- readme.md
