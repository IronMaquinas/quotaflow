# Entrega Q19 — 🧾 Fiscal + área do colaborador

**DEPLOY:** sem migration. Deploy do backend (Render) e do frontend.

- Só admin, gestor, operação e fiscal registram, removem, substituem ou dispensam documento fiscal. Os outros perfis só leem.
- As ações fiscais exigem o módulo Fiscal no plano.
- O mesmo CT-e ou MDF-e não pode entrar em dois trechos. A NF-e pode.
- CT-e ou MDF-e de outro CNPJ grava, mas mostra um aviso.
- Perfil colaborador: a aba 📷 Fotos e o 🔔 sino voltam a funcionar.
- Conferência: `node verificar-entrega.js` → ✓ 492 arquivos.
