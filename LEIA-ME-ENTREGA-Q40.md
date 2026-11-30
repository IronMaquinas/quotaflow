# Entrega Q40 — ⚖ Termos e Privacidade editáveis no Console (L2)

**DEPLOY:** rodar a migration `145_documentos_legais.sql` no Supabase → deploy do backend (Render) → deploy do frontend (Netlify).

Depois de copiar: `cd backend && node verificar-entrega.js` → deve dar **✓ Todos os 538 arquivos estão exatamente como entregues** (e pedir `git add` da migration 145 e do `EditorLegal.jsx`).

## Como usar
1. Console (`#admin`) → COMPLIANCE → **⚖ Termos e privacidade**.
2. Preencha os dados da empresa (marca, razão social, CNPJ, cidade/UF, e-mail do encarregado, foro, hospedagem). Eles entram no texto onde houver `{{marcador}}`.
3. Edite as seções (parágrafos separados por linha em branco; linha com "•" vira item). 👁 Prévia mostra como fica.
4. 💾 **Salvar rascunho** — ninguém vê. 🚀 **Publicar** — só libera com todos os dados preenchidos; vira a versão vigente em `#termos`/`#privacidade` e os admins das empresas aceitam de novo no próximo acesso.
5. Sem deploy para mudar texto. A variável `TERMOS_VERSAO` no Render deixa de valer depois da 1ª publicação.
