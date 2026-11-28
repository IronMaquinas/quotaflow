# Entrega Q9 — 🏗 Locação de ponta a ponta

**DEPLOY:** sem migration. Copie os arquivos, rode `node verificar-entrega.js` na pasta backend (deve dar "✓ Todos os 481 arquivos") e faça o deploy (backend + frontend).

## O que mudou
- Equipamento bloqueado por inspeção (ou inativo) não pode ser locado.
- Encerrar contrato avisa se ainda há medição não aprovada pelo cliente.
- Pátio: nº de série com traço/espaço/minúscula diferente conta como o mesmo na checagem de duplicado.

## Arquivos
- backend: services/rotinasInspecao.js, services/contratosLocacao.js, services/patio.js, routes/patio.js
- frontend: contratos/TelaContratos.jsx
- readme.md
