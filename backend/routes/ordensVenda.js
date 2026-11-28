// routes/ordensVenda.js
const express = require('express');
const router = express.Router();
const { DB } = require('../db');
const { exigirPerfil, PERFIS } = require('../middleware/exigirPerfil'); // Q5
const { fornecedorDoTenant } = require('../services/fornecedoresVisiveis'); // fornecedores locais do tenant + globais
const tenantMiddleware = require('../middleware/tenantMiddleware');
const { enviarEmailCotacao } = require('../services/emailService');

// ─── GET /api/ordens-venda ──────────────────────────────────
router.get('/', tenantMiddleware, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const origem_os_id = req.query.origem_os_id;
    const usuario = await DB.selectOne('usuarios', { id: req.userId }, tenantId);
    const perfil = usuario?.perfil;

    // 🔥 CONSTRÓI O FILTRO CONFORME O PERFIL
    let filtro = { tenant_id: tenantId };

    // Se tiver origem_os_id, adiciona ao filtro
    if (origem_os_id) {
      filtro.origem_os_id = origem_os_id;
    }

    // Se for fornecedor, filtra apenas as OVs onde ele é o fornecedor
    if (perfil === 'fornecedor') {
      const fornecedor = await DB.selectOne('fornecedores', { 
        tenant_id: tenantId,
        email: usuario.email
      });
      if (fornecedor) {
        filtro.fornecedor_id = fornecedor.id;
      } else {
        return res.json([]);
      }
    }

    // Busca as OVs com o filtro definido
    const ordens = await DB.select('ordens_venda', filtro, tenantId);

    // 🔥 ENRIQUECER COM ITENS (para mostrar a contagem)
    const ordensComItens = await Promise.all(ordens.map(async (ov) => {
      // Buscar itens da OV
      const itens = await DB.select('ordem_venda_itens', { ordem_venda_id: ov.id }, tenantId);
      // M4.3-ao: ordem de criação (id) é a ordem da OC. Sem `.sort()`, o
      // Postgres devolve ordem arbitrária que MUDA depois de UPDATEs —
      // o operador perde a referência "item 5 da OC".
      (itens || []).sort((a, b) => Number(a.id) - Number(b.id));

      // Buscar fornecedor
      const fornecedor = await fornecedorDoTenant(DB, tenantId, ov.fornecedor_id);
      const cotacao = await DB.selectOne('cotacoes', { id: ov.cotacao_id }, tenantId);

      // M4.3-ai: contadores por categoria de item (para o badge secundário
      // no card da OV). Cada item cai em UMA categoria, por prioridade.
      const contadores = (itens || []).reduce((acc, i) => {
        const qtd = Number(i.quantidade || 0);
        const receb = Number(i.quantidade_recebida || 0);
        if (i.status_quarentena === 'nao_conforme') acc.nc++;
        else if (i.status_quarentena === 'rejeitado' || i.status_quarentena === 'quarentena') acc.quarentena++;
        else if (receb >= qtd && qtd > 0) acc.recebido++;
        else if (i.miro_por && i.migo_por && i.status_quarentena === 'aprovado') acc.pronto++;
        else if (i.miro_por) acc.aguardando_contagem++;
        else acc.aguardando_fiscal++;
        return acc;
      }, { nc: 0, quarentena: 0, recebido: 0, pronto: 0, aguardando_contagem: 0, aguardando_fiscal: 0 });

      return {
        ...ov,
        fornecedor_nome: fornecedor?.nome || 'Fornecedor não identificado',
        cotacao_numero: cotacao?.numero || null,
        itens: itens || [], // 🔥 Adicionar os itens!
        contadores, // M4.3-ai: badge secundário no card
      };
    }));

    res.json(ordensComItens);
  } catch (err) {
    console.error('❌ Erro ao listar OVs:', err.message);
    res.status(500).json({ erro: err.message });
  }
});

