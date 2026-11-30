// routes/termos.js — etapa L1: ⚖ /api/termos — situação do aceite, aceitar versão nova, pedir/cancelar exclusão da conta (logado, empresa)
const express = require('express');
const router = express.Router();
const { supabase } = require('../db');
const T = require('../services/termos');

const perfisDe = (req) => [...new Set([req.userPerfil, ...(Array.isArray(req.perfis) ? req.perfis : [])].filter(Boolean))];
const eu = async (req) => (await supabase.from('usuarios').select('*').eq('tenant_id', req.tenantId).eq('id', req.userId)).data?.[0] || { id: req.userId };
const r = (fn) => async (req, res) => {
  try { const x = await fn(req); if (x && x.erro) { const { status, ...resto } = x; return res.status(status || 400).json(resto); } res.json(x); }
  catch (e) { if (/aceites_termos|pedidos_exclusao|termos_versao/.test(e.message)) return res.status(409).json({ erro: 'Rode a migration 144 antes (termos e privacidade).' }); console.error('ERR termos', e.message); res.status(500).json({ erro: 'Erro interno' }); }
};
router.get('/situacao', r((req) => T.situacao(supabase, req.tenantId, perfisDe(req))));
router.post('/aceitar', r(async (req) => T.aceitar(supabase, req.tenantId, await eu(req), perfisDe(req), req)));
router.post('/exclusao', r(async (req) => T.pedirExclusao(supabase, req.tenantId, await eu(req), perfisDe(req), req.body || {})));
router.post('/exclusao/cancelar', r((req) => T.cancelarExclusao(supabase, req.tenantId, perfisDe(req))));
module.exports = router;
