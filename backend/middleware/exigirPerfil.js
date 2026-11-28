// middleware/exigirPerfil.js — Q5: 🔐 permissão por perfil também no servidor (antes só o menu escondia a tela)
// Uso: router.put('/:id/status', tenantMiddleware, exigirPerfil(['admin', 'gestor', 'comprador']), handler)
// Responde 403 { erro, sem_permissao: true } — o front mostra a mensagem e mantém a sessão (só 401 desloga).
// Multi-perfil: basta UM dos perfis do usuário estar na lista.
const perfisDe = (req) => (Array.isArray(req.perfis) && req.perfis.length ? req.perfis : [req.userPerfil].filter(Boolean));
function exigirPerfil(lista, acao = 'fazer isso') {
  return (req, res, next) => {
    if (perfisDe(req).some((p) => lista.includes(p))) return next();
    return res.status(403).json({ erro: `Seu perfil não pode ${acao}. Perfis com acesso: ${lista.join(', ')}.`, sem_permissao: true });
  };
}
// Mesmas regras das telas (frontend/src/App.jsx → PERMISSOES)
const PERFIS = {
  compras: ['admin', 'gestor', 'comprador'],            // compradora, ordens de compra, fornecedores
};
module.exports = { exigirPerfil, perfisDe, PERFIS };