// ─── GET /api/ordens-venda/:id ──────────────────────────────
router.get('/:id', tenantMiddleware, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const ovId = req.params.id;
    const usuario = await DB.selectOne('usuarios', { id: req.userId }, tenantId);
    const perfil = usuario?.perfil;

    // Buscar a OV
    const ov = await DB.selectOne('ordens_venda', { id: ovId }, tenantId);
    if (!ov) {
      return res.status(404).json({ erro: 'Ordem de venda não encontrada' });
    }

    // 🔥 SE FOR FORNECEDOR, VERIFICA SE A OV É DELE
    if (perfil === 'fornecedor') {
      const fornecedor = await DB.selectOne('fornecedores', { 
        tenant_id: tenantId,
        email: usuario.email
      });
      if (!fornecedor || ov.fornecedor_id !== fornecedor.id) {
        return res.status(403).json({ erro: 'Acesso negado: esta OV não pertence a você' });
      }
    }

    // Buscar fornecedor
    const fornecedorData = await fornecedorDoTenant(DB, tenantId, ov.fornecedor_id);
    const fornecedor_nome = fornecedorData?.nome || 'Fornecedor não identificado';
    const fornecedor_email = fornecedorData?.email || fornecedorData?.email_contato || null;

    // Buscar cotação
    const cotacao = await DB.selectOne('cotacoes', { id: ov.cotacao_id }, tenantId);
    const cotacao_numero = cotacao?.numero || null;

    // Buscar itens
    const itens = await DB.select('ordem_venda_itens', { ordem_venda_id: ovId }, tenantId);
    // M4.3-ao: ordem de criação (id) é a ordem da OC. Sem `.sort()`, o
    // Postgres devolve ordem arbitrária que MUDA depois de UPDATEs —
    // o operador perde a referência "item N da OC".
    (itens || []).sort((a, b) => Number(a.id) - Number(b.id));

    // Buscar quem criou e aprovou
    const criador = await DB.selectOne('usuarios', { id: ov.criado_por }, tenantId);
    const aprovador = await DB.selectOne('usuarios', { id: ov.aprovado_por }, tenantId);

    res.json({
      ...ov,
      fornecedor_nome,
      fornecedor_email,
      cotacao_numero,
      criado_por_nome: criador?.nome || 'Usuário não identificado',
      aprovado_por_nome: aprovador?.nome || 'Não aprovado',
      itens
    });
  } catch (err) {
    console.error('❌ Erro ao buscar OV:', err.message);
    res.status(500).json({ erro: err.message });
  }
});

