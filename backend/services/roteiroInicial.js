// backend/services/roteiroInicial.js — etapa 18i: 👋 Bem-vindo ao sistema
//
// Roteiro das configurações mínimas para o sistema funcionar com os MÓDULOS do plano da empresa (18j — services/modulos.js;
// antes, 18i, era por "tipo de negócio": tenants.tipos_negocio ficou sem uso). Quem tem só Suprimentos vê só os passos de Suprimentos.
// Cada passo é conferido pelos próprios dados (nada a marcar à mão): ✓ feito / pendente, obrigatório ou recomendado,
// o porquê e a tela certa. Passo recomendado que não se aplica pode ser dispensado (tenants.roteiro_config.dispensados).
// Absorve o "Complete o perfil da empresa" (14d.5).
const PE = () => require('./perfilEmpresa');

const TIPOS = {
  transporte: { nome: '🚛 Transporte', dica: 'BID → pedido → AT, motoristas, documentos fiscais' },
  locacao: { nome: '🏗 Locação de equipamentos', dica: 'contratos, inspeções, medição mensal' },
  compras: { nome: '🛒 Compras e estoque', dica: 'cotações, fornecedores, itens de consumo' },
};
async function q(p) { const { data, error } = await p; if (error) throw new Error(error.message); return data || []; }
const qq = (p) => q(p).catch(() => []);
const ROTINA = ['gestor', 'comercial', 'operacao', 'comprador', 'qualidade', 'financeiro', 'fiscal'];

async function tenantDe(supabase, tenantId) { return (await qq(supabase.from('tenants').select('*').eq('id', tenantId)))[0] || null; }

