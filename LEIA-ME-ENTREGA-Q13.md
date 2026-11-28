# Entrega Q13 — 🧩 Item padrão mestre

**DEPLOY:** rodar a migration **136_item_mestre.sql** no Supabase → deploy do backend (Render) e do frontend → no Console da Plataforma, aba **🧩 Item mestre**, clicar em **"Ligar próximo lote"** até aparecer "faltam 0".

- Mesmo item entre fornecedores, mesmo escrito diferente: PN igual ou nome igual pela chave padrão liga sozinho; nome só parecido vai para a fila "possíveis iguais" (juntar / manter separados).
- Importação de catálogo com preço do fornecedor global pelo Console.
- Cotação e busca de fornecedores passam pelo mestre (preço de todos os fornecedores visíveis, marcados 📘 lista). A função SQL antiga fica de reserva, sem mudança.
- Conferência: `node verificar-entrega.js` → ✓ 487 arquivos.