// ─── Q7b: POST /api/ordens-venda/:id/cancelar { motivo } ─────
// Sem nada recebido → OC cancelada. Com entrega parcial → cancela só o saldo que falta (o recebido fica) e a OC fecha.
// Recebimento em andamento (NF lançada / contagem sem entrada) → 409. Fornecedor avisado por e-mail se a OC já tinha sido aprovada.
router.post('/:id/cancelar', tenantMiddleware, exigirPerfil(PERFIS.compras, 'cancelar ordens de compra'), async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const motivo = String(req.body?.motivo || '').trim();
    if (motivo.length < 10) return res.status(400).json({ erro: 'Informe o motivo do cancelamento (mín. 10 caracteres)' });
    const ov = await DB.selectOne('ordens_venda', { id: req.params.id }, tenantId);
    if (!ov) return res.status(404).json({ erro: 'Ordem de compra não encontrada' });
    if (ov.cancelada_em || ['cancelada', 'rejeitada', 'recebido', 'faturada'].includes(ov.status)) {
      return res.status(409).json({ erro: `A ${ov.numero} está "${ov.cancelada_em ? 'cancelada' : ov.status}" — não pode ser cancelada` });
    }
    const RecOV = require('../services/recebimentoOV');
    const itens = await DB.select('ordem_venda_itens', { ordem_venda_id: ov.id, tenant_id: tenantId }, tenantId);
    const emAndamento = itens.filter((i) => RecOV.pendenteDe(i) > 0 && (i.numero_nota_fiscal || i.quantidade_recebida_fisica != null || i.status_contagem));
    if (emAndamento.length) {
      return res.status(409).json({ erro: `Recebimento em andamento (${emAndamento.map((i) => i.nome_item).join(', ')}): termine ou desfaça a conferência da NF antes de cancelar` });
    }
    const recebeuAlgo = itens.some((i) => (parseFloat(i.quantidade_recebida) || 0) > 0);
    const cancelados = [];
    for (const i of itens) {
      const falta = RecOV.pendenteDe(i);
      if (falta <= 1e-9) continue;
      await DB.update('ordem_venda_itens', i.id, { quantidade_cancelada: Math.round(((parseFloat(i.quantidade_cancelada) || 0) + falta) * 10000) / 10000 }, tenantId);
      cancelados.push(`${falta} ${i.nome_item}`);
    }
    const u = await DB.selectOne('usuarios', { id: req.userId }, tenantId).catch(() => null);
    const agora = new Date().toISOString();
    await DB.update('ordens_venda', ov.id, { status: recebeuAlgo ? 'recebido' : 'cancelada', status_recebimento: recebeuAlgo ? 'recebido' : ov.status_recebimento || null,
      cancelada_em: agora, cancelada_por: req.userId || null, cancelada_por_nome: u?.nome || null, motivo_cancelamento: motivo, atualizado_em: new Date() }, tenantId);
    // fornecedor só fica sabendo se a OC já tinha sido aprovada (o pedido chegou até ele)
    let avisado = false;
    if (['aprovada', 'parcial_recebido'].includes(ov.status) || ov.aprovada_em) {
      try {
        const f = await fornecedorDoTenant(DB, tenantId, ov.fornecedor_id);
        const email = f?.email || f?.email_contato || null;
        if (email) {
          const { enviarEmailCotacao } = require('../services/emailService');
          const tenant = await DB.selectOne('tenants', { id: tenantId }).catch(() => null);
          await enviarEmailCotacao(email, `Ordem de compra ${ov.numero} ${recebeuAlgo ? '— saldo cancelado' : 'cancelada'}`,
            `<h2>${recebeuAlgo ? 'Saldo cancelado' : 'Ordem de compra cancelada'} — ${ov.numero}</h2><p>${tenant?.nome || 'O cliente'} ${recebeuAlgo ? 'cancelou o que falta entregar desta ordem de compra' : 'cancelou esta ordem de compra'}.</p>`
            + `<p><b>Itens que não devem mais ser entregues:</b></p><ul>${cancelados.map((c) => `<li>${c}</li>`).join('')}</ul><p><b>Motivo:</b> ${motivo.replace(/</g, '&lt;')}</p>`);
          avisado = true;
        }
      } catch (e) { console.warn('⚠️ [OC] e-mail de cancelamento:', e.message); }
    }
    res.json({ ok: true, status: recebeuAlgo ? 'recebido' : 'cancelada', cancelados, fornecedor_avisado: avisado,
      mensagem: `${ov.numero} ${recebeuAlgo ? `encerrada — saldo cancelado: ${cancelados.join(', ')}` : 'cancelada'}${avisado ? '. Fornecedor avisado por e-mail.' : ''}` });
  } catch (err) {
    if (/quantidade_cancelada|cancelada_em|motivo_cancelamento/.test(err.message)) return res.status(409).json({ erro: 'Rode a migration 134 antes (cancelar OC)' });
    console.error('❌ [OC] cancelar:', err.message);
    res.status(500).json({ erro: 'Erro ao cancelar a ordem de compra' });
  }
});

