// routes/parceriaConvite.js — etapa T4: 🤝 convite da agência para a empresa de ônibus — /api/parceria-convite/:token (PÚBLICO, sem login)
//   GET  /:token          agência, viagem (sem valores), ônibus, CNPJ convidado, se a empresa já tem conta
//   POST /:token/conta    { nome, email, senha, telefone? } → cria a conta "🤝 Parceiro de ônibus" (gratuita) e já aceita
// Limite: 30 chamadas por token + IP a cada hora. Nunca 403.
const express = require('express');
const router = express.Router();
const { supabase } = require('../db');
const TP = require('../services/turismoParceria');

const usos = new Map(); const JANELA = 3600 * 1000, MAX = 30;
function excedeu(k) { const e = usos.get(k); const agora = Date.now(); if (!e || agora - e.desde > JANELA) { usos.set(k, { n: 1, desde: agora }); return false; } e.n++; return e.n > MAX; }
const responder = (fn) => async (req, res) => {
  try {
    if (excedeu(`${req.params.token}|${req.ip}`)) return res.status(429).json({ erro: 'Muitas tentativas — espere um pouco e tente de novo.' });
    const r = await fn(req); if (r && r.erro) { const { status, ...resto } = r; return res.status(status || 400).json(resto); } res.json(r);
  } catch (err) {
    if (/viagem_parcerias/.test(String(err?.message))) return res.status(409).json({ erro: 'Convites de parceria ainda não disponíveis (migration 142).' });
    console.error('❌ [parceria-convite]', err?.message); res.status(500).json({ erro: 'Erro interno' });
  }
};
router.get('/:token', responder((req) => TP.convitePublico(supabase, req.params.token)));
router.post('/:token/conta', responder((req) => TP.criarConta(supabase, req.params.token, req.body || {})));
module.exports = router;
