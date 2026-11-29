# Entrega Q29 — 🪪 Turismo T2.1: passageiro pela CNH (módulo adicional "Leitura de documentos")

**Este zip já contém a Q28 inteira** (link da reserva, crachás, documentos do ônibus). Se a Q28 ainda não subiu, suba só este; se já subiu, é só sobrescrever.

**DEPLOY:** 1) migration 140 (da Q28) no Supabase, se ainda não rodou · 2) `npm install` em `frontend/` (qrcode-generator, da Q28) · 3) deploy backend + frontend · 4) `node verificar-entrega.js` em `backend/` → 513 arquivos.

- Q29 não tem migration nova.
- Para liberar a leitura numa empresa: Console → módulos da empresa → ligar "🪪 Leitura de documentos (premium)" (área Turismo).
  Obs.: empresa com módulos "tudo ligado" (sem lista definida) já enxerga a leitura — é a regra geral dos módulos.
- Teste: `tq28` ampliado; regressão 26 blocos ok.