// ─── PUT /api/ordens-venda/:id/status ──────────────────────
// Q5: caminho da OC — de onde para onde a situação pode ir por esta rota (recebimento/cancelamento têm rota própria)
const TRANSICOES_OC = { pendente: ['aprovada', 'rejeitada'], rejeitada: ['pendente'], aprovada: ['faturada'], parcial_recebido: ['faturada'], recebido: ['faturada'], faturada: [] };
router.put('/:id/status', tenantMiddleware, exigirPerfil(PERFIS.compras, 'aprovar, rejeitar ou faturar ordens de compra'), async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const ovId = req.params.id;
    const { status } = req.body;
    const usuario = await DB.selectOne('usuarios', { id: req.userId }, tenantId);
    const perfil = usuario?.perfil;

    const allowed = ['pendente', 'aprovada', 'rejeitada', 'faturada'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ erro: 'Status inválido' });
    }

    const ov = await DB.selectOne('ordens_venda', { id: ovId }, tenantId);
    if (!ov) {
      return res.status(404).json({ erro: 'Ordem de venda não encontrada' });
    }

    // 🔥 SE FOR FORNECEDOR, VERIFICA SE A OV É DELE
    if (perfil === 'fornecedor') {
      const fornecedor = await DB.selectOne('fornecedores', { 
        tenant_id: tenantId,
        email: usuario.email
      });
      if (!fornecedor || ov.fornecedor_id !== fornecedor.id) {
        return res.status(403).json({ erro: 'Acesso negado' });
      }
    }

    // Q5: sem voltar situação nem reenviar a aprovação (antes dava para "aprovar" de novo uma OC recebida e o fornecedor recebia outro e-mail)
    const atual = ov.status || 'pendente';
    if (atual === status) return res.status(409).json({ erro: `A ordem de compra já está ${status}` });
    const destinos = TRANSICOES_OC[atual];
    if (!destinos || !destinos.includes(status)) {
      return res.status(409).json({ erro: `A ordem de compra está "${atual}" — não pode ir para "${status}" por aqui` });
    }

    // Buscar fornecedor para e-mail
    const fornecedorData = await fornecedorDoTenant(DB, tenantId, ov.fornecedor_id);
    const fornecedor_email = fornecedorData?.email || fornecedorData?.email_contato || null;

    // Atualizar status
    await DB.update('ordens_venda', ovId, {
      status,
      atualizado_em: new Date(),
      aprovado_por: req.userId
    }, tenantId);
    // Q7: ⏱ o lead time aprendido conta da aprovação (quando o fornecedor recebe o pedido); sem a migration 133 só não grava
    if (status === 'aprovada') { try { await DB.update('ordens_venda', ovId, { aprovada_em: new Date().toISOString() }, tenantId); } catch (_) { /* sem a 133 */ } }

    // Se status for 'aprovada' e fornecedor tem email, enviar notificação
    if (status === 'aprovada' && fornecedor_email) {
      try {
        // Q1: era DB.raw — o fallback só filtra por tenant e o e-mail ao fornecedor listava itens (e preços) de TODAS as OVs da empresa
        const itens = await DB.select('ordem_venda_itens', { ordem_venda_id: ovId, tenant_id: tenantId }, tenantId);

        const numeroOV = ov.numero;
        const valorTotal = parseFloat(ov.valor_total).toFixed(2);
        const prazo = ov.prazo_entrega;

        const listaItens = itens.map(i => 
          `<li>${i.nome_item} - Qtd: ${i.quantidade} - R$ ${parseFloat(i.valor_unitario).toFixed(2)} - Total: R$ ${parseFloat(i.valor_total).toFixed(2)}</li>`
        ).join('');

        const assunto = `Ordem de Venda Aprovada - ${numeroOV}`;
        const corpo = `
          <h2>Ordem de Venda Aprovada</h2>
          <p>Prezado(a) ${fornecedorData?.nome || 'Fornecedor'},</p>
          <p>A ordem de venda <strong>${numeroOV}</strong> foi aprovada.</p>
          <p>Itens:</p>
          <ul>${listaItens}</ul>
          <p><strong>Valor Total:</strong> R$ ${valorTotal}</p>
          <p><strong>Prazo:</strong> ${prazo} dias</p>
          <p>Favor iniciar a execução da ordem.</p>
          <hr>
          <p><small>Esta é uma mensagem automática. Não responda este e-mail.</small></p>
        `;

        await enviarEmailCotacao(fornecedor_email, assunto, corpo);
        console.log(`✅ E-mail de OV aprovada enviado para ${fornecedor_email}`);
      } catch (err) {
        console.error('❌ Erro ao enviar e-mail de aprovação:', err.message);
      }
    }

    res.json({ ok: true, status });
  } catch (err) {
    console.error('❌ Erro ao atualizar status:', err.message);
    res.status(500).json({ erro: err.message });
  }
});

module.exports = router;