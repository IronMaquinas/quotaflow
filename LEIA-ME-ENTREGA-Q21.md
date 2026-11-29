# Entrega Q21 — 📘 Documentos de gestão e treinamentos + 🌐 IP real

**DEPLOY:** sem migration. Deploy só do backend (Render).

- O servidor passa a enxergar o IP real de quem acessa, atrás do proxy do Render.
- O limite de tentativas dos links públicos (prova, BID, AT, NPS) agora vale por pessoa, e não para o link inteiro.
- O IP gravado como evidência (tentativa da prova, aceite do BID) agora é o do cliente.
- Ninguém consegue mais inventar um IP no cabeçalho para furar o limite.
- Conferência: `node verificar-entrega.js` → ✓ 492 arquivos.
