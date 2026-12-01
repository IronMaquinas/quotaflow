# Entrega Q42 — 🌐 Página inicial (landing) + roteiro de teste do Turismo

**DEPLOY:**
1. Rodar `backend/migrations/147_plataforma_site.sql` no Supabase (idempotente).
2. Deploy do backend (Render) e do frontend (Netlify), sem pacote novo.
3. `cd backend && node verificar-entrega.js` → **545 arquivos**. Ele pede `git add` da migration 147, do `services/site.js`, do `TelaInicio.jsx` e do `SitePlataforma.jsx`.

⚠️ **Arquivo fora do `src`** (o verificador não confere): `frontend/public/site/marcony.jpg`, a sua foto. Confira se ele foi copiado e entrou no `git add`.

## Depois do deploy
1. Console → GERAL → **🌐 Página inicial**: preencha o WhatsApp (com 55 e DDD) e o e-mail de contato e salve.
2. Abra o site sem estar logado (ou em `#inicio`) para ver a página. Com a campanha de fundadores aberta, a faixa amarela e o botão "Quero ser fundador" aparecem sozinhos.
3. O link que vai no post pode ser só o endereço do site; quem clicar em "Quero ser fundador" cai no cadastro com a oferta.
