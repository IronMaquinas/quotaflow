# Entrega Q43 — 🏷 QuotaFlow → Witanis

**DEPLOY:** sem migration e sem pacote novo. Deploy do backend (Render) e do frontend (Netlify). Depois:
`cd backend && node verificar-entrega.js` → **545 arquivos**.

⚠️ **Arquivos fora do `src`** (o verificador não confere). Confira se foram substituídos e entraram no commit:
- `frontend/index.html` (título da aba e nome no iPhone)
- `frontend/public/manifest.webmanifest` (nome do app no celular)
- `frontend/public/icones/` (5 ícones novos)
- `DEPLOY.md`, `backend/package.json` e `frontend/package.json` (só textos)

## E-mails saindo de marcony@witanis.com (Resend)
1. No painel do Resend, abra **Domains → Add Domain** e informe `witanis.com`.
2. O Resend mostra 3 ou 4 registros de DNS (SPF/MX, DKIM e, recomendado, DMARC). Cadastre exatamente esses registros no DNS do witanis.com, onde você comprou o domínio.
3. Espere o domínio ficar **Verified** no Resend. Costuma levar de minutos a algumas horas.
4. No Render, mude a variável `EMAIL_FROM` para `Witanis <marcony@witanis.com>` e salve (o serviço reinicia).
5. Teste: cadastre uma conta de teste ou use "Esqueci minha senha" e confira o remetente.

Até o passo 4, os e-mails continuam saindo pelo remetente atual. Só não troque o `EMAIL_FROM` antes do domínio estar verificado, senão o Resend recusa os envios.

## No celular
Quem já instalou o app pode continuar vendo o ícone e o nome antigos até o navegador atualizar o manifesto (alguns dias), ou até remover o app e instalar de novo.
