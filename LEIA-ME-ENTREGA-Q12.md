# Entrega Q12 — 🔒 Isolamento entre fornecedores e clientes

**DEPLOY:** sem migration. Copie os arquivos, rode `node verificar-entrega.js` na pasta backend (deve dar "✓ Todos os 482 arquivos") e faça o deploy do backend.

## O que mudou
- Link do fornecedor com token criptográfico (antes previsível). Links já enviados continuam valendo.
- A resposta do fornecedor só se liga ao item que o servidor indica.
- Portal por link: item que não é do fornecedor / cotação fechada → mensagem clara (409), sem erro interno.
- Comparações de id seguras no catálogo do fornecedor e no XML da NF-e.

## Arquivos
- backend: services/CotacaoService.js, services/PortalRespostaService.js, routes/fornecedor.js, routes/portalFornecedor.js
- readme.md