async function montar(supabase, tenantId) {
  const t = await tenantDe(supabase, tenantId) || {};
  const migrou = 'roteiro_config' in t;
  const dispensados = new Set(Array.isArray(t.roteiro_config?.dispensados) ? t.roteiro_config.dispensados.map(String) : []);
  const da = (tab) => qq(supabase.from(tab).select('*').eq('tenant_id', tenantId));
  const [perfil, us, cols, eqs, jorn, fer] = await Promise.all([PE().status(supabase, tenantId).catch(() => ({ itens: [] })), da('usuarios'), da('colaboradores'), da('equipamentos'), da('tenant_jornadas'), da('tenant_feriados')]);
  const ups = us.length ? await qq(supabase.from('usuario_perfis').select('*').in('usuario_id', us.map((u) => u.id))) : [];
  const perfisDe = (u) => [u.perfil, ...ups.filter((p) => String(p.usuario_id) === String(u.id)).map((p) => p.perfil_codigo)].filter(Boolean);
  const ativos = us.filter((u) => u.ativo !== false && u.ativo !== 0);
  const comRotina = ativos.filter((u) => perfisDe(u).some((p) => ROTINA.includes(p)));
  const tem = (perfil) => ativos.some((u) => perfisDe(u).includes(perfil));
  const colsAtivos = cols.filter((c) => c.situacao !== 'desligado');
  const motoristas = colsAtivos.filter((c) => /motorist/i.test(String(c.funcao?.nome || c.funcao || '')));
  const pe = (id) => perfil.itens?.find((i) => i.id === id) || {};
  const ocCfg = t.ocorrencias_config || {};
  // 18j: os passos vêm dos MÓDULOS ligados (plano contratado), não mais de uma pergunta
  const MOD = require('./modulos'); const modAtivos = MOD.ativosDe(t); const liga = (m) => modAtivos.includes(m);
  const areaDe = (m) => (m ? MOD.MODULOS.find((x) => x.id === m)?.area || 'empresa' : 'empresa');
  const passos = [];
  const P = (modulo, id, titulo, porque, ok, { obrigatorio = true, tela = 'configuracoes', aba = null, falta = null } = {}) => {
    if (modulo && !(Array.isArray(modulo) ? modulo.every(liga) : liga(modulo))) return;
    passos.push({ grupo: areaDe(Array.isArray(modulo) ? modulo[modulo.length - 1] : modulo), id, titulo, porque, ok: !!ok, obrigatorio, tela, aba, falta, dispensado: !ok && dispensados.has(id) });
  };
  // ── base (todo plano)
  P(null, 'dados', 'Dados cadastrais da empresa', 'Razão social, CNPJ, endereço e telefone vão nos documentos, relatórios e e-mails.', pe('dados').ok, { aba: 'empresa', falta: pe('dados').falta?.length ? pe('dados').falta.join(', ') : null });
  P(null, 'usuarios', 'Usuários da equipe com perfil', 'O Administrador cuida do sistema; a rotina (aprovar, receber avisos, ser responsável por tarefas) precisa de gestor, comprador, operação… Cadastre ao menos um.', comRotina.length > 0, { tela: 'usuarios' });
  P(null, 'logo', 'Logomarca', 'Aparece no topo dos documentos e relatórios.', pe('logo').ok, { aba: 'empresa', obrigatorio: false });
  P('cotacoes_spot', 'regiao', 'Estado da operação', 'Define onde o Canal Spot procura fornecedores perto de você.', pe('regiao').ok, { aba: 'empresa', obrigatorio: false });
  // ── pessoas
  P('jornada', 'jornada', 'Jornada de trabalho', 'Base para prazos, programação e horas da equipe.', pe('jornada').ok ?? jorn.length > 0, { aba: 'jornada' });
  P('jornada', 'feriados', 'Feriados', 'Prazos em dias úteis pulam os feriados cadastrados.', fer.length > 0, { aba: 'feriados', obrigatorio: false });
  P('colaboradores', 'pessoas', 'Colaboradores (👷 Pessoas)', 'Quem pode ser responsável por tarefas, motorista, inspetor… mesmo sem login.', colsAtivos.length > 0, { tela: 'pessoas', obrigatorio: liga('treinamentos') || liga('epi') });
  // ── operações
  P('frota_equipamentos', 'equipamentos', liga('transporte') ? 'Frota e equipamentos' : 'Equipamentos', 'Sem equipamento cadastrado não dá para programar AT, inspecionar nem colocar em contrato.', eqs.length > 0, { tela: 'equipamentos' });
  P('transporte', 'motoristas', 'Motoristas', 'Colaboradores com a função "Motorista" aparecem para escolher na AT (com CNH e documentos conferidos).', motoristas.length > 0, { tela: 'pessoas' });
  P('transporte', 'dias_frota', 'Dias de trabalho da frota', 'Quais dias a frota roda — base da utilização e da alocação.', t.frota_dias_semana != null, { aba: 'jornada', obrigatorio: false });
  { const cte = t.fiscal_cte || {}; let apols = []; if (liga('fiscal')) apols = await qq(supabase.from('tenant_apolices').select('*').eq('tenant_id', tenantId)); // 18g.4
    P('fiscal', 'dados_cte', 'Dados do CT-e e apólice de seguro', 'A Ficha do CT-e de cada trecho sai pronta: IE, UF, RNTRC, tipo do tomador, alíquota interna (ou Simples) e a apólice vigente (RCTR-C).',
      !!(cte.ie && cte.uf && cte.rntrc) && apols.some((a) => a.ativo !== false), { obrigatorio: false, aba: 'empresa', falta: [!(cte.ie && cte.uf && cte.rntrc) && 'IE, UF e RNTRC', !apols.some((a) => a.ativo !== false) && 'uma apólice'].filter(Boolean).join(' e ') || null }); }
  P('fiscal', 'fiscal', 'Quem cuida dos documentos fiscais', 'NF-e, CT-e, averbação e MDF-e de cada trecho viram tarefa para o perfil Fiscal (ou o gestor).', tem('fiscal'), { tela: 'usuarios', obrigatorio: false });
  P(['transporte', 'ocorrencias'], 'oc_tr', 'Quem é avisado das ocorrências de transporte', 'Avaria, pane ou acidente na viagem: quem recebe o e-mail e fica responsável pela tarefa.', (ocCfg.tr?.pessoas || []).length > 0, { aba: 'empresa', obrigatorio: false });
  // ── comercial
  P('crm_bid', 'bid_modelo', 'Modelo de BID', 'O BID é a proposta ao cliente; aprovado, vira pedido (e AT, no transporte). Crie ou importe o seu modelo.', (await da('bid_modelos')).length > 0, { tela: 'comercial' });
  P('contratos_locacao', 'clientes', 'Clientes', 'O contrato de locação nasce de um cliente cadastrado (CNPJ/CPF, contato).', (await da('clientes')).length > 0, { tela: 'contratos', obrigatorio: false });
  P('contratos_locacao', 'modelo_contrato', 'Modelo de contrato', 'O texto do contrato com as suas cláusulas — o cliente lê e aceita pelo sistema.', (await da('contrato_modelos')).length > 0, { tela: 'contratos' });
  P(['contratos_locacao', 'ocorrencias'], 'oc_lc', 'Quem é avisado das ocorrências de locação', 'Quando o cliente registra avaria ou pane: quem recebe o e-mail e fica responsável pela tarefa.', (ocCfg.lc?.pessoas || []).length > 0, { aba: 'empresa', obrigatorio: false });
  // ── gestão (SC2.3): metas do negócio alimentam a 📊 Saúde do negócio no Início
  P(null, 'metas', 'Defina as metas do negócio', 'Os indicadores que dizem se a empresa vai bem (frota disponível, viagens no prazo, documentos em dia…). Viram a 📊 Saúde do negócio no Início, com 🟢🟡🔴.', (await da('metas_negocio').catch(() => [])).length > 0, { tela: 'metas', obrigatorio: false });
  // ── qualidade
  // ── A1.5: sistema de gestão ISO 9001 (pacote sgq): procedimentos, matriz e programa de auditorias
  if (liga('inspecao_campo')) { // E6: inspeção de campo
    let voc = null; try { voc = await require('./inspecaoConfig').ler(supabase, tenantId); } catch { /* sem 127 */ }
    const cartoes = (await da('cartao_foto_modelos')).filter((m) => m.ativo !== false); const projs = await da('projetos_foto'); const procs = (await da('reparo_modelos')).filter((m) => m.ativo !== false);
    P('inspecao_campo', 'ic_vocabulario', 'Tipo de inspeção e vocabulário', 'Diga como as coisas se chamam na sua inspeção (eólica: aerogerador e pá; tubulação: linha e junta; soldagem: peça e cordão…). Aparece nas telas, no mapa e no relatório.', !!voc?.definido, { tela: 'foto_cartao', obrigatorio: false });
    P('inspecao_campo', 'ic_cartao', 'Modelo do cartão de registro', 'O cartão que vai gravado na foto (o mesmo do cartão plastificado de hoje). Comece de um exemplo e marque os campos que identificam o defeito.', cartoes.length > 0, { tela: 'foto_cartao', obrigatorio: true });
    P('inspecao_campo', 'ic_projeto', 'Primeiro projeto', 'Projeto = cliente + local + período. Toda foto nasce dentro de um projeto e aparece no mapa.', projs.length > 0, { tela: 'foto_cartao', obrigatorio: true });
    P('inspecao_campo', 'ic_procedimento', 'Procedimento de reparo', 'Sequência de etapas com fotos, materiais (lote, validade, proporção) e liberações da engenharia — para os defeitos que vão a reparo.', procs.length > 0, { tela: 'foto_cartao', obrigatorio: false });
  }
  if (liga('turismo')) { // T1: viagens e embarque
    const mps = (await da('mapas_poltronas').catch(() => [])).filter((m) => m.ativo !== false); const vgs = await da('viagens').catch(() => []);
    P('turismo', 'tu_mapa', 'Mapas de poltronas dos seus ônibus', 'Cadastre cada modelo de ônibus que a empresa usa (próprios e parceiros). Comece de um modelo pronto — 2+2, executivo, double deck, micro, van — e ajuste.', mps.length > 0, { tela: 'turismo', obrigatorio: false });
    P('turismo', 'tu_viagem', 'Primeira viagem', 'Viagem = evento com data, destino e um ou mais ônibus. As reservas entram direto no mapa de poltronas.', vgs.length > 0, { tela: 'turismo', obrigatorio: true });
  }
  if (liga('sgq')) {
    const docsG = (await da('documentos_gestao')).filter((d) => d.status !== 'obsoleto'); const vig = docsG.filter((d) => d.status === 'vigente');
    let mz = null; try { mz = await require('./auditoriaRegistros').matriz(supabase, tenantId); } catch { /* sem 119 */ }
    const auds = (await da('auditorias')).filter((a) => String(a.data_prevista || '').startsWith(new Date().toISOString().slice(0, 4)) && a.status !== 'cancelada');
    P('sgq', 'sgq_procedimentos', 'Procedimentos do sistema de gestão', 'Política, Manual e procedimentos (informação documentada, NC e ação corretiva, fornecedores, competência…). Importe os modelos ISO 9001 da 📚 biblioteca ou cadastre os seus, revise e aprove.', vig.length >= 3, { tela: 'documentos', aba: 'gestao', falta: vig.length ? `${vig.length} vigente(s) — recomendado ao menos Política, Manual e os procedimentos obrigatórios` : 'nenhum documento vigente' });
    P('sgq', 'sgq_matriz', 'Matriz ISO: requisitos de cada documento', 'Marque em cada documento os itens da norma que ele atende. A 🧭 Matriz ISO mostra as lacunas e a auditoria sugere os documentos certos.', mz ? mz.resumo.lacunas === 0 : false, { tela: 'documentos', aba: 'gestao', obrigatorio: false, falta: mz ? `${mz.resumo.lacunas} item(ns) da norma sem documento` : null });
    P('sgq', 'sgq_programa', 'Programa de auditorias do ano', 'Planeje as auditorias internas do ano cobrindo a norma (ISO 9001, 9.2). O programa mostra o que está planejado e o que já foi auditado.', auds.length > 0, { tela: 'auditorias', obrigatorio: false });
    const acs = (await da('analises_criticas')).filter((x) => x.status === 'concluida' && String(x.data_reuniao || x.periodo_ate || '').startsWith(new Date().toISOString().slice(0, 4))); // R2
    P('sgq', 'sgq_analise_critica', 'Análise crítica pela direção no ano', 'Uma vez por ano (ISO 9001, 9.3): o sistema monta as entradas com os dados do período; a direção comenta, decide (as decisões viram tarefas) e assina a ata.', acs.length > 0, { tela: 'analise_critica', obrigatorio: false });
  }
  if (liga('nps')) P('nps', 'nps_pesquisa', 'Pesquisa de satisfação (NPS)', 'Revise o modelo (⚙ Modelos) e decida se a pesquisa sai sozinha quando o pedido fica Concluído (⚙ Configurações — vem desligado; você pode preferir enviar uma a uma). Se ligar, confira se os pedidos têm o e-mail do contato do cliente.', (await da('nps_modelos')).length > 0 || (await da('nps_pesquisas')).length > 0, { tela: 'nps', obrigatorio: false });
  P('inspecoes', 'modelo_inspecao', 'Modelo de inspeção', 'O checklist das inspeções (pode importar da biblioteca).', (await da('inspecao_modelos')).length > 0, { tela: 'inspecoes' });
  // ── suprimentos
  P('fornecedores', 'fornecedores', 'Fornecedores', 'Seus fornecedores locais (os da plataforma já aparecem). Cotação vai para eles.', (await da('fornecedores')).length > 0, { tela: 'fornecedores', obrigatorio: false });
  P('estoque', 'itens', 'Itens de consumo do estoque', 'Peças e materiais com estoque mínimo — base da recompra.', (await da('itens_consumo')).length > 0, { tela: 'estoque', obrigatorio: false });
  P('compras', 'folga_compra', 'Lead time e folga de compras', 'O sistema lembra de pedir o material da OS do plano com antecedência: lead time do item (aprendido nas compras ou informado no catálogo) + a folga para cotar. Confirme a folga (padrão 7 dias) em 📅 Calendário → Planos.', t.folga_compra_dias != null, { tela: 'calendario', obrigatorio: false }); // Q7
  P('compras', 'comprador', 'Quem compra', 'Usuário com perfil Comprador recebe as requisições e envia as cotações.', tem('comprador'), { tela: 'usuarios', obrigatorio: false });
  // M1: 📱 cada pessoa escolhe as telas da barra inferior do celular (👤 Meu perfil)
  P(null, 'barra_celular', '📱 Barra do celular', 'No celular, cada pessoa deixa na barra de menu inferior as 4 telas que mais usa — em 👤 Meu perfil (ou na ⭐ do menu ☰, com "Editar" ligado).', ativos.some((u) => Array.isArray(u.barra_mobile) && u.barra_mobile.length > 0), { tela: 'meu_perfil_barra', obrigatorio: false });
  const contam = passos.filter((p) => !p.dispensado);
  const obrig = contam.filter((p) => p.obrigatorio);
  return { migrou, plano_nome: t.plano_nome || (Array.isArray(t.modulos) ? 'Plano personalizado' : 'Completo'), passos,
    feitos: contam.filter((p) => p.ok).length, total: contam.length,
    obrigatorios: { feitos: obrig.filter((p) => p.ok).length, total: obrig.length },
    completo: contam.every((p) => p.ok) };
}

async function salvar(supabase, tenantId, body = {}) {
  const t = await tenantDe(supabase, tenantId); if (!t) return { status: 404, erro: 'Empresa não encontrada' };
  if (!('roteiro_config' in t)) return { status: 409, erro: 'Falta rodar a migration 070 no Supabase.' };
  const upd = {};
  if (Array.isArray(body.tipos)) { const v = [...new Set(body.tipos.map(String))].filter((x) => TIPOS[x]); if (!v.length) return { status: 400, erro: 'Escolha ao menos um tipo de negócio' }; upd.tipos_negocio = v; }
  if (body.dispensar && body.dispensar.id) {
    const set = new Set(Array.isArray(t.roteiro_config?.dispensados) ? t.roteiro_config.dispensados.map(String) : []);
    if (body.dispensar.valor === false) set.delete(String(body.dispensar.id)); else set.add(String(body.dispensar.id).slice(0, 40));
    upd.roteiro_config = { ...(t.roteiro_config || {}), dispensados: [...set] };
  }
  if (Object.keys(upd).length) { const { error } = await supabase.from('tenants').update(upd).eq('id', tenantId); if (error) throw new Error(error.message); }
  return montar(supabase, tenantId);
}

module.exports = { TIPOS, montar, salvar };
