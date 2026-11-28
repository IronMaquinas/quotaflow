# Entrega Q14 — 🔎 Conferência do upload pelo fornecedor

**DEPLOY:** rodar a migration **137_conferencia_catalogo.sql** no Supabase (acrescenta colunas e substitui a função `buscar_fornecedores_para_item`) → deploy do backend (Render) e do frontend.

- Depois do upload, o que pede atenção fica em conferência e não aparece na cotação: preço que mudou mais de 50%, preço fora do padrão (acima do dobro ou abaixo da metade da mediana dos outros fornecedores) e nome parecido com outro item.
- O fornecedor resolve no portal (📦 Meu catálogo → Conferir upload), sem ver nome nem preço de outros fornecedores.
- Vai para você no Console (🧩 Item mestre → Conferência: Aprovar | Corrigir | Ignorar): sem resposta em 7 dias, "é o mesmo" com PN diferente, e o que você importou. O ignorado não volta se vier igual.
- Busca de reserva: não filtra mais pela categoria da empresa. A função agora está no repositório.
- Conferência: `node verificar-entrega.js` → ✓ 490 arquivos.
