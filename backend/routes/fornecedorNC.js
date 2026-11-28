// routes/fornecedorNC.js
//
// M4 — Não Conformidades expostas ao fornecedor logado. Só o que diz
// respeito a ele: NCs com `fornecedor_id === req.fornecedorId`. Sem
// vazar dados internos (5 porquês, custos, plano de ação da qualidade).
//
// O fornecedor pode:
//   • Listar NCs dele
//   • Ver detalhe (com eventos visíveis)
//   • Responder (mensagem na thread)
//   • Anexar evidência
//   • Marcar tratativa: aceitar / contestar / resolver

const express = require('express');
const router = express.Router();
const { DB, supabase } = require('../db');
const fornecedorMiddleware = require('../middleware/fornecedorMiddleware');
const NCF = require('../services/ncFornecedor'); // Q4: 🔔 ao comprador

// Q4: NC que o fornecedor ainda não recebeu (nao_enviado) é invisível também para mensagem/anexo — e NC encerrada não recebe mais nada
function travaPortal(nc, res) {
  if (['resolvida', 'cancelada'].includes(nc.status)) { res.status(409).json({ erro: 'NC já encerrada — não aceita mais mensagens nem anexos' }); return true; }
  if (!STATUS_VISIVEIS.includes(nc.fornecedor_tratativa_status)) { res.status(404).json({ erro: 'NC não encontrada' }); return true; }
  return false;
}

const BUCKET_NC_EVIDENCIAS = 'nfe-xmls'; // reusa o mesmo bucket (ou cria 'nc-evidencias')

// M4.4-etapa-9d: whitelist canônica (módulo próprio — evita require circular)
const { STATUS_VISIVEIS_FORNECEDOR: STATUS_VISIVEIS } = require('../constants/fornecedorStatus');

