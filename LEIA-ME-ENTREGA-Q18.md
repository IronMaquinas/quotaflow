# Entrega Q18 — 🚛 Programação, link do motorista e Minhas viagens

**DEPLOY:** sem migration. Deploy do backend (Render) e do frontend.

- Trocar o motorista de uma AT programada gera um link novo. O link antigo deixa de abrir.
- O link só entrega os documentos (CNH, CRLV, NF-e, CT-e, MDF-e) enquanto a viagem vale: programada, em execução ou concluída há até 3 dias.
- Começar a viagem pelo link segue as mesmas travas do ▶ Iniciar: equipamento bloqueado por inspeção ou pedido cancelado → bloqueia.
- Conferência: `node verificar-entrega.js` → ✓ 492 arquivos.
