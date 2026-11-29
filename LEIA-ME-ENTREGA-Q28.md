# Entrega Q28 — 🚌 Turismo T2: link da reserva, crachás com QR, documentos do ônibus de terceiro

**DEPLOY:** 1) rodar `backend/migrations/140_turismo_link_cracha.sql` no Supabase (idempotente) · 2) `npm install` em `frontend/` (nova dependência `qrcode-generator`) · 3) deploy do backend (Render) e do frontend · 4) `node verificar-entrega.js` em `backend/` → 512 arquivos.

- 🔗 Reserva → Passageiros → abrir a reserva → **Gerar link** → Copiar / WhatsApp. O responsável preenche no celular (sem login, sem valores) e toca "Enviar"; comercial/operação/gestor recebem o aviso.
- 🪪 Botão **Crachás** no topo da viagem: 2/4/8/10 por A4, agrupar por ônibus/embarque/reserva, "só os que faltam imprimir".
- 📄 Aba Veículos → cada ônibus: **Anexar CRLV / CNH** com validade; vencido na saída ou faltando vira pendência.
- Segmentos: "Turismo com frota própria" e "Agência de turismo".
- Teste: `tq28` (fluxo 36); regressão 26 blocos ok.
