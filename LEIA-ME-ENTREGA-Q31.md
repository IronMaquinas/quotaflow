# Entrega Q31 — 🤝 Turismo T4: ponte agência ↔ empresa de ônibus + relação de passageiros da ANTT

**DEPLOY:** 1) rodar `backend/migrations/142_turismo_parceria_antt.sql` no Supabase (idempotente) · 2) deploy backend + frontend (sem pacote novo) · 3) `node verificar-entrega.js` em `backend/` → 525 arquivos.

- O e-mail do convite usa `FRONTEND_URL` do Render para montar o link (#parceria?t=…).
- Agência: Viagem → 🚌 Veículos → card do ônibus → 🤝 Convidar (CNPJ + e-mail) · campos ANTT (licença, registro, NF, RENAVAM) · botão 📄 Relação ANTT no topo da viagem.
- Empresa de ônibus sem conta: cria pelo link do e-mail (gratuita, já aprovada, plano "parceiro", módulo turismo_parceiro). Com conta: convite aparece em 🚌 Viagens e embarque.
- Passageiro: novo campo "órgão emissor" (sistema e link da reserva).
- Teste: `tq30` (fluxo 38); regressão 28 blocos ok.
