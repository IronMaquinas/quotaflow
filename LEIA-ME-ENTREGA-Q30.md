# Entrega Q30 — 🚦 Turismo T3: Modo Embarque

**DEPLOY:** 1) rodar `backend/migrations/141_turismo_embarque.sql` no Supabase (idempotente) · 2) `npm install` em `frontend/` (nova dependência `jsqr`, leitor de QR para iPhone) · 3) deploy backend + frontend · 4) `node verificar-entrega.js` em `backend/` → 516 arquivos.

- Viagem → aba **🚦 Embarque**: ➡ Ida / ⬅ Volta, ponto a ponto, ✔ ✖ ↔ ↺, 📷 Ler crachá.
- Passageiro → "Desce na volta em" (aparece quando a viagem tem pontos de embarque).
- A câmera só abre em HTTPS (site publicado) — no localhost do Mac funciona; pelo IP da rede local, não.
- Teste: `tq29` (fluxo 37); regressão 27 blocos ok.
