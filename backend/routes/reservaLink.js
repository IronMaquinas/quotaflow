// routes/reservaLink.js — etapa T2: 🔗 link de cadastro da reserva — /api/reserva-link/:token (PÚBLICO, sem login, sem valores)
//   GET  /:token                       viagem (nome, datas, origem/destino) + passageiros DESTA reserva para preencher
//   PUT  /:token/passageiros/:pid      dados do passageiro (documento, nascimento, telefone, emergência, saúde)
//   POST /:token/passageiros/:pid/foto { imagem: dataURL JPG/PNG } — foto do crachá
//   POST /:token/concluir              confere o que falta e avisa a empresa
// Limite: 120 chamadas por link + IP a cada hora. Nunca 403 (padrão dos links públicos).
const express = require('express');
const router = express.Router();
const { supabase } = require('../db');
const TL = require('../services/turismoLink');

const usos = new Map(); const JANELA = 3600 * 1000, MAX = 120;
function excedeu(k) { const e = usos.get(k); const agora = Date.now(); if (!e || agora - e.desde > JANELA) { usos.set(k, { n: 1, desde: agora }); return false; } e.n++; return e.n > MAX; }
const responder = (fn) => async (req, res) => {
  try {
    if (excedeu(`${req.params.token}|${req.ip}`)) return res.status(429).json({ erro: 'Muitas tentativas — espere um pouco e tente de novo.' });
    const r = await fn(req);
    if (r && r.erro) { const { status, ...resto } = r; return res.status(status || 400).json(resto); }
    res.json(r);
  } catch (err) {
    const m = String(err?.message || '');
    if (/link_token|foto_path|dados_pelo_link_em|documentos/.test(m)) return res.status(409).json({ erro: 'Cadastro pelo link ainda não disponível (migration 140).' });
    console.error('❌ [reserva-link]', m); res.status(500).json({ erro: 'Erro interno' });
  }
};
router.get('/:token', responder((req) => TL.pagina(supabase, req.params.token)));
router.put('/:token/passageiros/:pid', responder((req) => TL.salvarPassageiro(supabase, req.params.token, req.params.pid, req.body || {})));
router.post('/:token/passageiros/:pid/foto', responder((req) => TL.enviarFoto(supabase, req.params.token, req.params.pid, req.body || {})));
router.post('/:token/concluir', responder((req) => TL.concluir(supabase, req.params.token)));
module.exports = router;
