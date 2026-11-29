// ════════════════════════════════════════════════════════════════════════════════
// middleware/tenantMiddleware.js: Extrai tenant_id do JWT
// ════════════════════════════════════════════════════════════════════════════════

const jwt = require("jsonwebtoken");

/**
 * Middleware: Extrai tenant_id do JWT e injeta em req.tenantId
 * 
 * O JWT deve ter payload:
 * {
 *   user_id: "uuid",
 *   tenant_id: 1,
 *   email: "user@example.com",
 *   perfil: "admin"
 * }
 */
// Q5: usuário desativado perde o acesso na hora (antes o token de 24 h continuava valendo). Cache de 30 s por usuário.
const CACHE_MS = 30000;
const cacheAtivo = new Map();
async function usuarioAtivo(userId) {
  const k = String(userId); const c = cacheAtivo.get(k);
  if (c && Date.now() - c.em < CACHE_MS) return c.ativo;
  let ativo = true;
  try {
    const { data, error } = await require("../db").supabase.from("usuarios").select("*").eq("id", userId);
    if (!error) { const u = (data || [])[0]; ativo = !!u && !(u.ativo === false || u.ativo === 0); }
  } catch (_) { ativo = true; } // na dúvida (banco fora), não derruba a sessão
  cacheAtivo.set(k, { em: Date.now(), ativo });
  return ativo;
}
function limparCacheUsuario(userId) { if (userId == null) cacheAtivo.clear(); else cacheAtivo.delete(String(userId)); }
// Q15: empresa com o cadastro RECUSADO pela plataforma perde o acesso (antes recusar só mandava o e-mail). Cache de 30 s.
const cacheTenant = new Map();
async function tenantRecusado(tenantId) {
  if (tenantId == null) return false;
  const k = String(tenantId); const c = cacheTenant.get(k);
  if (c && Date.now() - c.em < CACHE_MS) return c.recusado;
  let recusado = false;
  try { const { data, error } = await require("../db").supabase.from("tenants").select("*").eq("id", tenantId); if (!error) recusado = (data || [])[0]?.aprovacao_status === "recusado"; } catch (_) { recusado = false; }
  cacheTenant.set(k, { em: Date.now(), recusado });
  return recusado;
}
function limparCacheTenant(tenantId) { if (tenantId == null) cacheTenant.clear(); else cacheTenant.delete(String(tenantId)); }

async function tenantMiddleware(req, res, next) {
  try {
    // Extrair token do header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ erro: "Token obrigatório" });
    }

    const token = authHeader.substring(7); // Remove "Bearer "

    // Verificar e decodificar JWT
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Injetar tenant_id e user_id em req para usar nas rotas
    req.tenantId = decoded.tenant_id;
    req.userId = decoded.user_id;
    req.userEmail = decoded.email;
    req.userPerfil = decoded.perfil;

    // M4.6: array de perfis (multi-perfil). Fallback pro single se
    // o token for antigo (usuário não relogou depois da migração).
    req.perfis = Array.isArray(decoded.perfis) && decoded.perfis.length > 0
      ? decoded.perfis
      : [decoded.perfil].filter(Boolean);

    // Etapa 12e.2b: perfil "colaborador" (sozinho) só acessa "Meus treinamentos" e o próprio cadastro.
    // Fica AQUI porque várias rotas só exigem o login — sem isso o colaborador chamaria a API inteira.
    if (req.perfis.length > 0 && req.perfis.every((p) => p === "colaborador")) {
      const url = String(req.originalUrl || "").split("?")[0];
      const livre = /^\/api\/meus-treinamentos(\/|$)/.test(url) || /^\/api\/usuarios\/me(\/|$)/.test(url) || /^\/api\/auth\//.test(url)
        || /^\/api\/inspecoes(\/|$)/.test(url) // 14b.1: "Minhas inspeções" — a rota limita ao que o colaborador pode
        || /^\/api\/meus-procedimentos(\/|$)/.test(url) // 18zz.2: 📘 Procedimentos (leitura)
        || /^\/api\/minhas-viagens(\/|$)/.test(url) // 17a: "Minhas viagens" — só as ATs dele + agenda dos colegas
        || /^\/api\/(foto-cartao|notificacoes|ocorrencias|tipos-equipamento)(\/|$)/.test(url); // Q19: 📷 Fotos (a aba existia, mas a rota estava fora da lista → 403), 🔔 sino, ⚠️ ocorrência da inspeção, tipos de equipamento
      if (!livre) return res.status(403).json({ erro: "Seu acesso é só a Meus treinamentos, Minhas inspeções, Minhas viagens, Fotos e Procedimentos" });
    }

    // Etapa 14b.3: perfil "locatario" (cliente que aluga equipamento) só acessa a área dele — o escopo (os contratos
    // DELE) é aplicado em services/contratosLocacao.js pelo usuário logado.
    if (req.perfis.length > 0 && req.perfis.every((p) => p === "locatario")) {
      const url = String(req.originalUrl || "").split("?")[0];
      const livre = /^\/api\/locatario(\/|$)/.test(url) || /^\/api\/usuarios\/me(\/|$)/.test(url) || /^\/api\/auth\//.test(url);
      if (!livre) return res.status(403).json({ erro: "Seu acesso é só aos seus contratos" });
    }

    if (await tenantRecusado(req.tenantId)) {
      return res.status(401).json({ erro: "O cadastro da sua empresa não foi aprovado pela plataforma QuotaFlow. Veja o e-mail com o motivo.", cadastro_recusado: true });
    }
    if (req.userId != null && !(await usuarioAtivo(req.userId))) {
      return res.status(401).json({ erro: "Usuário desativado ou removido. Fale com o administrador da sua empresa." });
    }

    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({ erro: "Token expirado" });
    }
    return res.status(401).json({ erro: "Token inválido", details: err.message });
  }
}

module.exports = tenantMiddleware;
module.exports.limparCacheUsuario = limparCacheUsuario;
module.exports.limparCacheTenant = limparCacheTenant; // Q15
