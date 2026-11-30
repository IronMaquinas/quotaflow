// routes/turismo.js — etapa T1: 🚌 viagens e embarque (admin, gestor, comercial, operação)
//   /mapas (GET modelos+empresa, POST, PUT /:id) · /viagens (GET, POST, GET/PUT /:id) · /viagens/:id/onibus (POST) · /onibus/:id (PUT, DELETE)
//   /onibus/:id/bloquear { poltrona, bloquear } · /onibus/:id/sugestao?n= · /viagens/:id/reservas (POST) · /reservas/:id (PUT, DELETE)
//   /reservas/:id/passageiros (POST) · /passageiros/:id (PUT, DELETE) · /passageiros/:id/mover { onibus_id, poltrona } · /viagens/:id/importar { linhas }
const express = require('express');
const router = express.Router();
const { supabase } = require('../db');
const T = require('../services/turismo');
const perfisDe = (req) => (Array.isArray(req.perfis) && req.perfis.length ? req.perfis : [req.userPerfil].filter(Boolean));
const quem = async (req) => { try { const { data } = await supabase.from('usuarios').select('*').eq('tenant_id', req.tenantId).eq('id', req.userId); return { id: req.userId, nome: data?.[0]?.nome || 'Usuário' }; } catch { return { id: req.userId, nome: 'Usuário' }; } };
const r = (fn) => async (req, res) => {
  if (!perfisDe(req).some((p) => ['admin', 'gestor', 'comercial', 'operacao'].includes(p))) return res.status(403).json({ erro: 'Sem acesso às viagens.' });
  try { const x = await fn(req); if (x?.erro) return res.status(x.status || 400).json(x); res.json(x); }
  catch (err) { if (/viagens|viagem_|mapas_poltronas|does not exist|schema cache/.test(String(err.message))) return res.status(409).json({ erro: 'Falta rodar a migration 128 (viagens).' }); if (/duplicate|unique/i.test(err.message)) return res.status(409).json({ erro: 'Poltrona já ocupada — atualize a tela.' }); console.error('❌ [turismo]', err.message); res.status(500).json({ erro: 'Não consegui agora.' }); }
};
const b = (req) => req.body || {};
router.get('/sugestao-veiculos', r((req) => T.sugestaoVeiculos(supabase, req.tenantId, req.query.pessoas))); // T1.1
router.get('/geocode', r((req) => require('../services/fotoCartao').geocodificar(req.query.q))); // T1.1: origem/destino/paradas no mapa
router.get('/mapas', r((req) => T.listarMapas(supabase, req.tenantId)));
router.post('/mapas', r((req) => T.salvarMapa(supabase, req.tenantId, null, b(req))));
router.put('/mapas/:id', r((req) => T.salvarMapa(supabase, req.tenantId, req.params.id, b(req))));
router.get('/viagens', r((req) => T.listarViagens(supabase, req.tenantId, req.query || {})));
router.post('/viagens', r(async (req) => T.salvarViagem(supabase, req.tenantId, await quem(req), null, b(req))));
router.get('/viagens/:id', r((req) => T.detalhe(supabase, req.tenantId, req.params.id)));
router.put('/viagens/:id', r(async (req) => T.salvarViagem(supabase, req.tenantId, await quem(req), req.params.id, b(req))));
router.post('/viagens/:id/onibus', r((req) => T.salvarOnibus(supabase, req.tenantId, req.params.id, null, b(req))));
router.put('/onibus/:id', r((req) => T.salvarOnibus(supabase, req.tenantId, b(req).viagem_id, req.params.id, b(req))));
router.delete('/onibus/:id', r((req) => T.excluirOnibus(supabase, req.tenantId, req.params.id)));
router.post('/onibus/:id/bloquear', r((req) => T.bloquear(supabase, req.tenantId, req.params.id, b(req).poltrona, !!b(req).bloquear)));
router.get('/onibus/:id/sugestao', r((req) => T.sugestao(supabase, req.tenantId, req.params.id, req.query.n)));
router.post('/viagens/:id/reservas', r(async (req) => T.criarReserva(supabase, req.tenantId, await quem(req), req.params.id, b(req))));
router.post('/viagens/:id/distribuir', r((req) => T.distribuir(supabase, req.tenantId, req.params.id, b(req)))); // T1.2
router.post('/viagens/:id/importar', r(async (req) => T.importar(supabase, req.tenantId, await quem(req), req.params.id, b(req))));
router.put('/reservas/:id', r((req) => T.editarReserva(supabase, req.tenantId, req.params.id, b(req))));
router.delete('/reservas/:id', r((req) => T.excluirReserva(supabase, req.tenantId, req.params.id)));
router.post('/reservas/:id/passageiros', r((req) => T.adicionarPassageiro(supabase, req.tenantId, req.params.id, b(req))));
// T2: 🔗 link da reserva · 🪪 crachás · 📄 documentos do ônibus de terceiro
const TL = require('../services/turismoLink');
router.post('/reservas/:id/link', r((req) => TL.gerarLink(supabase, req.tenantId, req.params.id, { renovar: !!b(req).renovar })));
router.post('/reservas/:id/link/desativar', r((req) => TL.desativarLink(supabase, req.tenantId, req.params.id)));
router.get('/viagens/:id/crachas', r((req) => TL.crachas(supabase, req.tenantId, req.params.id)));
router.post('/viagens/:id/crachas/impressos', r((req) => TL.marcarImpressos(supabase, req.tenantId, req.params.id, b(req).ids)));
router.post('/onibus/:id/documentos', r((req) => TL.anexarDocumento(supabase, req.tenantId, req.params.id, b(req))));
router.delete('/onibus/:id/documentos/:doc', r((req) => TL.removerDocumento(supabase, req.tenantId, req.params.id, req.params.doc)));
router.get('/onibus/:id/documentos/:doc', r((req) => TL.linkDocumento(supabase, req.tenantId, req.params.id, req.params.doc)));
// T4: 🤝 convidar / remover a empresa de ônibus parceira · 📄 relação de passageiros da ANTT
const TP = require('../services/turismoParceria');
router.post('/onibus/:id/parceria', r(async (req) => TP.convidar(supabase, req.tenantId, await quem(req), req.params.id, b(req))));
router.post('/onibus/:id/parceria/remover', r((req) => TP.remover(supabase, req.tenantId, req.params.id)));
router.get('/viagens/:id/relacao', r((req) => TP.relacaoAgencia(supabase, req.tenantId, req.params.id, req.query.onibus || null)));
// T3: 🚦 Modo Embarque — quadro por ponto, marcar (✔ ✖ ↔ / QR do crachá), histórico do passageiro
const TE = require('../services/turismoEmbarque');
router.get('/viagens/:id/embarque', r((req) => TE.quadro(supabase, req.tenantId, req.params.id, { trecho: req.query.trecho, onibus_id: req.query.onibus || null })));
router.post('/viagens/:id/embarque', r(async (req) => TE.marcar(supabase, req.tenantId, await quem(req), req.params.id, b(req))));
router.get('/viagens/:id/embarque/passageiros/:pid', r((req) => TE.historico(supabase, req.tenantId, req.params.id, req.params.pid)));
// T2.1: 🪪 ler a CNH do passageiro (módulo adicional "Leitura de documentos") · 📷 foto do passageiro pela equipe
router.post('/ler-cnh', require('../middleware/exigirModulo').exigirModulo('leitura_documentos'), async (req, res) => {
  try {
    const t = (await supabase.from('tenants').select('*').eq('id', req.tenantId)).data?.[0] || { id: req.tenantId };
    const x = await require('../services/leituraCnh').ler(supabase, t, b(req));
    if (x.erro) return res.status(x.status || 400).json(x);
    res.json(x);
  } catch (e) { console.error('ERR turismo ler-cnh', e.message); res.status(500).json({ erro: 'Não consegui ler a CNH agora.' }); }
});
router.post('/passageiros/:id/foto', r((req) => TL.fotoInterna(supabase, req.tenantId, req.params.id, b(req))));
router.get('/passageiros/:id/foto', r((req) => TL.fotoUrl(supabase, req.tenantId, req.params.id)));
router.put('/passageiros/:id', r((req) => T.salvarPassageiro(supabase, req.tenantId, req.params.id, b(req))));
router.delete('/passageiros/:id', r((req) => T.excluirPassageiro(supabase, req.tenantId, req.params.id)));
router.post('/passageiros/:id/mover', r((req) => T.mover(supabase, req.tenantId, req.params.id, b(req))));
module.exports = router;
