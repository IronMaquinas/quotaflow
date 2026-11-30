// routes/turismoParceiro.js — etapa T4: 🤝 a EMPRESA DE ÔNIBUS (logada) nas viagens em que é parceira — /api/turismo-parceiro
//   GET  /                                  viagens ativas + convites pendentes (pelo CNPJ da empresa)
//   POST /convites/:id/aceitar | /recusar
//   GET  /viagens/:pid                      viagem, ônibus dela, passageiros desses ônibus (sem valores)
//   PUT  /viagens/:pid/onibus/:oid          placa, RENAVAM, motoristas, licença de viagem, registro ANTT, nota fiscal
//   POST|GET|DELETE /viagens/:pid/onibus/:oid/documentos[/:doc]   CRLV / CNH / outro
//   GET|POST /viagens/:pid/embarque · GET /viagens/:pid/embarque/passageiros/:id   Modo Embarque só dos ônibus dela
//   GET  /viagens/:pid/crachas · GET /viagens/:pid/relacao?onibus=    crachás e relação de passageiros da ANTT
// :pid = id da parceria. Tudo conferido em services/turismoParceria.contexto (parceria ativa desta empresa).
const express = require('express');
const router = express.Router();
const { supabase } = require('../db');
const TP = require('../services/turismoParceria');

const b = (req) => req.body || {};
const quem = async (req) => { try { const { data } = await supabase.from('usuarios').select('*').eq('tenant_id', req.tenantId).eq('id', req.userId); return { id: req.userId, nome: data?.[0]?.nome || 'Usuário' }; } catch { return { id: req.userId, nome: 'Usuário' }; } };
const r = (fn) => async (req, res) => {
  try { const x = await fn(req); if (x && x.erro) { const { status, ...resto } = x; return res.status(status || 400).json(resto); } res.json(x); }
  catch (e) { console.error('ERR turismo-parceiro', e.message); res.status(500).json({ erro: 'Erro interno' }); }
};
router.get('/', r((req) => TP.listar(supabase, req.tenantId)));
router.post('/convites/:id/aceitar', r(async (req) => TP.responderConvite(supabase, req.tenantId, await quem(req), req.params.id, true)));
router.post('/convites/:id/recusar', r(async (req) => TP.responderConvite(supabase, req.tenantId, await quem(req), req.params.id, false)));
router.get('/viagens/:pid', r((req) => TP.viagem(supabase, req.tenantId, req.params.pid)));
router.put('/viagens/:pid/onibus/:oid', r((req) => TP.salvarOnibus(supabase, req.tenantId, req.params.pid, req.params.oid, b(req))));
router.post('/viagens/:pid/onibus/:oid/documentos', r((req) => TP.anexarDocumento(supabase, req.tenantId, req.params.pid, req.params.oid, b(req))));
router.get('/viagens/:pid/onibus/:oid/documentos/:doc', r((req) => TP.linkDocumento(supabase, req.tenantId, req.params.pid, req.params.oid, req.params.doc)));
router.delete('/viagens/:pid/onibus/:oid/documentos/:doc', r((req) => TP.removerDocumento(supabase, req.tenantId, req.params.pid, req.params.oid, req.params.doc)));
router.get('/viagens/:pid/embarque', r((req) => TP.embarqueQuadro(supabase, req.tenantId, req.params.pid, req.query || {})));
router.post('/viagens/:pid/embarque', r(async (req) => TP.embarqueMarcar(supabase, req.tenantId, await quem(req), req.params.pid, b(req))));
router.get('/viagens/:pid/embarque/passageiros/:id', r((req) => TP.embarqueHistorico(supabase, req.tenantId, req.params.pid, req.params.id)));
router.get('/viagens/:pid/crachas', r((req) => TP.crachas(supabase, req.tenantId, req.params.pid)));
router.get('/viagens/:pid/relacao', r((req) => TP.relacaoParceiro(supabase, req.tenantId, req.params.pid, req.query.onibus || null)));
module.exports = router;
