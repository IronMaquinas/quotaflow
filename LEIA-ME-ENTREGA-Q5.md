# Entrega Q5 — 🔐 Acesso de ponta a ponta

**DEPLOY:** sem migration. Copie os arquivos, rode `node verificar-entrega.js` na pasta backend (deve dar "✓ Todos os 470 arquivos") e faça o deploy normal (backend + frontend). Depois do deploy, quem estiver logado continua logado.

## O que mudou
- Só o admin altera usuários; cada um muda só o próprio nome e telefone. A empresa nunca fica sem admin ativo.
- Usuário desativado perde o acesso na hora.
- Token renovado mantém todos os perfis do usuário; mudança de perfil vale sem precisar sair e entrar.
- E-mail sem diferença de maiúscula/espaço no login, "esqueci a senha" e cadastro; e-mail único no sistema.
- O sistema não desloga mais quando aparece "sem permissão" (403) — mostra a mensagem.
- Aprovar/faturar OC, emitir OCs e cadastrar/convidar fornecedores: só admin, gestor e comprador.
- A situação da OC só anda para a frente (sem reaprovar nem reenviar e-mail ao fornecedor).
- Assinatura suspensa ou cancelada: sistema só para consulta.

## Arquivos
- backend/middleware/exigirPerfil.js (novo)
- backend/middleware/tenantMiddleware.js, backend/routes/auth.js, backend/routes/usuarios.js, backend/routes/ordensVenda.js, backend/routes/cotacoes.js, backend/routes/fornecedores.js, backend/services/PasswordResetService.js, backend/services/assinaturas.js
- frontend/src/services/apiService.js