// ─────────────────────────────────────────────────────────────────────────
// GET /api/fornecedor/nao-conformidades
// ─────────────────────────────────────────────────────────────────────────
router.get('/', fornecedorMiddleware, async (req, res) => {
  try {
    // FIX M4.3: whitelist de status visíveis ao fornecedor. Antes, o
    // filtro era só por `fornecedor_id` — uma NC recém-criada no
    // recebimento (status 'nao_enviado') já aparecia no portal do
    // fornecedor, mesmo sem o comprador ter decidido enviar.
    //
    // Whitelist positiva (não "!= nao_enviado") pra cobrir casos onde
    // o status venha null por dado legado — null também fica invisível.
    // M4.4-etapa-9d: whitelist centralizada (ver constante no topo)
    // M4.4-etapa-9h: incluir NCs ENCERRADAS (status interno `resolvida`
    // ou `cancelada`) quando `?incluir_concluidas=true`. Sem a flag, o
    // comportamento é o de antes (só em tratativa).
    const incluirConcluidas = req.query.incluir_concluidas === 'true';
    const STATUS_INTERNOS_CONCLUIDOS = ['resolvida', 'cancelada'];
    const todas = await DB.select('nao_conformidades', {}, null);
    const minhas = todas.filter(nc => {
      if (String(nc.fornecedor_id) !== String(req.fornecedorId)) return false;
      if (STATUS_VISIVEIS.includes(nc.fornecedor_tratativa_status)) return true;
      if (incluirConcluidas && STATUS_INTERNOS_CONCLUIDOS.includes(nc.status)) return true;
      return false;
    });

    if (minhas.length === 0) return res.json({ ncs: [] });

    // Enriquece com número da OC
    const ovIds = [...new Set(minhas.map(nc => nc.ordem_venda_id).filter(Boolean))];
    const todasOv = await DB.select('ordens_venda', {}, null);
    const ovPorId = {};
    todasOv.filter(ov => ovIds.includes(ov.id)).forEach(ov => { ovPorId[ov.id] = ov; });

    // M4.4-etapa-9i: enriquece com nome do tenant (cliente que abriu a NC).
    // Busca SÓ os tenants que aparecem nas NCs retornadas — o custo
    // escala com o tamanho da tela, não com o tamanho do SaaS.
    const tenantIdsUnicos = [...new Set(minhas.map(nc => nc.tenant_id).filter(Boolean))];
    const todosTenants = await DB.select('tenants', {}, null).catch(() => []);
    const nomeTenantPorId = {};
    for (const t of todosTenants) {
      // Filtra em JS (wrapper não suporta IN confiável — padrão do projeto)
      if (tenantIdsUnicos.some(id => String(id) === String(t.id))) {
        nomeTenantPorId[String(t.id)] = t.nome || null;
      }
    }

    const ncs = minhas.map(nc => ({
      id: nc.id,
      numero_nc: nc.numero_nc,
      origem: nc.origem,
      descricao_problema: nc.descricao_problema,
      motivo_recusa: nc.motivo_recusa,
      quantidade: nc.quantidade,
      unidade_medida: nc.unidade_medida,
      numero_nota_fiscal: nc.numero_nota_fiscal,
      numero_pedido: nc.numero_pedido,
      ordem_venda_id: nc.ordem_venda_id,
      status: nc.status,
      disposicao: nc.disposicao,
      fornecedor_tratativa_status: nc.fornecedor_tratativa_status,
      fornecedor_ciente_em: nc.fornecedor_ciente_em,
      criado_em: nc.criado_em,
      // M4.4-etapa-9h: flag derivada (o frontend usa pra separar as abas)
      _concluida: ['resolvida', 'cancelada'].includes(nc.status),
      // M4.4-etapa-9i: nome do cliente (tenant)
      tenant_nome: nomeTenantPorId[String(nc.tenant_id)] || null,
    })).sort((a, b) => new Date(b.criado_em || 0) - new Date(a.criado_em || 0));

    res.json({ ncs });
  } catch (err) {
    console.error('❌ Erro em /fornecedor/nao-conformidades:', err.message);
    res.status(500).json({ erro: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────
// GET /api/fornecedor/nao-conformidades/:ncId
// ─────────────────────────────────────────────────────────────────────────
router.get('/:ncId', fornecedorMiddleware, async (req, res) => {
  try {
    const ncId = parseInt(req.params.ncId, 10);
    if (!ncId) return res.status(400).json({ erro: 'ID inválido' });

    const nc = await DB.selectOne('nao_conformidades', { id: ncId }, null);
    // M4.4-etapa-9: log de diagnóstico (temporário)
    console.log('[GET /:ncId]', {
      ncId,
      req_fornecedorId: req.fornecedorId,
      nc_fornecedor_id: nc?.fornecedor_id,
      nc_status: nc?.fornecedor_tratativa_status,
    });
    if (!nc) return res.status(404).json({ erro: 'NC não encontrada' });
    if (String(nc.fornecedor_id) !== String(req.fornecedorId)) {
      return res.status(403).json({ erro: 'Acesso negado a esta NC' });
    }
    // FIX M4.3: NC ainda 'nao_enviado' é invisível ao fornecedor. Devolve
    // 404 (não 403) pra não vazar existência — o fornecedor não deve nem
    // saber que essa NC existe ainda.
    // M4.4-etapa-9d: whitelist centralizada
    // M4.4-etapa-9h: também deixa ver NC ENCERRADA (histórico/auditoria).
    // Quando o comprador valida/cancela, `fornecedor_tratativa_status`
    // vira null — a NC ainda deve ser acessível pro fornecedor pelo id.
    const statusInternoConcluido = ['resolvida', 'cancelada'].includes(nc.status);
    if (!STATUS_VISIVEIS.includes(nc.fornecedor_tratativa_status) && !statusInternoConcluido) {
      return res.status(404).json({ erro: 'NC não encontrada' });
    }

    // M4.2: marca "visualizado" na primeira leitura do fornecedor.
    // FIX M4.3: só a partir de 'enviado'. Antes, o guard incluía
    // 'nao_enviado' — o que contradizia o novo gate de visibilidade
    // (se está invisível, não deveria chegar aqui).
    const precisaMarcarVisualizado =
      !nc.fornecedor_ciente_em
      && nc.fornecedor_tratativa_status === 'enviado';

    if (precisaMarcarVisualizado) {
      const fornUser = req.userId
        ? await DB.selectOne('fornecedor_usuarios', { id: req.userId }, null)
        : null;
      const forn = await DB.selectOne('fornecedores', { id: req.fornecedorId }, null);

      const novoStatus = 'visualizado';

      await DB.update('nao_conformidades', ncId, {
        fornecedor_ciente_em: new Date().toISOString(),
        fornecedor_ciente_por_nome: fornUser?.nome || forn?.nome || 'Fornecedor',
        fornecedor_tratativa_status: novoStatus,
        atualizado_em: new Date().toISOString(),
      }, nc.tenant_id);

      // Evento interno (não visível ao fornecedor — é histórico interno)
      await DB.insert('nao_conformidade_eventos', {
        tenant_id: nc.tenant_id,
        nc_id: ncId,
        tipo: 'fornecedor_visualizou',
        descricao: `Fornecedor abriu a NC (${fornUser?.nome || forn?.nome || 'Fornecedor'})`,
        dados: { nome: fornUser?.nome || forn?.nome || null },
        criado_por: req.userId || null,
        criado_por_nome: fornUser?.nome || forn?.nome || 'Fornecedor',
        visivel_fornecedor: false,
        autor_tipo: 'fornecedor',
      }, nc.tenant_id);
    }

    // Eventos visíveis pro fornecedor
    const todosEventos = await DB.select('nao_conformidade_eventos', { nc_id: ncId, tenant_id: nc.tenant_id }, nc.tenant_id);
    const eventosVisiveis = todosEventos
      .filter(ev => ev.visivel_fornecedor === true)
      .sort((a, b) => new Date(a.criado_em || 0) - new Date(b.criado_em || 0));

    // Anexos que o comprador deixou visíveis (por enquanto, todos os da NC)
    const anexos = await DB.select('nao_conformidade_anexos', { nc_id: ncId, tenant_id: nc.tenant_id }, nc.tenant_id);

    // FIX M4.2: reler o nc do banco — o objeto em memória foi carregado
    // ANTES do UPDATE de "visualizado", então o `res.json` devolveria o
    // status antigo. Sem isso, o fornecedor não vê a transição de estado
    // até dar F5 (parece que "nada mudou" na UI dele).
    const ncFinal = await DB.selectOne('nao_conformidades', { id: ncId }, null);
    if (ncFinal) Object.assign(nc, ncFinal);

    // Número da OC
    const ov = nc.ordem_venda_id
      ? await DB.selectOne('ordens_venda', { id: nc.ordem_venda_id }, nc.tenant_id)
      : null;

    // M4.4-etapa-9i: nome do cliente (tenant) pro header do modal
    const tenant = await DB.selectOne('tenants', { id: nc.tenant_id }, null).catch(() => null);

    // M4.5: contato do cliente + comprador pro portal do fornecedor.
    // Respeita as policies do tenant (comunicacao_*_policy), com default
    // 'empresa' — igual o NCService faz pros emails.
    const comprador = nc.inspetor_id
      ? await DB.selectOne('usuarios', { id: nc.inspetor_id }, nc.tenant_id).catch(() => null)
      : null;

    const usarEmpresaNome = (tenant?.comunicacao_nome_policy || 'empresa') === 'empresa';
    const usarEmpresaTel = (tenant?.comunicacao_telefone_policy || 'empresa') === 'empresa';
    const usarEmpresaMail = (tenant?.comunicacao_email_policy || 'empresa') === 'empresa';

    const contato = {
      // Sempre manda os dois: a empresa (nome + cnpj) e o comprador (nome,
      // email, telefone). O fornecedor vê tudo — quanto mais dados, melhor
      // pra ele saber com quem falar.
      empresa: tenant
        ? { nome: tenant.nome || null, cnpj: tenant.cnpj || null }
        : null,
      comprador: comprador
        ? {
            nome: comprador.nome || null,
            email: comprador.email || null,
            telefone: comprador.telefone || null,
          }
        : null,
      // Campos "principais" seguindo a policy (o front usa pra destacar)
      principal: {
        nome: usarEmpresaNome ? (tenant?.nome || null) : (comprador?.nome || null),
        telefone: usarEmpresaTel ? (tenant?.telefone || null) : (comprador?.telefone || null),
        email: usarEmpresaMail
          ? (tenant?.email_contato || tenant?.email_admin || null)
          : (comprador?.email || null),
      },
    };

    // M4.5: enriquece item (nome + SKU do catálogo) quando vinculado.
    // `item_nome_avulso`/`item_sku_avulso` já vêm direto do nc.
    let item_nome = null;
    let item_sku = null;
    if (nc.item_catalogo_id) {
      try {
        const item = await DB.selectOne(
          "catalogo_itens",
          { id: nc.item_catalogo_id, tenant_id: nc.tenant_id },
          nc.tenant_id
        );
        item_nome = item?.nome || null;
        item_sku = item?.codigo || null;
      } catch (_) {}
    }
    // Fallback: se tem item_consumo_id mas não catálogo, pega de itens_consumo
    if (!item_nome && nc.item_consumo_id) {
      try {
        const ic = await DB.selectOne(
          "itens_consumo",
          { id: nc.item_consumo_id, tenant_id: nc.tenant_id },
          nc.tenant_id
        );
        item_nome = ic?.nome || null;
        item_sku = ic?.sku || null;
      } catch (_) {}
    }

    // M4.5: enriquece anexos com signed_url (mesmo padrão do comprador).
    // Sem isso, o fornecedor não vê as fotos (só o path do Storage).
    const { gerarSignedUrlsEmBatch } = require('../services/StorageNC');
    const pathsAnexos = (anexos || []).map(a => a.url).filter(Boolean);
    const mapaUrls = await gerarSignedUrlsEmBatch(pathsAnexos);
    const anexosEnriquecidos = (anexos || []).map(a => ({
      ...a,
      signed_url: mapaUrls[a.url] || null,
    }));

    res.json({
      cabecalho: {
        id: nc.id,
        numero_nc: nc.numero_nc,
        origem: nc.origem,
        status: nc.status,
        disposicao: nc.disposicao,
        fornecedor_tratativa_status: nc.fornecedor_tratativa_status,
        fornecedor_ciente_em: nc.fornecedor_ciente_em,
        // FIX M4.2: expor quem visualizou (nome do usuário do fornecedor).
        // Sem isso, o frontend mostra "visualizada por —" em vez do nome.
        fornecedor_ciente_por_nome: nc.fornecedor_ciente_por_nome || null,
        criado_em: nc.criado_em,
        numero_nota_fiscal: nc.numero_nota_fiscal,
        numero_pedido: nc.numero_pedido,
        ordem_venda_numero: ov?.numero || null,
        quantidade: nc.quantidade,
        unidade_medida: nc.unidade_medida,
        lote: nc.lote,
        numero_serie: nc.numero_serie,
        validade: nc.validade,
        // M4.4-etapa-9i: cliente que abriu a NC
        tenant_nome: tenant?.nome || null,
        // M4.4-etapa-10d: rodada atual da tratativa. O modal do fornecedor
        // usa pra decidir se ainda pode reenviar (limite = 5) e pra exibir
        // o aviso de limite atingido. Sem isso, `Number(undefined) < 5`
        // dá false e o botão Reenviar some.
        rodada: nc.rodada ?? 1,
        // M4.5: campos extras pro PDF e pra rastreabilidade do fornecedor.
        item_nome: item_nome,
        item_sku: item_sku,
        item_nome_avulso: nc.item_nome_avulso,
        item_sku_avulso: nc.item_sku_avulso,
        item_fora_catalogo: nc.item_fora_catalogo,
        acao_imediata: nc.acao_imediata,
        data_ocorrencia: nc.data_ocorrencia,
        criado_por_nome: nc.criado_por_nome,
        fornecedor_id: nc.fornecedor_id,
      },
      descricao_problema: nc.descricao_problema,
      motivo_recusa: nc.motivo_recusa,
      eventos: eventosVisiveis,
      anexos: anexosEnriquecidos,
      // M4.5: tenant estruturado pro cabeçalho do PDF.
      tenant: tenant
        ? { nome: tenant.nome || null, cnpj: tenant.cnpj || null }
        : null,
      // M4.5: contato do cliente + comprador pro portal do fornecedor.
      contato,
    });
  } catch (err) {
    console.error('❌ Erro em /fornecedor/nao-conformidades/:id:', err.message);
    res.status(500).json({ erro: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────
// POST /api/fornecedor/nao-conformidades/:ncId/mensagem
// Body: { descricao }
// ─────────────────────────────────────────────────────────────────────────
router.post('/:ncId/mensagem', fornecedorMiddleware, async (req, res) => {
  try {
    const ncId = parseInt(req.params.ncId, 10);
    const { descricao } = req.body;
    if (!descricao || !descricao.trim()) {
      return res.status(400).json({ erro: 'descricao é obrigatória' });
    }

    const nc = await DB.selectOne('nao_conformidades', { id: ncId }, null);
    if (!nc) return res.status(404).json({ erro: 'NC não encontrada' });
    if (String(nc.fornecedor_id) !== String(req.fornecedorId)) {
      return res.status(403).json({ erro: 'Acesso negado' });
    }
    if (travaPortal(nc, res)) return; // Q4

    const forn = await DB.selectOne('fornecedores', { id: req.fornecedorId }, null);
    const fornUser = req.userId
      ? await DB.selectOne('fornecedor_usuarios', { id: req.userId }, null)
      : null;

    const evento = await DB.insert('nao_conformidade_eventos', {
      tenant_id: nc.tenant_id,
      nc_id: ncId,
      tipo: 'comentario',
      descricao: descricao.trim(),
      dados: null,
      criado_por: req.userId || null,
      criado_por_nome: fornUser?.nome || forn?.nome || 'Fornecedor',
      visivel_fornecedor: true,
      autor_tipo: 'fornecedor',
    }, nc.tenant_id);

    // Notifica o comprador (best-effort)
    try {
      const comprador = nc.inspetor_id
        ? await DB.selectOne('usuarios', { id: nc.inspetor_id }, nc.tenant_id)
        : null;
      if (comprador?.email) {
        const { enviarEmailCotacao } = require('../services/emailService');
        const baseUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
        const corpo = `
          <h2>Resposta do fornecedor na NC ${nc.numero_nc}</h2>
          <p><strong>${forn?.nome || 'Fornecedor'}</strong> respondeu:</p>
          <blockquote style="border-left:3px solid #3b82f6;padding-left:12px;color:#555;">
            ${descricao.trim()}
          </blockquote>
          <p>Abra o QuotaFlow → Não Conformidades para ver a thread completa:</p>
          <p><a href="${baseUrl}/#dashboard">Abrir QuotaFlow</a></p>
          <hr/>
          <p><small>Mensagem automática do QuotaFlow.</small></p>
        `;
        await enviarEmailCotacao(comprador.email, `NC ${nc.numero_nc} — resposta do fornecedor`, corpo);
      }
    } catch (mailErr) {
      console.warn('⚠ Falha ao notificar comprador:', mailErr.message);
    }

    await NCF.avisarComprador(nc.tenant_id, nc, { titulo: `💬 ${nc.numero_nc || 'NC'}: mensagem do fornecedor`, texto: `${forn?.nome || 'Fornecedor'}: ${descricao.trim().slice(0, 120)}`, chave: `nc:${nc.id}:msg` }, null); // Q4

    res.status(201).json({ ok: true, evento });
  } catch (err) {
    console.error('❌ Erro em /mensagem:', err.message);
    res.status(500).json({ erro: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────
// POST /api/fornecedor/nao-conformidades/:ncId/anexo
// Body: multipart — campo "arquivo"
// ─────────────────────────────────────────────────────────────────────────
router.post('/:ncId/anexo', fornecedorMiddleware, async (req, res) => {
  try {
    const ncId = parseInt(req.params.ncId, 10);
    const arquivo = req.files?.arquivo;
    if (!arquivo) return res.status(400).json({ erro: 'Arquivo é obrigatório' });
    if (arquivo.size > 8 * 1024 * 1024) {
      return res.status(400).json({ erro: 'Arquivo maior que 8MB.' });
    }
    // M4.2: aceita múltiplos tipos além de imagem — evidência técnica
    // (laudo, medição, planilha) também é útil pra tratativa.
    const tiposPermitidos = [
      'image/jpeg', 'image/png', 'image/webp', 'image/gif',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'text/plain', 'text/csv',
    ];
    if (arquivo.mimetype && !tiposPermitidos.includes(arquivo.mimetype)) {
      return res.status(400).json({
        erro: `Tipo de arquivo não aceito (${arquivo.mimetype}). Use imagens, PDF, Word, Excel, PowerPoint, TXT ou CSV.`
      });
    }

    const nc = await DB.selectOne('nao_conformidades', { id: ncId }, null);
    if (!nc) return res.status(404).json({ erro: 'NC não encontrada' });
    if (String(nc.fornecedor_id) !== String(req.fornecedorId)) {
      return res.status(403).json({ erro: 'Acesso negado' });
    }
    if (travaPortal(nc, res)) return; // Q4

    // Upload pro Supabase Storage
    const path = `tenant-${nc.tenant_id}/nc-${ncId}/${Date.now()}-${arquivo.name}`;
    const { data: up, error: upErr } = await supabase.storage
      .from(BUCKET_NC_EVIDENCIAS)
      .upload(path, arquivo.data, { contentType: arquivo.mimetype, upsert: false });

    if (upErr) return res.status(500).json({ erro: `Falha upload: ${upErr.message}` });

    const { data: signed } = await supabase.storage
      .from(BUCKET_NC_EVIDENCIAS)
      .createSignedUrl(up.path, 60 * 60 * 24 * 365); // 1 ano

    const forn = await DB.selectOne('fornecedores', { id: req.fornecedorId }, null);
    const fornUser = req.userId
      ? await DB.selectOne('fornecedor_usuarios', { id: req.userId }, null)
      : null;

    const anexo = await DB.insert('nao_conformidade_anexos', {
      tenant_id: nc.tenant_id,
      nc_id: ncId,
      url: signed?.signedUrl || up.path,
      nome_arquivo: arquivo.name,
      mime_type: arquivo.mimetype,
      tamanho_bytes: arquivo.size,
      criado_por: req.userId || null,
      criado_por_nome: fornUser?.nome || forn?.nome || 'Fornecedor',
    }, nc.tenant_id);

    await DB.insert('nao_conformidade_eventos', {
      tenant_id: nc.tenant_id,
      nc_id: ncId,
      tipo: 'anexo_fornecedor',
      descricao: `Fornecedor anexou: ${arquivo.name}`,
      dados: { anexo_id: anexo.id },
      criado_por: req.userId || null,
      criado_por_nome: fornUser?.nome || forn?.nome || 'Fornecedor',
      visivel_fornecedor: true,
      autor_tipo: 'fornecedor',
    }, nc.tenant_id);

    res.status(201).json({ ok: true, anexo });
  } catch (err) {
    console.error('❌ Erro em /anexo:', err.message);
    res.status(500).json({ erro: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────
// PUT /api/fornecedor/nao-conformidades/:ncId/responder
// Body: { resposta: 'contestada' | 'resolvida_fornecedor', observacao?, tipo_resolucao? }
// (M4.4-etapa-9c: 'aceita' removido — fornecedor só contesta ou resolve)
// ─────────────────────────────────────────────────────────────────────────
router.put('/:ncId/responder', fornecedorMiddleware, async (req, res) => {
  try {
    const ncId = parseInt(req.params.ncId, 10);
    const { resposta, observacao, tipo_resolucao } = req.body;
    // M4.4-etapa-9c: 'aceita' removido — fornecedor só contesta ou resolve.
    // "Aceitar sem resolver" era estado limbo (idêntico a 'visualizado').
    const validas = ['contestada', 'resolvida_fornecedor'];
    if (!validas.includes(resposta)) {
      return res.status(400).json({ erro: `resposta deve ser: ${validas.join(', ')}` });
    }
    // M4.4-etapa-9: quando resolve, exige tipo_resolucao (das 7 opções).
    const tiposValidos = [
      'substituicao', 'ressarcimento', 'credito', 'reparo',
      'devolucao_estorno', 'aceite_com_ressalva', 'outro',
    ];
    if (resposta === 'resolvida_fornecedor' && !tiposValidos.includes(tipo_resolucao)) {
      return res.status(400).json({
        erro: `tipo_resolucao é obrigatório quando resolve. Use: ${tiposValidos.join(', ')}`,
      });
    }

    const nc = await DB.selectOne('nao_conformidades', { id: ncId }, null);
    if (!nc) return res.status(404).json({ erro: 'NC não encontrada' });
    if (String(nc.fornecedor_id) !== String(req.fornecedorId)) {
      return res.status(403).json({ erro: 'Acesso negado' });
    }
    if (['resolvida', 'cancelada'].includes(nc.status)) {
      return res.status(409).json({ erro: 'NC já encerrada — não aceita mais respostas' });
    }
    // M4.2: só pode responder se já visualizou (ou mais adiante).
    // Não faz sentido responder antes de enviar/visualizar.
    if (['nao_enviado'].includes(nc.fornecedor_tratativa_status) || !STATUS_VISIVEIS.includes(nc.fornecedor_tratativa_status)) {
      return res.status(404).json({ erro: 'NC não encontrada' });
    }
    // Q4: já respondeu — aguarde o comprador (resolvida/contestada só mudam pelo comprador ou na devolução)
    if (!['enviado', 'visualizado', 'devolvida'].includes(nc.fornecedor_tratativa_status)) {
      return res.status(409).json({ erro: 'Você já respondeu esta NC — aguarde a análise do comprador' });
    }

    const forn = await DB.selectOne('fornecedores', { id: req.fornecedorId }, null);
    const fornUser = req.userId
      ? await DB.selectOne('fornecedor_usuarios', { id: req.userId }, null)
      : null;

    // M4.4-etapa-9: grava tipo_resolucao quando resolve. Em outros
    // status, mantém null (evita herdar de rodada anterior).
    const updResposta = {
      fornecedor_tratativa_status: resposta,
      atualizado_em: new Date().toISOString(),
    };
    if (resposta === 'resolvida_fornecedor') {
      updResposta.tipo_resolucao = tipo_resolucao;
    }

    await DB.update('nao_conformidades', ncId, updResposta, nc.tenant_id);

    const descricoes = {
      aceita: 'Fornecedor ACEITOU a não conformidade',
      contestada: 'Fornecedor CONTESTOU a não conformidade',
      resolvida_fornecedor: 'Fornecedor marcou como RESOLVIDA',
    };
    const rotulosResolucao = {
      substituicao: 'Substituição do item',
      ressarcimento: 'Ressarcimento financeiro',
      credito: 'Crédito futuro',
      reparo: 'Reparo / retrabalho',
      devolucao_estorno: 'Devolução com estorno',
      aceite_com_ressalva: 'Aceite com ressalva',
      outro: 'Outro',
    };
    const sufixoResolucao = resposta === 'resolvida_fornecedor' && tipo_resolucao
      ? ` (${rotulosResolucao[tipo_resolucao] || tipo_resolucao})`
      : '';

    await DB.insert('nao_conformidade_eventos', {
      tenant_id: nc.tenant_id,
      nc_id: ncId,
      tipo: 'resposta_fornecedor',
            descricao: `${descricoes[resposta]}${sufixoResolucao}${observacao ? ` — ${observacao}` : ''}`,
      dados: { resposta, observacao: observacao || null, tipo_resolucao: tipo_resolucao || null },
      criado_por: req.userId || null,
      criado_por_nome: fornUser?.nome || forn?.nome || 'Fornecedor',
      visivel_fornecedor: true,
      autor_tipo: 'fornecedor',
    }, nc.tenant_id);

    // Notifica comprador (best-effort) — M4.4-etapa-10d: usa template
    // padronizado com bloco de contexto (cliente, item, PN, qtd, descrição).
    try {
      const comprador = nc.inspetor_id
        ? await DB.selectOne('usuarios', { id: nc.inspetor_id }, nc.tenant_id)
        : null;
      if (comprador?.email) {
        const { enviarEmailCotacao } = require('../services/emailService');
        const { corpoParaComprador } = require('../services/NCEmailTemplates');
        const ov = nc.ordem_venda_id
          ? await DB.selectOne('ordens_venda', { id: nc.ordem_venda_id, tenant_id: nc.tenant_id }, nc.tenant_id)
          : null;
        const tenant = await DB.selectOne('tenants', { id: nc.tenant_id }, null).catch(() => null);
        const itemConsumo = nc.item_catalogo_id
          ? await DB.selectOne('itens_consumo', { catalogo_item_id: nc.item_catalogo_id, tenant_id: nc.tenant_id }, nc.tenant_id)
          : null;
        const baseUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
        // M4.4-etapa-10d-fix: texto do email separado do texto do evento.
        // O template corpoParaComprador já prefixa com o nome do fornecedor,
        // então aqui o texto começa com verbo em minúsculo.
        const acoesEmail = {
          contestada: 'contestou a NC',
          resolvida_fornecedor: 'marcou a NC como resolvida',
        };
        const acao = `${acoesEmail[resposta] || descricoes[resposta]}${sufixoResolucao}`;
        const corpo = corpoParaComprador({
          nc, ov, fornecedor: forn, tenant,
          itemNome: itemConsumo?.nome || null,
          sku: itemConsumo?.sku || null,
          acao,
          motivo: observacao || null,
          linkApp: `${baseUrl}/#dashboard`,
        });
        await enviarEmailCotacao(comprador.email, `${nc.numero_nc} — ${descricoes[resposta]}`, corpo);
      }
    } catch (mailErr) {
      console.warn('⚠ Falha ao notificar comprador:', mailErr.message);
    }

    await NCF.avisarComprador(nc.tenant_id, nc, { titulo: resposta === 'contestada' ? `⚖️ ${nc.numero_nc || 'NC'} contestada pelo fornecedor` : `🎯 ${nc.numero_nc || 'NC'}: fornecedor resolveu — validar`, texto: `${forn?.nome || 'Fornecedor'}${sufixoResolucao}${observacao ? ` — ${String(observacao).slice(0, 100)}` : ''}`, chave: `nc:${nc.id}:resp` }, null); // Q4

    res.json({ ok: true, fornecedor_tratativa_status: resposta });
  } catch (err) {
    console.error('❌ Erro em /responder:', err.message);
    res.status(500).json({ erro: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────
// POST /api/fornecedor/nao-conformidades/:ncId/reenviar
//
// M4.4-etapa-9: após o comprador devolver, o fornecedor revisa e
// reenvia com novo tipo_resolucao. Volta pra 'resolvida_fornecedor'.
// Body: { tipo_resolucao, observacao? }
// ─────────────────────────────────────────────────────────────────────────
router.post('/:ncId/reenviar', fornecedorMiddleware, async (req, res) => {
  try {
    const ncId = parseInt(req.params.ncId, 10);
    const { tipo_resolucao, observacao } = req.body;

    const tiposValidos = [
      'substituicao', 'ressarcimento', 'credito', 'reparo',
      'devolucao_estorno', 'aceite_com_ressalva', 'outro',
    ];
    if (!tiposValidos.includes(tipo_resolucao)) {
      return res.status(400).json({
        erro: `tipo_resolucao é obrigatório. Use: ${tiposValidos.join(', ')}`,
      });
    }

    const nc = await DB.selectOne('nao_conformidades', { id: ncId }, null);
    if (!nc) return res.status(404).json({ erro: 'NC não encontrada' });
    if (String(nc.fornecedor_id) !== String(req.fornecedorId)) {
      return res.status(403).json({ erro: 'Acesso negado' });
    }
    if (nc.fornecedor_tratativa_status !== 'devolvida') {
      return res.status(409).json({
        erro: `NC não está devolvida (status: ${nc.fornecedor_tratativa_status || '—'})`,
      });
    }

    const forn = await DB.selectOne('fornecedores', { id: req.fornecedorId }, null);
    const fornUser = req.userId
      ? await DB.selectOne('fornecedor_usuarios', { id: req.userId }, null)
      : null;

    await DB.update('nao_conformidades', ncId, {
      fornecedor_tratativa_status: 'resolvida_fornecedor',
      tipo_resolucao,
      atualizado_em: new Date().toISOString(),
    }, nc.tenant_id);

    const rotulosResolucao = {
      substituicao: 'Substituição do item',
      ressarcimento: 'Ressarcimento financeiro',
      credito: 'Crédito futuro',
      reparo: 'Reparo / retrabalho',
      devolucao_estorno: 'Devolução com estorno',
      aceite_com_ressalva: 'Aceite com ressalva',
      outro: 'Outro',
    };

    await DB.insert('nao_conformidade_eventos', {
      tenant_id: nc.tenant_id,
      nc_id: ncId,
      tipo: 'reenvio_fornecedor',
      descricao: `Fornecedor reenviou resolução (${rotulosResolucao[tipo_resolucao] || tipo_resolucao})${observacao ? ` — ${observacao}` : ''}`,
      dados: { tipo_resolucao, observacao: observacao || null, rodada: nc.rodada },
      criado_por: req.userId || null,
      criado_por_nome: fornUser?.nome || forn?.nome || 'Fornecedor',
      visivel_fornecedor: true,
      autor_tipo: 'fornecedor',
    }, nc.tenant_id);

    // M4.4-etapa-10c/d: notificar comprador por email com contexto completo.
    try {
      const comprador = nc.inspetor_id
        ? await DB.selectOne('usuarios', { id: nc.inspetor_id, tenant_id: nc.tenant_id }, nc.tenant_id)
        : null;
      if (comprador?.email) {
        const { enviarEmailCotacao } = require('../services/emailService');
        const { corpoParaComprador } = require('../services/NCEmailTemplates');
        const ov = nc.ordem_venda_id
          ? await DB.selectOne('ordens_venda', { id: nc.ordem_venda_id, tenant_id: nc.tenant_id }, nc.tenant_id)
          : null;
        const tenant = await DB.selectOne('tenants', { id: nc.tenant_id }, null).catch(() => null);
        const itemConsumo = nc.item_catalogo_id
          ? await DB.selectOne('itens_consumo', { catalogo_item_id: nc.item_catalogo_id, tenant_id: nc.tenant_id }, nc.tenant_id)
          : null;
        const baseUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
        const corpo = corpoParaComprador({
          nc, ov, fornecedor: forn, tenant,
          itemNome: itemConsumo?.nome || null,
          sku: itemConsumo?.sku || null,
          acao: `Resolução reenviada (${rotulosResolucao[tipo_resolucao] || tipo_resolucao})`,
          motivo: observacao || null,
          linkApp: `${baseUrl}/#dashboard`,
        });
        await enviarEmailCotacao(comprador.email, `${nc.numero_nc} — resolução reenviada`, corpo);
      }
    } catch (mailErr) {
      console.warn('⚠ Falha ao notificar comprador (reenvio):', mailErr.message);
    }

    await NCF.avisarComprador(nc.tenant_id, nc, { titulo: `🎯 ${nc.numero_nc || 'NC'}: fornecedor reenviou a resolução — validar`, texto: `${forn?.nome || 'Fornecedor'} (${rotulosResolucao[tipo_resolucao] || tipo_resolucao})`, chave: `nc:${nc.id}:resp` }, null); // Q4

    res.json({ ok: true, fornecedor_tratativa_status: 'resolvida_fornecedor' });
  } catch (err) {
    console.error('❌ Erro em /reenviar:', err.message);
    res.status(500).json({ erro: err.message });
  }
});

module.exports = router;