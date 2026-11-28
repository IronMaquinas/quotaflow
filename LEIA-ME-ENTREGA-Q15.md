# Entrega Q15 — 🏢 Cadastro → aprovação → teste → plano

**DEPLOY:** sem migration nova (a 137 do Q14 precisa estar rodada). Faça o deploy do backend (Render) **e do frontend**.

⚠️ O commit do Q14 subiu sem as 3 telas: `ConferenciaUpload.jsx` (novo), `TelaCatalogoFornecedor.jsx` e `ItensMestre.jsx`. Elas vão nesta entrega. Sem elas, o fornecedor não vê a conferência e você não vê a fila Aprovar | Corrigir | Ignorar.

- Empresa recusada no Console perde o acesso na hora; se for aprovada depois, volta a entrar.
- NPS, Turismo, SGQ (auditorias, análise crítica, documentos de gestão) e Foto com cartão agora respeitam o plano no backend.
- O e-mail de cadastro novo aponta para o Console, e não para SQL.
- O readme traz de volta as linhas do Q14, que não tinham subido.
- Conferência: `node verificar-entrega.js` → ✓ 490 arquivos.
