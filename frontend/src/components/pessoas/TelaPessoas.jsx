
// components/pessoas/TelaPessoas.jsx — etapa 12c · 12d.0
// Módulo "👷 Pessoas": abas Documentos (pessoa, equipamento e empresa, com vencimento e
// arquivo anexo) · Colaboradores (com ficha: exigidos pela função × o que tem) ·
// Funções (descritivo do cargo + documentos exigidos; importar da biblioteca do QuotaFlow) ·
// 🦺 EPI (12d.1 — TelaEpi.jsx; kit de EPI na função) · 🎓 Treinamentos (12e.1 — TelaTreinamentos.jsx).
// Confirmações sempre no modal do app (nunca window.confirm/alert).
import { useState, useEffect, useMemo, useRef } from "react";
import { moduloAtivo, aoMudarModulos } from "../../utils/modulosSessao"; // 18t
import TextoComPlano from "../shared/TextoComPlano"; // 18t.1
import apiService from "../../services/apiService";
import TelaEpi from "./TelaEpi"; // etapa 12d.1
import TelaTreinamentos from "./TelaTreinamentos"; // etapa 12e.1
import { AcessoColaborador, CardAniversariantes } from "./AcessoColaborador"; // etapa 12e.2b
import FichaCompetencias from "./FichaCompetencias"; // etapa 12e.3
import PainelDossie from "./PainelDossie"; // etapa 12f
import TelaMultas from "./TelaMultas"; // etapa 12g
import TelaDisciplinar from "./TelaDisciplinar"; // etapa 12h
import TelaFerias from "./TelaFerias"; // B1.5: 🏖 férias
import FichaFeriasFaltas from "./FichaFeriasFaltas"; // B1.6: admissão, saldo de férias e faltas na ficha
import FichaContato from "./FichaContato"; // B1.10: contato, emergência e plano de saúde no topo da ficha
import EditorCompetencias, { limparCompetencias } from "../shared/EditorCompetencias"; // etapa 12e.3
import DocumentosGestao from "./DocumentosGestao"; // 18zr: 📘 aba Gestão
import CampoCnpj, { mascaraCnpjCpf } from "../shared/CampoCnpj"; // 18zx
import LerCnh from "./LerCnh"; // 18zl: 🪪 leitura da CNH pela IA
import { prepararArquivo } from "../../utils/comprimirImagem"; // 14c.1: foto comprimida antes de enviar
import { SeletorPessoa } from "../shared/CampoPessoa"; // 18g.2c: escolher pessoa digitando

// 18zn: dados da CNH na ficha (migration 090)
const CAMPOS_CNH = ["rg", "cnh_registro", "cnh_emissao", "cnh_validade", "cnh_primeira_habilitacao", "cnh_observacoes", "cnh_local_emissao"];
const ALVO = { colaborador: "Pessoa", equipamento: "Equipamento", empresa: "Empresa" };
const SITUACAO_DOC = {
  vencido:        { l: "Vencido",        c: "#ef4444" },
  vence_30:       { l: "Vence em 30 dias", c: "#f59e0b" },
  ok:             { l: "Em dia",         c: "#22c55e" },
  sem_vencimento: { l: "Sem vencimento", c: "#64748b" },
};
const SITUACAO_FICHA = {
  falta:          { l: "Falta",          c: "#ef4444", i: "🔴" },
  vencido:        { l: "Vencido",        c: "#ef4444", i: "🔴" },
  vence_30:       { l: "Vence em breve", c: "#f59e0b", i: "🟡" },
  ok:             { l: "Em dia",         c: "#22c55e", i: "🟢" },
  sem_vencimento: { l: "Em dia",         c: "#22c55e", i: "🟢" },
};
// 12d.2 — selo de conformidade (🟡 = falta registrar, NÃO é não conformidade; 🔴 = algo vencido)
const SELO = {
  conforme:     { l: "Conforme",      i: "🟢", c: "#22c55e" },
  em_andamento: { l: "Em andamento",  i: "🟡", c: "#f59e0b" },
  atencao:      { l: "Atenção",       i: "🔴", c: "#ef4444" },
  sem_funcao:   { l: "Defina a função", i: "⚪", c: "#94a3b8" }, // 12d.3.1: sem função não dá para avaliar
};
const PILAR = { funcao: { i: "👔", l: "Função" }, documentos: { i: "📄", l: "Documentos" }, epi: { i: "🦺", l: "EPIs" }, treinamentos: { i: "🎓", l: "Treinamentos" }, competencias: { i: "🧩", l: "Competências" } };
const SIT_EPI = { ok: { l: "Em dia", c: "#22c55e", i: "🟢" }, vence: { l: "Troca em breve", c: "#f59e0b", i: "🟡" }, vencido: { l: "Troca vencida", c: "#ef4444", i: "🔴" }, nao_entregue: { l: "Não entregue", c: "#94a3b8", i: "⚪" } };
const MOTIVO_FUNCAO = { promocao: "Promoção", transferencia: "Transferência", readaptacao: "Readaptação", correcao: "Correção de cadastro", admissao: "Admissão", outro: "Outro" }; // 12d.3
const SITUACAO_COLAB = { ativo: "Ativo", afastado: "Afastado", desligado: "Desligado" };
const semAcento = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const dataBR = (s) => (s ? String(s).slice(0, 10).split("-").reverse().join("/") : "—");
const somaMeses = (iso, meses) => {
  const [y, m, d] = iso.split("-").map(Number);
  const alvo = new Date(Date.UTC(y, m - 1 + Number(meses), 1));
  const ultimo = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  alvo.setUTCDate(Math.min(d, ultimo));
  return alvo.toISOString().slice(0, 10);
};
const lerArquivo = (file) => new Promise((ok, falha) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result).split(",")[1] || "");
  r.onerror = () => falha(new Error("Não foi possível ler o arquivo"));
  r.readAsDataURL(file);
});

// 18zq: modo "documentos" = menu 📁 Documentos (só a aba de documentos) · modo "pessoas" = 👷 Pessoas (sem a aba de documentos)
export default function TelaPessoas({ C, s, equipamentos = [], abaInicial, onAbaConsumida, modo = "pessoas" }) {
  const [aba, setAba] = useState(() => { const w = modo !== "documentos" && window.qfPessoasAba; window.qfPessoasAba = null; return modo === "documentos" ? "documentos" : w || (abaInicial && abaInicial !== "documentos" ? abaInicial : "colaboradores"); }); // B1.5: link da 👋 Beta abre a aba
  const [, setVerMod] = useState(0); useEffect(() => aoMudarModulos(() => setVerMod((v) => v + 1)), []); // 18t.1: módulos chegam depois → redesenha as abas
  useEffect(() => { setErro(""); if (['epi', 'multas', 'treinamentos'].includes(aba) && !moduloAtivo(aba)) setAba(modo === "documentos" ? "documentos" : "colaboradores"); }, [aba]); // eslint-disable-line // 18t.1: o erro de uma aba não fica nas outras
  const [config, setConfig] = useState({ tipos: [], usuarios: [], pode_editar: false });
  const [colabs, setColabs] = useState([]);
  const [docs, setDocs] = useState([]);
  const [resumo, setResumo] = useState({});
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [filtroAlvo, setFiltroAlvo] = useState("");
  const [filtroSit, setFiltroSit] = useState("");
  const [filtroColab, setFiltroColab] = useState("");
  const [busca, setBusca] = useState("");
  const [historico, setHistorico] = useState(false);
  const [formColab, setFormColab] = useState(null);
  const [abertas, setAbertas] = useState(() => new Set()); // 12e.3.1: funções abertas no acordeão (padrão: fechadas)
  const [formDoc, setFormDoc] = useState(null); // { modo: 'novo' | 'editar' | 'renovar', ...campos }
  const [novoTipo, setNovoTipo] = useState(null);
  const [confirmar, setConfirmar] = useState(null); // { titulo, texto, acao }
  const [salvando, setSalvando] = useState(false);
  // 12d.0 — funções
  const [funcoes, setFuncoes] = useState([]);
  const [funcoesOk, setFuncoesOk] = useState(true); // false = migration 024 ainda não rodou
  const [formFuncao, setFormFuncao] = useState(null);
  const [biblio, setBiblio] = useState(null);      // { modelos, aberto }
  const [ficha, setFicha] = useState(null);        // resposta de /colaboradores/:id/ficha
  const [voltarFicha, setVoltarFicha] = useState(null); // reabre a ficha depois de salvar um documento
  const [buscaFuncao, setBuscaFuncao] = useState("");   // busca na aba Funções
  const [buscaBiblio, setBuscaBiblio] = useState("");   // busca na biblioteca
  const [listas, setListas] = useState({ escolaridades: [], riscos: [], tipos_epi: [], sugestao_por_risco: {}, treinamentos: [], cnh_categorias: [], sugestoes_competencias: [] }); // 12d.0.2 (vêm da API)

  useEffect(() => { if (abaInicial) { if (modo !== "documentos" && abaInicial !== "documentos") setAba(abaInicial); onAbaConsumida?.(); } }, [abaInicial]); // eslint-disable-line
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(""), 4500); return () => clearTimeout(t); }, [aviso]);

  const carregar = async () => {
    setCarregando(true); setErro("");
    try {
      const [cfg, c, d] = await Promise.all([
        apiService.get("/pessoas/config"),
        apiService.get("/pessoas/colaboradores"),
        apiService.get("/pessoas/documentos", historico ? { historico: "1" } : {}),
      ]);
      setConfig(cfg || {}); setColabs(c?.colaboradores || []); setDocs(d?.documentos || []); setResumo(d?.resumo || {});
      try { const f = await apiService.get("/pessoas/funcoes"); setFuncoes(f?.funcoes || []); setListas({ escolaridades: f?.escolaridades || [], riscos: f?.riscos || [], tipos_epi: f?.tipos_epi || [], sugestao_por_risco: f?.sugestao_por_risco || {}, treinamentos: f?.treinamentos || [], cnh_categorias: f?.cnh_categorias || [], sugestoes_competencias: f?.sugestoes_competencias || [] }); setFuncoesOk(true); }
      catch { setFuncoes([]); setFuncoesOk(false); }
    } catch (e) { setErro(e.message || "Erro ao carregar"); }
    finally { setCarregando(false); }
  };
  useEffect(() => { carregar(); }, [historico]); // eslint-disable-line

  const editar = !!config.pode_editar;
  const tiposPorAlvo = (alvo) => (config.tipos || []).filter((t) => t.alvo === alvo);
  const nomeTipoCol = (codigo) => tiposPorAlvo("colaborador").find((t) => t.codigo === codigo)?.nome || codigo;
  // busca por nome, descritivo, requisitos ou documento exigido (sem acento, sem maiúscula)
  const casaFuncao = (f, termo) => { const b = semAcento(termo.trim()); return !b || semAcento(`${f.nome} ${f.cbo || ""} ${f.setor || ""} ${f.descritivo || ""} ${f.requisitos || ""} ${(f.documentos || []).map((d) => nomeTipoCol(d.codigo)).join(" ")}`).includes(b); };
  const nomeEscolaridade = (c) => listas.escolaridades.find((e) => e.codigo === c)?.nome || c;
  const nomeEpi = (c) => listas.tipos_epi.find((t) => t.codigo === c)?.nome || c;
  // kit sugerido pelos riscos marcados (só acrescenta o que ainda não está no kit)
  const sugerirKit = (f) => {
    const ja = new Set(f.epis.map((k) => k.tipo));
    const novos = [];
    for (const r of f.riscos) for (const t of listas.sugestao_por_risco[r] || []) if (!ja.has(t)) { ja.add(t); novos.push({ tipo: t, quantidade: 1, troca_dias: "" }); }
    return novos;
  };
  const nomeRisco = (c) => listas.riscos.find((r) => r.codigo === c)?.nome || c;
  const COR_GRUPO = { "Físico": "#38bdf8", "Químico": "#f472b6", "Biológico": "#4ade80", "Ergonômico": "#fbbf24", "Acidente": "#f87171" };
  const corRisco = (c) => COR_GRUPO[listas.riscos.find((r) => r.codigo === c)?.grupo] || C.muted;
  // 12e.3.1: detalhes da função AGRUPADOS por categoria, com divisores (cartão aberto, biblioteca e ficha)
  const nomeTreino = (c) => listas.treinamentos.find((x) => x.codigo === c)?.nome || c;
  const infoFuncao = (f, { completo = false } = {}) => {
    const ident = [f.cbo && `CBO ${f.cbo}`, f.setor, f.escolaridade && `Escolaridade: ${nomeEscolaridade(f.escolaridade)}`, f.cnh_categoria && `CNH ${f.cnh_categoria}`, f.responde_a && `Responde a: ${f.responde_a}`].filter(Boolean);
    const grupo = (titulo, conteudo) => (
      <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 8, marginTop: 8 }}>
        <div style={{ fontSize: 10, color: C.muted, fontWeight: 700, letterSpacing: ".08em", marginBottom: 6 }}>{titulo}</div>
        {conteudo}
      </div>
    );
    const chips = (lista) => <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{lista}</div>;
    const docs = f.documentos || [];
    return (
      <>
        {ident.length > 0 && grupo("IDENTIFICAÇÃO", <div style={{ fontSize: 12, color: C.textSub }}>{ident.join(" · ")}</div>)}
        {completo && f.descritivo && grupo("DESCRITIVO", <div style={{ fontSize: 12, color: C.textSub, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{f.descritivo}</div>)}
        {completo && f.requisitos && grupo("REQUISITOS", <div style={{ fontSize: 12, color: C.textSub, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{f.requisitos}</div>)}
        {(f.riscos || []).length > 0 && grupo(`⚠ RISCOS (PGR) · ${f.riscos.length}`, chips(f.riscos.map((r) => <span key={r} style={s.tag(corRisco(r))}>{nomeRisco(r)}</span>)))}
        {(f.competencias || []).length > 0 && grupo(`🧩 COMPETÊNCIAS · ${f.competencias.length}`, chips(f.competencias.map((c) => <span key={c.codigo} style={s.tag("#0ea5e9")}>{c.nome} · nível {c.nivel_esperado || 3}{c.reavaliar_meses ? ` · ${c.reavaliar_meses} m` : ""}{(c.treinamentos || []).length ? ` · 🎓 ${c.treinamentos.map(nomeTreino).join(", ")}` : ""}</span>)))}
        {(f.treinamentos || []).length > 0 && grupo(`🎓 TREINAMENTOS · ${f.treinamentos.length}`, chips(f.treinamentos.map((t) => <span key={t.codigo} style={s.tag("#ec4899")}>{nomeTreino(t.codigo)}</span>)))}
        {(f.epis || []).length > 0 && grupo(`🦺 EPIs · ${f.epis.length}`, chips(f.epis.map((k) => <span key={k.tipo} style={s.tag("#22c55e")}>{nomeEpi(k.tipo)}{k.quantidade > 1 ? ` ×${k.quantidade}` : ""}{k.troca_dias ? ` · ${k.troca_dias} d` : ""}</span>)))}
        {completo && grupo(`📄 DOCUMENTOS · ${docs.length}`, docs.length === 0 ? <span style={{ fontSize: 11, color: C.muted }}>Nenhum documento exigido</span>
          : chips(docs.map((d) => <span key={d.codigo} style={s.tag(C.accent)}>{tiposPorAlvo("colaborador").find((t) => t.codigo === d.codigo)?.nome || d.codigo}</span>)))}
      </>
    );
  };
  // linha resumida do cartão fechado
  const resumoFuncao = (f) => [
    (f.documentos || []).length && `📄 ${f.documentos.length}`, (f.epis || []).length && `🦺 ${f.epis.length}`,
    (f.treinamentos || []).length && `🎓 ${f.treinamentos.length}`, (f.competencias || []).length && `🧩 ${f.competencias.length}`,
    (f.riscos || []).length && `⚠ ${f.riscos.length}`,
  ].filter(Boolean).join("  ");
  const nomeUsuario = (id) => (config.usuarios || []).find((u) => String(u.id) === String(id))?.nome;

  const docsFiltrados = useMemo(() => {
    const b = busca.trim().toLowerCase();
    return docs.filter((d) => (!filtroAlvo || d.alvo_tipo === filtroAlvo) && (!filtroSit || d.situacao === filtroSit)
      && (!filtroColab || String(d.colaborador_id) === filtroColab)
      && (!b || `${d.alvo_nome} ${d.tipo_nome} ${d.numero || ""}`.toLowerCase().includes(b)));
  }, [docs, filtroAlvo, filtroSit, filtroColab, busca]);

  // 18zq: documentos agrupados por dono (pessoas, depois equipamentos, depois empresa; dentro, quem tem vencido primeiro)
  const [gruposAbertos, setGruposAbertos] = useState({});
  const [abaDoc, setAbaDoc] = useState(() => { const a = modo === "documentos" ? window.qfDocsAba : null; window.qfDocsAba = null; return a || "colaborador"; }); // 18zr: aba do 📁 Documentos (18zv: o aviso do fluxo abre direto em 📘 Gestão)
  useEffect(() => { if (modo === "documentos") setFiltroAlvo("colaborador"); }, []); // eslint-disable-line
  const grupos = useMemo(() => {
    const m = new Map(); const ORD = { colaborador: 0, equipamento: 1, empresa: 2 };
    for (const d of docsFiltrados) {
      const chave = d.alvo_tipo === "colaborador" ? `c${d.colaborador_id}` : d.alvo_tipo === "equipamento" ? `e${d.equipamento_id}` : "empresa";
      const g = m.get(chave) || { chave, tipo: d.alvo_tipo, icone: d.alvo_tipo === "colaborador" ? "👤" : d.alvo_tipo === "equipamento" ? "🚜" : "🏢", nome: d.alvo_tipo === "empresa" ? "Empresa" : d.alvo_nome, desligado: !!d.colaborador_desligado, docs: [], vencido: 0, vence_30: 0 };
      g.docs.push(d); if (!d.substituido_por && d.situacao === "vencido") g.vencido++; if (!d.substituido_por && d.situacao === "vence_30") g.vence_30++; m.set(chave, g);
    }
    return [...m.values()].sort((a, b) => ORD[a.tipo] - ORD[b.tipo] || (b.vencido - a.vencido) || (b.vence_30 - a.vence_30) || String(a.nome).localeCompare(String(b.nome), "pt-BR"));
  }, [docsFiltrados]);

  // ─── ações ────────────────────────────────────────────────────────────
  const [cpfDup, setCpfDup] = useState(null); // 18zy
  const salvarColab = async () => {
    setSalvando(true); setErro("");
    try {
      const { id, documentos, vencidos, a_vencer, criado_em, atualizado_em, tenant_id, funcao_nome, exigidos, pendencias, funcao_original, sugerida, _cnh, _foto, _foto_remover, foto_url, foto_path, ...corpo } = formColab;
      if (!formColab.tem_cnh && CAMPOS_CNH.every((k) => !corpo[k])) CAMPOS_CNH.forEach((k) => delete corpo[k]);
      delete corpo.tem_cnh;
      if (!formColab.tem_vinculo && (corpo.vinculo || "proprio") === "proprio") ["vinculo", "rntrc", "vinculo_empresa", "vinculo_cnpj"].forEach((k) => delete corpo[k]); // 18zw: antes da migration 095
      delete corpo.tem_vinculo; ["rntrc", "vinculo_empresa", "vinculo_cnpj"].forEach((k) => { if (corpo[k] === "") corpo[k] = null; }); // 18zn: vazio não vai (funciona antes da migration 090)
      CAMPOS_CNH.forEach((k) => { if (corpo[k] === "") corpo[k] = null; });
      ["escala", "emergencia_nome", "emergencia_telefone", "emergencia_parentesco", "plano_saude_operadora", "plano_saude_plano", "plano_saude_carteira", "plano_saude_validade"].forEach((k) => { if (corpo[k] === undefined) delete corpo[k]; else if (corpo[k] === "") corpo[k] = null; }); // B1.10: nunca tocado = não vai (antes da migration 107)
      delete corpo.ferias_ate; // B1.5: só exibição
      if (sugerida) corpo.funcao_motivo = "correcao"; // 12d.3: ligar ao modelo de mesmo nome não é promoção
      if (!funcoesOk) delete corpo.funcao_id;
      // 12d.1b: tamanhos — se a migration 027 ainda não rodou (campos não vêm do banco) e nada foi digitado, não envia
      const TAMS = ["tam_calcado", "tam_camisa", "tam_calca", "tam_luva"];
      if (!formColab.tem_tamanhos && TAMS.every((k) => !corpo[k])) TAMS.forEach((k) => delete corpo[k]);
      delete corpo.tem_tamanhos;
      if (!formColab.tem_nascimento && !corpo.data_nascimento) delete corpo.data_nascimento; // 12e.2a: antes da migration 031
      delete corpo.tem_nascimento;
      if (!formColab.tem_comp && !corpo.escolaridade && !corpo.cnh_categoria) { delete corpo.escolaridade; delete corpo.cnh_categoria; } // 12e.3: antes da migration 033
      delete corpo.tem_comp;
      // 12e.2b: login não mexido no formulário → não envia (o acesso a "Meus treinamentos" pode ter sido criado enquanto o form estava aberto)
      if (id && String(corpo.usuario_id || "") === String(formColab.usuario_original || "")) delete corpo.usuario_id;
      delete corpo.usuario_original;
      const salvo = id ? await apiService.put(`/pessoas/colaboradores/${id}`, corpo) : await apiService.post("/pessoas/colaboradores", corpo);
      // 18zl: 🪪 leitura da CNH → foto do colaborador + documento CNH (com o arquivo)
      let extraCnh = "";
      if (_cnh && (salvo?.id || id)) {
        const cid = salvo?.id || id;
        if (_cnh.foto) { try { await apiService.post(`/pessoas/colaboradores/${cid}/foto`, { base64: _cnh.foto.base64, mime: _cnh.foto.mime }); } catch (e) { extraCnh += ` (foto não salva: ${e.message})`; } }
        else if (_cnh.foto === null && formColab.foto_url) { try { await apiService.post(`/pessoas/colaboradores/${cid}/foto`, {}); } catch { /* ok */ } }
        if (_cnh.registro || _cnh.validade) { try { const r = await apiService.post(`/pessoas/colaboradores/${cid}/cnh-lida`, { numero: _cnh.registro, emitido_em: _cnh.emissao, vence_em: _cnh.validade, arquivo_base64: _cnh.arquivo?.base64, arquivo_mime: _cnh.arquivo?.mime, arquivo_nome: _cnh.arquivo?.nome });
          extraCnh += r?.ja_existia ? " A CNH já estava nos documentos." : " Documento CNH criado."; } catch (e) { extraCnh += ` (documento CNH não criado: ${e.message})`; } }
      }
      if (!_cnh && (_foto || _foto_remover) && (salvo?.id || id)) { // 18zn: 📷 trocar/tirar a foto sem ler a CNH
        try { await apiService.post(`/pessoas/colaboradores/${salvo?.id || id}/foto`, _foto ? { base64: _foto.base64, mime: _foto.mime } : {}); extraCnh += _foto ? " Foto atualizada." : " Foto retirada."; } catch (e) { extraCnh += ` (foto: ${e.message})`; }
      }
      setFormColab(null); setAviso((id ? "Colaborador atualizado." : "Colaborador cadastrado.") + extraCnh + (salvo?.avisos?.length ? ` · ${salvo.avisos.join(" · ")}` : "")); await carregar(); // Q10: desligado → avisos (acesso, EPI)
      // decisão (b): função nova/trocada → mostra a ficha com as pendências
      const novoId = salvo?.id || id;
      if (corpo.funcao_id && String(corpo.funcao_id) !== String(funcao_original || "") && novoId) await abrirFicha(novoId);
    } catch (e) { if (e.body?.existente) setCpfDup(e.body.existente); else setErro(e.message); } // 18zy: CPF repetido → modal
    finally { setSalvando(false); }
  };

  const salvarDoc = async () => {
    setSalvando(true); setErro("");
    try {
      const f = formDoc;
      const corpo = { numero: f.numero, emitido_em: f.emitido_em || null, vence_em: f.vence_em || null, responsavel_id: f.responsavel_id || null, obs: f.obs };
      if (f.arquivo) {
        if (f.arquivo.size > 10 * 1024 * 1024) throw new Error("Arquivo maior que 10 MB");
        corpo.arquivo_base64 = await lerArquivo(f.arquivo); corpo.arquivo_mime = f.arquivo.type; corpo.arquivo_nome = f.arquivo.name;
      }
      if (f.modo === "novo") {
        await apiService.post("/pessoas/documentos", { ...corpo, alvo_tipo: f.alvo_tipo, colaborador_id: f.colaborador_id || null, equipamento_id: f.equipamento_id || null, tipo_id: f.tipo_id });
      } else if (f.modo === "renovar") {
        await apiService.post(`/pessoas/documentos/${f.id}/renovar`, corpo);
      } else {
        await apiService.put(`/pessoas/documentos/${f.id}`, corpo);
      }
      setFormDoc(null); setAviso(f.modo === "renovar" ? "Documento renovado — o anterior ficou no histórico." : "Documento salvo."); await carregar();
      if (voltarFicha) { const v = voltarFicha; setVoltarFicha(null); await abrirFicha(v); }
    } catch (e) { setErro(e.message); }
    finally { setSalvando(false); }
  };

  const abrirArquivo = async (d) => {
    try { const r = await apiService.get(`/pessoas/documentos/${d.id}/arquivo`); if (r?.url) window.open(r.url, "_blank", "noopener"); }
    catch (e) { setErro(e.message); }
  };

  // ─── 12d.0: funções e ficha ──────────────────────────────────────────
  // 18zz: a ficha abre NA HORA (com "carregando…") — o clique sempre dá resposta; 2º clique não dispara outra busca;
  //   as duas consultas vão juntas; erro aparece dentro do modal com "Tentar de novo"; passou de 8 s, avisa que está demorando.
  const [fichaCarr, setFichaCarr] = useState(null); // { id, nome, foto, erro?, lento? }
  const abrindoFicha = useRef(null);
  useEffect(() => { const id = window.qfAbrirColab; if (id && modo !== "documentos") { window.qfAbrirColab = null; abrirFicha(id); } }, []); // eslint-disable-line -- B1.5: link da 👋 Beta abre a ficha
  const abrirFicha = async (colabId) => {
    if (abrindoFicha.current === String(colabId)) return;
    abrindoFicha.current = String(colabId);
    const c = colabs.find((x) => String(x.id) === String(colabId));
    setFichaCarr({ id: colabId, nome: c?.nome || "", foto: c?.foto_url || null });
    const lento = setTimeout(() => setFichaCarr((x) => (x && String(x.id) === String(colabId) ? { ...x, lento: true } : x)), 8000);
    try {
      const [f, h] = await Promise.all([apiService.get(`/pessoas/colaboradores/${colabId}/ficha`), apiService.get(`/pessoas/colaboradores/${colabId}/funcoes`).catch(() => null)]);
      if (abrindoFicha.current !== String(colabId)) return; // fechou/abriu outra no meio
      setFicha({ ...f, historico_funcoes: h?.historico || [] }); setFichaCarr(null);
    }
    catch (e) { setFichaCarr((x) => (x ? { ...x, erro: e.message || "Não consegui abrir a ficha" } : x)); }
    finally { clearTimeout(lento); abrindoFicha.current = null; }
  };
  const abrirBiblioteca = async () => {
    try { const r = await apiService.get("/pessoas/funcoes/biblioteca"); setBuscaBiblio(""); setBiblio({ modelos: r?.modelos || [], aberto: null }); }
    catch (e) { setErro(e.message); }
  };
  const importar = async (m) => {
    setSalvando(true); setErro("");
    try { await apiService.post("/pessoas/funcoes/importar", { biblioteca_id: m.id }); setBiblio(null); setAviso(`"${m.nome}" importada — ajuste à realidade da sua empresa.`); await carregar(); }
    catch (e) { setErro(e.message); }
    finally { setSalvando(false); }
  };
  const compOk = funcoes.some((x) => x.competencias !== undefined); // 12e.3: migration 033 já rodou?
  const salvarFuncao = async () => {
    setSalvando(true); setErro("");
    try {
      const f = formFuncao;
      const corpo = { nome: f.nome, descritivo: f.descritivo, requisitos: f.requisitos, documentos: f.documentos.map((codigo) => ({ codigo })),
        cbo: f.cbo, setor: f.setor, escolaridade: f.escolaridade || null, riscos: f.riscos, responde_a: f.responde_a,
        treinamentos: (f.treinamentos || []).map((codigo) => ({ codigo })),
        ...(compOk || f.cnh_categoria || (f.competencias || []).length ? { cnh_categoria: f.cnh_categoria || null, competencias: limparCompetencias(f.competencias) } : {}), // 12e.3
        epis: f.epis.map((k) => ({ tipo: k.tipo, quantidade: Number(k.quantidade) || 1, troca_dias: k.troca_dias === "" || k.troca_dias == null ? null : Number(k.troca_dias) })) };
      if (f.id) await apiService.put(`/pessoas/funcoes/${f.id}`, corpo); else await apiService.post("/pessoas/funcoes", corpo);
      setFormFuncao(null); setAviso("Função salva."); await carregar();
    } catch (e) { setErro(e.message); }
    finally { setSalvando(false); }
  };
  const novoDocDaFicha = (item) => {
    const c = ficha.colaborador; setVoltarFicha(c.id); setFicha(null);
    if (item.documento) {
      setFormDoc({ modo: "renovar", id: item.documento.id, titulo: `${item.nome} — ${c.nome}`, tipo_id: item.tipo_id, numero: "", emitido_em: "", vence_em: "", responsavel_id: item.documento.responsavel_id || "", obs: "", arquivo: null });
    } else {
      setFormDoc({ modo: "novo", alvo_tipo: "colaborador", colaborador_id: String(c.id), equipamento_id: "", tipo_id: item.tipo_id ? String(item.tipo_id) : "", numero: "", emitido_em: "", vence_em: "", responsavel_id: "", obs: "", arquivo: null });
    }
  };
  // abre o form do colaborador; se ele só tem a função em texto, sugere o modelo de mesmo nome
  const editarColab = (c) => {
    let funcao_id = c.funcao_id ? String(c.funcao_id) : "", sugerida = false;
    if (!funcao_id && c.funcao) {
      const igual = funcoes.find((f) => f.nome.trim().toLowerCase() === String(c.funcao).trim().toLowerCase());
      if (igual) { funcao_id = String(igual.id); sugerida = true; }
    }
    setFormColab({ ...c, cpf: c.cpf || "", admissao: c.admissao ? String(c.admissao).slice(0, 10) : "", usuario_id: c.usuario_id || "", usuario_original: c.usuario_id || "", telefone: c.telefone || "", email: c.email || "", funcao: c.funcao || "", obs: c.obs || "", funcao_id, funcao_original: c.funcao_id ? String(c.funcao_id) : "", sugerida, funcao_desde: new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10), funcao_motivo: "promocao",
      tem_comp: c.escolaridade !== undefined, escolaridade: c.escolaridade || "", cnh_categoria: c.cnh_categoria || "", // 12e.3
      tem_nascimento: c.data_nascimento !== undefined, data_nascimento: c.data_nascimento ? String(c.data_nascimento).slice(0, 10) : "",
      tem_tamanhos: c.tam_calcado !== undefined, tam_calcado: c.tam_calcado || "", tam_camisa: c.tam_camisa || "", tam_calca: c.tam_calca || "", tam_luva: c.tam_luva || "",
      tem_cnh: c.cnh_registro !== undefined, tem_vinculo: c.vinculo !== undefined, vinculo: c.vinculo || "proprio", rntrc: c.rntrc || "", vinculo_empresa: c.vinculo_empresa || "", vinculo_cnpj: c.vinculo_cnpj ? mascaraCnpjCpf(c.vinculo_cnpj) : "", // 18zw (18zx: com máscara)
       ...Object.fromEntries(CAMPOS_CNH.map((k) => [k, c[k] ? (/^cnh_(validade|emissao|primeira)/.test(k) ? String(c[k]).slice(0, 10) : c[k]) : ""])) }); // 18zn
  };

  const salvarNovoTipo = async () => {
    try {
      const t = await apiService.post("/pessoas/documento-tipos", novoTipo);
      setNovoTipo(null); await carregar();
      setFormDoc((f) => (f ? { ...f, tipo_id: String(t.id) } : f));
    } catch (e) { setErro(e.message); }
  };

  const excluir = (titulo, texto, acao) => setConfirmar({ titulo, texto, acao });
  const executarConfirmar = async () => {
    const c = confirmar; setConfirmar(null);
    try { const msg = await c.acao(); setAviso(msg || "Feito."); await carregar(); } catch (e) { setErro(e.message); }
  };

  // sugere o vencimento pela validade padrão do tipo quando a emissão é preenchida
  const sugerirVencimento = (f, emitido, tipoId) => {
    const tipo = (config.tipos || []).find((t) => String(t.id) === String(tipoId ?? f.tipo_id));
    if (emitido && tipo?.validade_meses_padrao && !f.vence_em_manual) return somaMeses(emitido, tipo.validade_meses_padrao);
    return f.vence_em;
  };

  // ─── visual ───────────────────────────────────────────────────────────
  const tab = (id, l, em_breve) => (
    <button key={id} onClick={() => !em_breve && setAba(id)} disabled={em_breve}
      style={{ background: "none", border: "none", borderBottom: `2px solid ${aba === id ? C.accent : "transparent"}`, color: em_breve ? C.muted : aba === id ? C.text : C.textSub,
        padding: "10px 4px", marginRight: 22, fontSize: 14, fontWeight: aba === id ? 700 : 500, cursor: em_breve ? "default" : "pointer", fontFamily: "inherit" }}>
      {l}{em_breve && <span style={{ fontSize: 10, marginLeft: 6, color: C.muted }}>em breve</span>}
    </button>
  );
  const campo = (rotulo, el, larg) => (
    <label style={{ display: "block", minWidth: 0, ...(larg ? { flex: larg } : {}) }}><span style={s.label}>{rotulo}</span>{el}</label>
  );
  const sel = { ...s.input, width: "auto", minWidth: 150, padding: "7px 10px", fontSize: 12 };
  const modal = (conteudo, fechar, largura = 600) => (
    <div onClick={() => !salvando && fechar()} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.6)", display: "flex", alignItems: "flex-start", justifyContent: "center", zIndex: 70, overflowY: "auto", padding: "40px 16px" }}>
      <div onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" style={{ ...s.card, width: `min(${largura}px, 100%)`, padding: 24, background: C.surface }}>{conteudo}</div>
    </div>
  );
  // 18zq: linha de documento (lista agrupada e ficha do colaborador) — semDono: o grupo/ficha já diz de quem é
  const linhaDoc = (d, ultimo, semDono = false, soLeitura = false) => (
                <div key={d.id} style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", padding: "12px 16px", borderBottom: ultimo ? "none" : `1px solid ${C.border}`, opacity: d.substituido_por || d.colaborador_desligado ? 0.55 : 1 }}>
                  <div style={{ flex: "2 1 220px", minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{d.tipo_nome}{d.numero ? <span style={{ color: C.muted, fontWeight: 400 }}> · nº {d.numero}</span> : ""}</div>
                    <div style={{ fontSize: 12, color: C.textSub }}>
                      {semDono ? "" : <>{d.alvo_tipo === "colaborador" ? "👤" : d.alvo_tipo === "equipamento" ? "⚙" : "🏢"} {d.alvo_nome}</>}
                      {d.colaborador_desligado ? " (desligado)" : ""}{d.responsavel_id ? ` · resp.: ${nomeUsuario(d.responsavel_id) || "—"}` : ""}
                    </div>
                  </div>
                  <div style={{ flex: "1 1 140px", fontSize: 12, color: C.textSub }}>
                    {d.emitido_em ? <>Emitido {dataBR(d.emitido_em)}<br /></> : null}Vence <b style={{ color: C.text }}>{d.vence_em ? dataBR(d.vence_em) : "—"}</b>
                  </div>
                  <div style={{ flex: "0 0 auto" }}>{d.substituido_por ? <span style={s.tag(C.muted)}>Renovado</span> : situacaoTag(d)}</div>
                  <div style={{ display: "flex", gap: 6, flex: "0 0 auto" }}>
                    {d.tem_arquivo && <button onClick={() => abrirArquivo(d)} title={d.arquivo_nome || "Abrir arquivo"} style={{ ...s.btn(false), cursor: "pointer", padding: "5px 10px", fontSize: 12, color: C.accent }}>📎 Abrir</button>}
                    {editar && !soLeitura && !d.substituido_por && <button onClick={() => setFormDoc({ modo: "renovar", id: d.id, titulo: `${d.tipo_nome} — ${d.alvo_nome}`, tipo_id: d.tipo_id, numero: "", emitido_em: "", vence_em: "", responsavel_id: d.responsavel_id || "", obs: "", arquivo: null })}
                      style={{ ...s.btn(false), cursor: "pointer", padding: "5px 10px", fontSize: 12, color: C.success }}>↻ Renovar</button>}
                    {editar && !soLeitura && <button onClick={() => setFormDoc({ modo: "editar", id: d.id, titulo: `${d.tipo_nome} — ${d.alvo_nome}`, tipo_id: d.tipo_id, numero: d.numero || "", emitido_em: d.emitido_em ? String(d.emitido_em).slice(0, 10) : "", vence_em: d.vence_em ? String(d.vence_em).slice(0, 10) : "", vence_em_manual: true, responsavel_id: d.responsavel_id || "", obs: d.obs || "", arquivo: null, arquivo_atual: d.arquivo_nome })}
                      style={{ ...s.btn(false), cursor: "pointer", padding: "5px 10px", fontSize: 12, color: C.text }}>Editar</button>}
                    {editar && !soLeitura && <button onClick={() => excluir("Excluir documento", `Excluir ${d.tipo_nome} de ${d.alvo_nome}? O arquivo anexo também é apagado. Use só para cadastro errado — para documento novo, use “Renovar”.`, async () => { await apiService.delete(`/pessoas/documentos/${d.id}`); return "Documento excluído."; })}
                      style={{ ...s.btn(false), cursor: "pointer", padding: "5px 10px", fontSize: 12, color: C.danger }}>Excluir</button>}
                  </div>
                </div>
  );
  const situacaoTag = (d) => {
    const cfg = SITUACAO_DOC[d.situacao] || SITUACAO_DOC.ok;
    const extra = d.situacao === "vencido" ? ` há ${-d.dias} d` : d.situacao === "vence_30" ? (d.dias === 0 ? " — hoje" : ` — ${d.dias} d`) : "";
    return <span style={s.tag(cfg.c)}>{cfg.l}{extra}</span>;
  };

  return (
    <div style={{ padding: "20px 24px" }}>
      <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 700 }}>{modo === "documentos" ? "📁 Documentos" : "👷 Pessoas"}</h2>
      <div style={{ fontSize: 12, color: C.textSub, marginBottom: 12 }}>{modo === "documentos" ? "Documentos com vencimento de pessoas, equipamentos e da empresa (o sistema avisa antes de vencer) e os documentos de gestão do sistema da qualidade." : "Colaboradores (com ou sem login no sistema), funções, EPI, treinamentos, multas e disciplinar. Os documentos de cada um estão na ficha (📋) e no menu 📁 Documentos."}</div>
      {modo !== "documentos" && <div style={{ borderBottom: `1px solid ${C.border}`, marginBottom: 18 }}>
        {tab("colaboradores", "👥 Colaboradores")}{tab("funcoes", "👔 Funções")}{tab("ferias", "🏖 Férias")}{moduloAtivo("epi") && tab("epi", "🦺 EPI")}{moduloAtivo("treinamentos") && tab("treinamentos", "🎓 Treinamentos")}{moduloAtivo("multas") && tab("multas", "🚦 Multas")}{/* 18t: aba some sem o módulo */}{editar && tab("disciplinar", "⚖ Disciplinar")}
      </div>}

      {aviso && <div style={{ ...s.card, padding: 12, marginBottom: 12, borderColor: C.success, color: C.success }}>✓ {aviso}</div>}
      {erro && <div style={{ ...s.card, padding: 12, marginBottom: 12, borderColor: C.danger, color: C.danger }}>⚠ <TextoComPlano texto={erro} C={C} /></div>}
      {carregando && <div style={{ color: C.muted, marginBottom: 12 }}>Carregando…</div>}

      {/* ─── DOCUMENTOS ─── */}
      {/* 18zr: abas do 📁 Documentos — 👤 Pessoas · 🚜 Equipamentos · 🏢 Licenças e certificados · 📘 Gestão */}
      {aba === "documentos" && modo === "documentos" && (() => {
        const cont = (k) => { const l = docs.filter((d) => d.alvo_tipo === k && !d.substituido_por); const v = l.filter((d) => d.situacao === "vencido" || d.situacao === "vence_30").length; return v ? <span style={{ ...s.tag(C.warn), marginLeft: 6 }}>{v}</span> : null; };
        const bt = (k, l) => <button key={k} type="button" onClick={() => { setAbaDoc(k); if (k !== "gestao") { setFiltroAlvo(k); if (k !== "colaborador") setFiltroColab(""); } }}
          style={{ background: "none", border: "none", borderBottom: `2px solid ${abaDoc === k ? C.accent : "transparent"}`, color: abaDoc === k ? C.text : C.textSub, fontWeight: abaDoc === k ? 700 : 500, padding: "8px 12px", cursor: "pointer", fontSize: 13.5, fontFamily: "inherit" }}>{l}{k !== "gestao" && cont(k)}</button>;
        return <div style={{ borderBottom: `1px solid ${C.border}`, marginBottom: 16, display: "flex", flexWrap: "wrap" }}>{bt("colaborador", "👤 Pessoas")}{bt("equipamento", "🚜 Equipamentos")}{bt("empresa", "🏢 Licenças e certificados")}{bt("gestao", "📘 Gestão")}</div>;
      })()}
      {aba === "documentos" && modo === "documentos" && abaDoc === "gestao" && <DocumentosGestao C={C} s={s} onErro={setErro} onAviso={setAviso} />}
      {aba === "documentos" && !(modo === "documentos" && abaDoc === "gestao") && (
        <>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
            {["vencido", "vence_30", "ok"].map((k) => ({ k, n: modo === "documentos" ? docs.filter((d) => d.alvo_tipo === filtroAlvo && !d.substituido_por && (k === "ok" ? !["vencido", "vence_30"].includes(d.situacao) : d.situacao === k)).length : resumo[k] || 0 })).map(({ k, n }) => (
              <button key={k} onClick={() => setFiltroSit(filtroSit === k ? "" : k)}
                style={{ ...s.card, padding: "10px 16px", cursor: "pointer", borderColor: filtroSit === k ? SITUACAO_DOC[k].c : C.border, background: filtroSit === k ? `${SITUACAO_DOC[k].c}18` : C.surface, textAlign: "left", fontFamily: "inherit", color: C.text }}>
                <div style={{ fontSize: 22, fontWeight: 700, color: SITUACAO_DOC[k].c }}>{n}</div>
                <div style={{ fontSize: 11, color: C.textSub }}>{SITUACAO_DOC[k].l}</div>
              </button>
            ))}
            <div style={{ flex: 1 }} />
            {editar && <button onClick={() => setFormDoc({ modo: "novo", alvo_tipo: modo === "documentos" ? filtroAlvo || "colaborador" : "colaborador", colaborador_id: filtroColab || "", equipamento_id: "", tipo_id: "", numero: "", emitido_em: "", vence_em: "", responsavel_id: "", obs: "", arquivo: null })}
              style={{ ...s.btn(true), cursor: "pointer", alignSelf: "center" }}>＋ Novo documento</button>}
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12, alignItems: "center" }}>
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome, tipo ou número…" style={{ ...s.input, maxWidth: 280, padding: "7px 10px", fontSize: 12 }} />
            {modo !== "documentos" && <select value={filtroAlvo} onChange={(e) => setFiltroAlvo(e.target.value)} style={sel}>
              <option value="">Pessoas, equipamentos e empresa</option>
              {Object.entries(ALVO).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>}
            {(modo !== "documentos" || filtroAlvo === "colaborador") && <select value={filtroColab} onChange={(e) => setFiltroColab(e.target.value)} style={sel}>
              <option value="">Todos os colaboradores</option>
              {colabs.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>}
            <label style={{ fontSize: 12, color: C.textSub, display: "flex", gap: 6, alignItems: "center", cursor: "pointer" }}>
              <input type="checkbox" checked={historico} onChange={(e) => setHistorico(e.target.checked)} /> Mostrar renovados (histórico)
            </label>
          </div>

          {docsFiltrados.length === 0 && !carregando ? (
            <div style={{ ...s.card, padding: 28, textAlign: "center", color: C.textSub }}>
              {docs.length === 0 ? <>Nenhum documento ainda. Cadastre CNH, CRLV, alvará… e o sistema avisa antes de vencer.</> : "Nenhum documento com esses filtros."}
            </div>
          ) : (
            <div style={{ ...s.card, overflow: "hidden" }}>
              {/* 18zq: AGRUPADO POR DONO — 👤 cada pessoa · 🚜 cada equipamento · 🏢 empresa; quem tem vencido/vencendo abre sozinho */}
              {grupos.map((g, gi) => { const aberto = gruposAbertos[g.chave] ?? (g.vencido + g.vence_30 > 0 || !!busca.trim() || !!filtroColab || grupos.length <= 3);
                return <div key={g.chave} style={{ borderBottom: gi < grupos.length - 1 ? `1px solid ${C.border}` : "none" }}>
                  <button type="button" onClick={() => setGruposAbertos({ ...gruposAbertos, [g.chave]: !aberto })} style={{ width: "100%", display: "flex", gap: 10, alignItems: "center", padding: "11px 16px", background: aberto ? C.bg : "transparent", border: "none", cursor: "pointer", color: C.text, fontFamily: "inherit", textAlign: "left", flexWrap: "wrap" }}>
                    <span style={{ color: C.muted, width: 12 }}>{aberto ? "▾" : "▸"}</span>
                    <span style={{ fontWeight: 700, fontSize: 13.5, flex: "1 1 200px" }}>{g.icone} {g.nome}{g.desligado ? <span style={{ color: C.muted, fontWeight: 400 }}> (desligado)</span> : ""}</span>
                    <span style={{ fontSize: 12, color: C.textSub }}>{g.docs.length} documento(s)</span>
                    {g.vencido > 0 && <span style={s.tag(SITUACAO_DOC.vencido.c)}>{g.vencido} vencido(s)</span>}
                    {g.vence_30 > 0 && <span style={s.tag(SITUACAO_DOC.vence_30.c)}>{g.vence_30} vencendo</span>}
                    {!g.vencido && !g.vence_30 && <span style={s.tag(SITUACAO_DOC.ok.c)}>em dia</span>}
                  </button>
                  {aberto && <div style={{ paddingLeft: 12 }}>{g.docs.map((d, i) => linhaDoc(d, i === g.docs.length - 1, true))}</div>}
                </div>; })}
            </div>
          )}
        </>
      )}

      {/* ─── COLABORADORES ─── */}
      {aba === "colaboradores" && (
        <>
          <div style={{ display: "flex", marginBottom: 14 }}>
            <div style={{ fontSize: 12, color: C.textSub, alignSelf: "center" }}>Motoristas, ajudantes, mecânicos… não precisam ter login. Quem tem pode ser ligado ao usuário.</div>
            <div style={{ flex: 1 }} />
            {editar && <button onClick={() => setFormColab({ nome: "", cpf: "", funcao: "", funcao_id: "", funcao_original: "", tam_calcado: "", tam_camisa: "", tam_calca: "", tam_luva: "", admissao: "", data_nascimento: "", escolaridade: "", cnh_categoria: "", situacao: "ativo", telefone: "", email: "", usuario_id: "", obs: "" })} style={{ ...s.btn(true), cursor: "pointer" }}>＋ Novo colaborador</button>}
          </div>
          <CardAniversariantes C={C} s={s} />
          {colabs.length === 0 && !carregando ? (
            <div style={{ ...s.card, padding: 28, textAlign: "center", color: C.textSub }}>Nenhum colaborador cadastrado.</div>
          ) : (
            <div style={{ ...s.card, overflow: "hidden" }}>
              {colabs.map((c, i) => (
                <div key={c.id} title="Abrir a ficha" onClick={(e) => { if (!e.target.closest("button, a, input, select, label")) abrirFicha(c.id); }} /* 18zz.1: a linha toda abre a ficha */
                  onMouseEnter={(e) => { e.currentTarget.style.background = C.bg; }} onMouseLeave={(e) => { e.currentTarget.style.background = ""; }}
                  style={{ cursor: "pointer", display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", padding: "12px 16px", borderBottom: i < colabs.length - 1 ? `1px solid ${C.border}` : "none", opacity: c.situacao === "desligado" ? 0.55 : 1 }}>
                  {c.foto_url && <img src={c.foto_url} alt="" style={{ width: 36, height: 44, objectFit: "cover", borderRadius: 6, flexShrink: 0 }} />}{/* 18zl */}
                  <div style={{ flex: "2 1 220px" }}>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{c.nome} {c.vinculo === "agregado" && <span style={s.tag(C.accent)}>🚚 Agregado</span>}{c.vinculo === "terceiro" && <span style={s.tag(C.muted)}>Terceiro</span>} {c.situacao !== "ativo" && <span style={s.tag(C.muted)}>{SITUACAO_COLAB[c.situacao]}</span>}{c.ferias_ate && <span style={s.tag("#22c55e")} title="Férias lançadas em Pessoas → 🏖 Férias">🏖 férias até {String(c.ferias_ate).slice(0, 10).split("-").reverse().join("/")}</span>}</div>
                    <div style={{ fontSize: 12, color: C.textSub }}>{c.funcao_nome || c.funcao || "Sem função"}{c.funcao && !c.funcao_id && funcoesOk ? <span style={{ color: C.muted }}> (sem modelo)</span> : ""}{c.cpf ? ` · CPF ${c.cpf}` : ""}{!c.cpf && <span style={{ color: "#f59e0b" }}> · ⚠ sem CPF</span>}{[c.tam_calcado && `👟 ${c.tam_calcado}`, c.tam_camisa && `👕 ${c.tam_camisa}`, c.tam_calca && `👖 ${c.tam_calca}`, c.tam_luva && `🧤 ${c.tam_luva}`].filter(Boolean).map((t) => ` · ${t}`).join("")}{c.usuario_id ? ` · login: ${nomeUsuario(c.usuario_id) || "—"}` : ""}</div>
                  </div>
                  <button onClick={() => abrirFicha(c.id)} title="Abrir a ficha com os documentos"
                    style={{ background: "none", border: "none", cursor: "pointer", fontSize: 12, color: C.textSub, fontFamily: "inherit", flex: "1 1 160px", textAlign: "left" }}>
                    📄 {c.documentos} documento(s)
                    {c.vencidos > 0 && <span style={{ color: SITUACAO_DOC.vencido.c }}> · {c.vencidos} vencido(s)</span>}
                    {c.a_vencer > 0 && <span style={{ color: SITUACAO_DOC.vence_30.c }}> · {c.a_vencer} a vencer</span>}
                  </button>
                  {funcoesOk && (
                    c.selo ? (() => {
                      const sl = SELO[c.selo.nivel] || SELO.em_andamento;
                      return (
                        <button onClick={() => abrirFicha(c.id)} title="Abrir a ficha: função, documentos e EPIs"
                          style={{ ...s.btn(false), cursor: "pointer", padding: "5px 10px", fontSize: 12, color: C.text, borderColor: sl.c, textAlign: "left" }}>
                          {c.selo.nivel === "sem_funcao"
                            ? <span style={{ color: sl.c, fontWeight: 700 }}>{sl.i} {sl.l}</span>
                            : <span style={{ color: sl.c, fontWeight: 700 }}>{sl.i} {c.selo.geral}%{c.selo.faltam ? ` · faltam ${c.selo.faltam}` : c.selo.total ? "" : " · nada exigido"}</span>}
                          {c.selo.pilares.length > 0 && <span style={{ color: C.textSub }}> · {c.selo.pilares.map((p) => `${PILAR[p.pilar]?.i || ""} ${p.feitos}/${p.total}`).join("  ")}</span>}
                          {c.selo.vencidos > 0 && <span style={{ color: sl.c }}> · {c.selo.vencidos} vencido(s)</span>}
                        </button>
                      );
                    })() : (
                    <button onClick={() => abrirFicha(c.id)} title="Documentos exigidos pela função × o que ele tem"
                      style={{ ...s.btn(false), cursor: "pointer", padding: "5px 10px", fontSize: 12, color: c.pendencias > 0 ? SITUACAO_FICHA.falta.c : C.text, borderColor: c.pendencias > 0 ? SITUACAO_FICHA.falta.c : undefined }}>
                      📋 Ficha{c.pendencias > 0 ? ` · ${c.pendencias} pendência(s)` : c.exigidos > 0 ? " · completa" : ""}
                    </button>)
                  )}
                  {editar && (
                    <div style={{ display: "flex", gap: 6 }}>
                      <button onClick={() => editarColab(c)}
                        style={{ ...s.btn(false), cursor: "pointer", padding: "5px 10px", fontSize: 12, color: C.text }}>Editar</button>
                      <button onClick={() => excluir("Excluir colaborador", `Excluir ${c.nome}? Só é possível se não houver documentos — com documentos, marque como “Desligado” para guardar o histórico.`, async () => { await apiService.delete(`/pessoas/colaboradores/${c.id}`); return "Colaborador excluído."; })}
                        style={{ ...s.btn(false), cursor: "pointer", padding: "5px 10px", fontSize: 12, color: C.danger }}>Excluir</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ─── FUNÇÕES (12d.0) ─── */}
      {aba === "funcoes" && (
        !funcoesOk ? (
          <div style={{ ...s.card, padding: 24, color: C.textSub }}>Rode a migration <b>024_funcoes.sql</b> no Supabase para usar as funções.</div>
        ) : (
          <>
            <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap", alignItems: "center" }}>
              <div style={{ fontSize: 12, color: C.textSub, flex: "1 1 300px" }}>Cada função tem o descritivo do cargo (ISO) e os documentos exigidos. Ao ligar a função ao colaborador, a ficha dele mostra o que falta e o que está vencendo.</div>
              {editar && <button onClick={abrirBiblioteca} style={{ ...s.btn(false), cursor: "pointer", color: C.accent }}>📚 Importar da biblioteca</button>}
              {editar && <button onClick={() => setFormFuncao({ nome: "", descritivo: "", requisitos: "", documentos: [], cbo: "", setor: "", escolaridade: "", riscos: [], responde_a: "", epis: [], treinamentos: [], cnh_categoria: "", competencias: [] })} style={{ ...s.btn(true), cursor: "pointer" }}>＋ Nova função</button>}
            </div>
            {funcoes.length > 0 && <input value={buscaFuncao} onChange={(e) => setBuscaFuncao(e.target.value)} placeholder="🔍 Buscar função, atividade ou documento…" style={{ ...s.input, maxWidth: 360, padding: "7px 10px", fontSize: 12, marginBottom: 12 }} />}
            {funcoes.length > 0 && !funcoes.some((f) => casaFuncao(f, buscaFuncao)) && <div style={{ ...s.card, padding: 20, textAlign: "center", color: C.textSub, marginBottom: 10 }}>Nenhuma função com “{buscaFuncao}”. {editar && "Tente 📚 Importar da biblioteca."}</div>}
            {funcoes.length === 0 ? (
              <div style={{ ...s.card, padding: 28, textAlign: "center", color: C.textSub }}>Nenhuma função ainda. Comece importando da biblioteca do QuotaFlow (motorista, mecânico, eletricista…) e adapte à sua empresa.</div>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {funcoes.filter((f) => casaFuncao(f, buscaFuncao)).map((f) => (
                  <div key={f.id} style={{ ...s.card, padding: "12px 16px" }}>
                    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                      <div onClick={() => setAbertas((a) => { const n = new Set(a); n.has(f.id) ? n.delete(f.id) : n.add(f.id); return n; })} style={{ flex: "1 1 220px", minWidth: 0, cursor: "pointer" }} title="Abrir / fechar detalhes">
                        <div style={{ fontWeight: 700, fontSize: 14 }}><span style={{ color: C.muted, display: "inline-block", width: 16 }}>{abertas.has(f.id) || buscaFuncao.trim() ? "▾" : "▸"}</span>{f.nome}</div>
                        <div style={{ fontSize: 12, color: C.textSub, paddingLeft: 16 }}>👥 {f.colaboradores} colaborador(es){f.origem_nome ? " · 📚 biblioteca" : " · criada pela empresa"}{resumoFuncao(f) ? <span style={{ color: C.muted }}> · {resumoFuncao(f)}</span> : ""}</div>
                      </div>
                      {f.versao_nova && editar && <button onClick={() => setConfirmar({ titulo: "Atualizar da biblioteca", botao: "Atualizar", cor: C.accent, texto: `O modelo “${f.origem_nome}” tem uma versão nova. Atualizar troca o descritivo, os requisitos e os documentos exigidos de “${f.nome}” pelos do modelo (o nome fica). O que você ajustou nesses campos será substituído.`, acao: async () => { await apiService.post(`/pessoas/funcoes/${f.id}/atualizar`); return "Função atualizada com a versão nova da biblioteca."; } })}
                        style={{ ...s.btn(false), cursor: "pointer", padding: "5px 10px", fontSize: 12, color: "#a78bfa", borderColor: "#a78bfa" }}>✨ Versão nova na biblioteca</button>}
                      {editar && <button onClick={() => setFormFuncao({ id: f.id, nome: f.nome, descritivo: f.descritivo || "", requisitos: f.requisitos || "", documentos: (f.documentos || []).map((d) => d.codigo), cbo: f.cbo || "", setor: f.setor || "", escolaridade: f.escolaridade || "", riscos: f.riscos || [], responde_a: f.responde_a || "", epis: (f.epis || []).map((k) => ({ ...k, troca_dias: k.troca_dias ?? "" })), treinamentos: (f.treinamentos || []).map((t) => t.codigo), cnh_categoria: f.cnh_categoria || "", competencias: (f.competencias || []).map((c) => ({ ...c, reavaliar_meses: c.reavaliar_meses ?? "", nivel_esperado: c.nivel_esperado || 3, treinamentos: c.treinamentos || [] })) })} style={{ ...s.btn(false), cursor: "pointer", padding: "5px 10px", fontSize: 12, color: C.text }}>Editar</button>}
                      {editar && <button onClick={() => excluir("Excluir função", `Excluir “${f.nome}”? Só é possível se nenhum colaborador estiver com essa função.`, async () => { await apiService.delete(`/pessoas/funcoes/${f.id}`); return "Função excluída."; })}
                        style={{ ...s.btn(false), cursor: "pointer", padding: "5px 10px", fontSize: 12, color: C.danger }}>Excluir</button>}
                    </div>
                    {(abertas.has(f.id) || buscaFuncao.trim()) && <div style={{ paddingLeft: 16 }}>{infoFuncao(f, { completo: true })}</div>}
                  </div>
                ))}
              </div>
            )}
          </>
        )
      )}

      {/* ─── Treinamentos (12e.1) ─── */}
      {aba === "ferias" && <TelaFerias C={C} s={s} modal={modal} campo={campo} colabs={colabs} editar={editar} excluir={excluir} onAviso={setAviso} onErro={setErro} />}{/* B1.5 */}
      {aba === "disciplinar" && editar && <TelaDisciplinar C={C} s={s} modal={modal} campo={campo} colabs={colabs} onAviso={setAviso} onErro={setErro} />}
      {aba === "multas" && moduloAtivo("multas") && <TelaMultas C={C} s={s} modal={modal} campo={campo} colabs={colabs} onAviso={setAviso} onErro={setErro} />}
      {aba === "treinamentos" && moduloAtivo("treinamentos") && <TelaTreinamentos C={C} s={s} modal={modal} campo={campo} colabs={colabs} onAviso={setAviso} onErro={setErro} onMudou={carregar} />}

      {/* ─── EPI (12d.1) ─── */}
      {aba === "epi" && moduloAtivo("epi") && <TelaEpi C={C} s={s} funcoes={funcoes} listas={listas} modal={modal} campo={campo} onAviso={setAviso} onErro={setErro} onFuncoesMudou={carregar} />}

      {/* ─── modal função ─── */}
      {formFuncao && modal(<>
        <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 16 }}>{formFuncao.id ? "Editar função" : "Nova função"}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {campo("NOME DA FUNÇÃO", <input value={formFuncao.nome} onChange={(e) => setFormFuncao({ ...formFuncao, nome: e.target.value })} placeholder="ex.: Motorista carreteiro" style={s.input} />)}
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {campo("CBO (OPCIONAL)", <input value={formFuncao.cbo} onChange={(e) => setFormFuncao({ ...formFuncao, cbo: e.target.value })} placeholder="7825-10" style={s.input} />, "1 1 120px")}
            {campo("SETOR / ÁREA", <input value={formFuncao.setor} onChange={(e) => setFormFuncao({ ...formFuncao, setor: e.target.value })} placeholder="Oficina, tráfego, armazém…" list="qf-setores" style={s.input} />, "2 1 200px")}
          </div>
          <datalist id="qf-setores">{[...new Set(funcoes.map((f) => f.setor).filter(Boolean))].map((x) => <option key={x} value={x} />)}</datalist>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {campo("ESCOLARIDADE MÍNIMA", <select value={formFuncao.escolaridade} onChange={(e) => setFormFuncao({ ...formFuncao, escolaridade: e.target.value })} style={s.input}>
              <option value="">Não definida</option>{listas.escolaridades.map((x) => <option key={x.codigo} value={x.codigo}>{x.nome}</option>)}</select>, "1 1 180px")}
            {campo("CNH MÍNIMA", <select value={formFuncao.cnh_categoria || ""} onChange={(e) => setFormFuncao({ ...formFuncao, cnh_categoria: e.target.value })} style={s.input}>
              <option value="">Não exige</option>{listas.cnh_categorias.map((x) => <option key={x} value={x}>{x}{x === "E" ? " (cobre B, C, D)" : x === "D" ? " (cobre B, C)" : x === "C" ? " (cobre B)" : ""}</option>)}</select>, "1 1 130px")}
            {campo("RESPONDE A (SUPERIOR IMEDIATO)", <input value={formFuncao.responde_a} onChange={(e) => setFormFuncao({ ...formFuncao, responde_a: e.target.value })} placeholder="Supervisor de tráfego…" list="qf-cargos" style={s.input} />, "2 1 200px")}
          </div>
          <datalist id="qf-cargos">{funcoes.filter((f) => f.id !== formFuncao.id).map((f) => <option key={f.id} value={f.nome} />)}</datalist>
          {campo("DESCRITIVO (ATIVIDADES E RESPONSABILIDADES)", <textarea rows={6} value={formFuncao.descritivo} onChange={(e) => setFormFuncao({ ...formFuncao, descritivo: e.target.value })} style={{ ...s.input, resize: "vertical" }} />)}
          {campo("REQUISITOS (ESCOLARIDADE, EXPERIÊNCIA, HABILITAÇÃO)", <textarea rows={3} value={formFuncao.requisitos} onChange={(e) => setFormFuncao({ ...formFuncao, requisitos: e.target.value })} style={{ ...s.input, resize: "vertical" }} />)}
          <div>
            <span style={s.label}>DOCUMENTOS EXIGIDOS</span>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {tiposPorAlvo("colaborador").map((t) => {
                const on = formFuncao.documentos.includes(t.codigo);
                return (
                  <label key={t.codigo} style={{ ...s.tag(on ? C.accent : C.muted), cursor: "pointer", padding: "6px 10px", fontSize: 12, display: "flex", gap: 6, alignItems: "center" }}>
                    <input type="checkbox" checked={on} onChange={() => setFormFuncao({ ...formFuncao, documentos: on ? formFuncao.documentos.filter((c) => c !== t.codigo) : [...formFuncao.documentos, t.codigo] })} />
                    {t.nome}
                  </label>
                );
              })}
            </div>
            <div style={{ fontSize: 11, color: C.muted, marginTop: 6 }}>Precisa de outro (NR-35, curso de empilhadeira…)? Crie em ＋ Novo documento → ＋ Outro tipo, de “Pessoa”.</div>
          </div>
          <EditorCompetencias valor={formFuncao.competencias || []} onChange={(v) => setFormFuncao((f) => ({ ...f, competencias: v }))} sugestoes={listas.sugestoes_competencias} treinamentos={listas.treinamentos}
            ui={{ text: C.text, sub: C.textSub, border: C.border, accent: C.accent, danger: C.danger, input: s.input, label: s.label, tag: s.tag }} />
          <div>
            <span style={s.label}>TREINAMENTOS EXIGIDOS</span>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {listas.treinamentos.length === 0 && <span style={{ fontSize: 12, color: C.muted }}>Nenhum treinamento no catálogo — cadastre em 🎓 Treinamentos → 📚 Catálogo.</span>}
              {listas.treinamentos.map((t) => {
                const on = (formFuncao.treinamentos || []).includes(t.codigo);
                return (
                  <label key={t.codigo} style={{ ...s.tag(on ? "#ec4899" : C.muted), cursor: "pointer", padding: "6px 10px", fontSize: 12, display: "flex", gap: 6, alignItems: "center" }}>
                    <input type="checkbox" checked={on} onChange={() => setFormFuncao({ ...formFuncao, treinamentos: on ? formFuncao.treinamentos.filter((c) => c !== t.codigo) : [...(formFuncao.treinamentos || []), t.codigo] })} />
                    {t.nome}
                  </label>
                );
              })}
            </div>
          </div>
          <div>
            <span style={s.label}>RISCOS DA FUNÇÃO (PGR)</span>
            {[...new Set(listas.riscos.map((r) => r.grupo))].map((g) => (
              <div key={g} style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontSize: 11, color: COR_GRUPO[g] || C.muted, width: 78, fontWeight: 600 }}>{g}</span>
                {listas.riscos.filter((r) => r.grupo === g).map((r) => {
                  const on = formFuncao.riscos.includes(r.codigo);
                  return (
                    <label key={r.codigo} style={{ ...s.tag(on ? COR_GRUPO[g] : C.muted), cursor: "pointer", padding: "5px 9px", fontSize: 12, display: "flex", gap: 5, alignItems: "center" }}>
                      <input type="checkbox" checked={on} onChange={() => setFormFuncao({ ...formFuncao, riscos: on ? formFuncao.riscos.filter((c) => c !== r.codigo) : [...formFuncao.riscos, r.codigo] })} />
                      {r.nome}
                    </label>
                  );
                })}
              </div>
            ))}
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <span style={{ ...s.label, marginBottom: 0 }}>KIT DE EPI DA FUNÇÃO</span>
              <div style={{ flex: 1 }} />
              <button type="button" disabled={!formFuncao.riscos.length || !sugerirKit(formFuncao).length} onClick={() => setFormFuncao({ ...formFuncao, epis: [...formFuncao.epis, ...sugerirKit(formFuncao)] })}
                title={formFuncao.riscos.length ? "Acrescenta os EPIs indicados para os riscos marcados" : "Marque os riscos primeiro"}
                style={{ ...s.btn(false), cursor: "pointer", padding: "5px 10px", fontSize: 12, color: "#a78bfa", borderColor: "#a78bfa", opacity: !formFuncao.riscos.length || !sugerirKit(formFuncao).length ? 0.45 : 1 }}>✨ Sugerir pelos riscos</button>
              <button type="button" onClick={() => setFormFuncao({ ...formFuncao, epis: [...formFuncao.epis, { tipo: "", quantidade: 1, troca_dias: "" }] })} style={{ ...s.btn(false), cursor: "pointer", padding: "5px 10px", fontSize: 12, color: C.accent }}>＋ EPI</button>
            </div>
            {formFuncao.epis.length === 0 && <div style={{ fontSize: 12, color: C.muted }}>Nenhum EPI no kit. Marque os riscos e use “✨ Sugerir pelos riscos”, ou adicione um a um.</div>}
            {formFuncao.epis.map((k, i) => {
              const muda = (campoK, v) => setFormFuncao({ ...formFuncao, epis: formFuncao.epis.map((x, j) => (j === i ? { ...x, [campoK]: v } : x)) });
              return (
                <div key={i} style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6, flexWrap: "wrap" }}>
                  <select value={k.tipo} onChange={(e) => muda("tipo", e.target.value)} style={{ ...s.input, flex: "3 1 200px", padding: "7px 10px", fontSize: 12 }}>
                    <option value="">Tipo de EPI…</option>
                    {listas.tipos_epi.filter((t) => t.codigo === k.tipo || !formFuncao.epis.some((x) => x.tipo === t.codigo)).map((t) => <option key={t.codigo} value={t.codigo}>{t.nome}</option>)}
                  </select>
                  <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: C.textSub }}>qtd
                    <input type="number" min={1} max={99} value={k.quantidade} onChange={(e) => muda("quantidade", e.target.value)} style={{ ...s.input, width: 56, padding: "6px 8px", fontSize: 12 }} /></label>
                  <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: C.textSub }}>troca (dias)
                    <input type="number" min={1} max={3650} value={k.troca_dias} onChange={(e) => muda("troca_dias", e.target.value)} placeholder="—" style={{ ...s.input, width: 70, padding: "6px 8px", fontSize: 12 }} /></label>
                  <button type="button" onClick={() => setFormFuncao({ ...formFuncao, epis: formFuncao.epis.filter((_, j) => j !== i) })} title="Tirar do kit" style={{ background: "none", border: "none", color: C.danger, cursor: "pointer", fontSize: 16 }}>×</button>
                </div>
              );
            })}
            <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>A sugestão é um ponto de partida — confirme com o PGR/SESMT da empresa. A troca vale para o kit desta função (se vazio, usa a do item de EPI).</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
          <button onClick={() => setFormFuncao(null)} style={{ ...s.btn(false), cursor: "pointer", flex: 1, color: C.text }}>Cancelar</button>
          <button onClick={salvarFuncao} disabled={salvando || !formFuncao.nome.trim()} style={{ ...s.btn(!salvando && !!formFuncao.nome.trim()), flex: 1 }}>{salvando ? "Salvando…" : "Salvar"}</button>
        </div>
      </>, () => setFormFuncao(null), 640)}

      {/* ─── modal biblioteca ─── */}
      {biblio && modal(<>
        <div style={{ fontSize: 17, fontWeight: 700 }}>📚 Biblioteca de funções do QuotaFlow</div>
        <div style={{ fontSize: 12, color: C.textSub, margin: "4px 0 14px" }}>Importar faz uma cópia para a sua empresa — depois é só adaptar à sua realidade.</div>
        {biblio.modelos.length > 0 && <input value={buscaBiblio} onChange={(e) => setBuscaBiblio(e.target.value)} autoFocus placeholder="🔍 Buscar por função, atividade ou documento (ex.: motorista, freio, MOPP)…" style={{ ...s.input, padding: "8px 10px", fontSize: 13, marginBottom: 10 }} />}
        {biblio.modelos.length === 0 && <div style={{ color: C.muted, fontSize: 13 }}>Nenhum modelo disponível.</div>}
        {biblio.modelos.length > 0 && !biblio.modelos.some((m) => casaFuncao(m, buscaBiblio)) && <div style={{ color: C.muted, fontSize: 13, marginBottom: 8 }}>Nenhum modelo com “{buscaBiblio}”. Crie com ＋ Nova função.</div>}
        <div style={{ display: "grid", gap: 8 }}>
          {biblio.modelos.filter((m) => casaFuncao(m, buscaBiblio)).map((m) => (
            <div key={m.id} style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "10px 12px" }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <button onClick={() => setBiblio({ ...biblio, aberto: biblio.aberto === m.id ? null : m.id })} style={{ background: "none", border: "none", color: C.text, fontWeight: 600, fontSize: 13, cursor: "pointer", fontFamily: "inherit", textAlign: "left", flex: 1, padding: 0 }}>
                  {biblio.aberto === m.id ? "▾" : "▸"} {m.nome}
                </button>
                {m.ja_importado && <span style={s.tag(C.success)}>Já importada</span>}
                <button onClick={() => importar(m)} disabled={salvando} style={{ ...s.btn(!m.ja_importado), cursor: "pointer", padding: "5px 12px", fontSize: 12, ...(m.ja_importado ? { color: C.accent } : {}) }}>{m.ja_importado ? "Importar de novo" : "Importar"}</button>
              </div>
              {biblio.aberto === m.id && (
                <div style={{ fontSize: 12, color: C.textSub, marginTop: 8, lineHeight: 1.55 }}>
                  {infoFuncao(m)}
                  <div style={{ whiteSpace: "pre-wrap", marginTop: 6 }}>{m.descritivo}</div>
                  {m.requisitos && <div style={{ marginTop: 6 }}><b style={{ color: C.text }}>Requisitos:</b> {m.requisitos}</div>}
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                    {(m.documentos || []).map((d) => <span key={d.codigo} style={s.tag(C.accent)}>📄 {tiposPorAlvo("colaborador").find((t) => t.codigo === d.codigo)?.nome || d.codigo}</span>)}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
        <div style={{ fontSize: 11, color: C.muted, marginTop: 10 }}>“Importar de novo” só funciona com outro nome: renomeie a cópia que você já tem antes.</div>
        <div style={{ display: "flex", marginTop: 16 }}>
          <button onClick={() => setBiblio(null)} style={{ ...s.btn(false), cursor: "pointer", flex: 1, color: C.text }}>Fechar</button>
        </div>
      </>, () => setBiblio(null), 680)}

      {/* ─── modal ficha do colaborador ─── */}
      {cpfDup && <div onClick={() => setCpfDup(null)} style={{ position: "fixed", inset: 0, background: "#000000aa", zIndex: 1300, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>{/* 18zy: CPF já cadastrado */}
        <div onClick={(e) => e.stopPropagation()} role="dialog" style={{ ...s.card, background: C.surface, width: 440, maxWidth: "100%", padding: 22 }}>
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>⚠ Este CPF já está cadastrado</div>
          <div style={{ fontSize: 13.5, color: C.textSub }}>Pertence a <b style={{ color: C.text }}>{cpfDup.nome}</b>{cpfDup.funcao ? ` · ${cpfDup.funcao}` : ""}{cpfDup.vinculo === "agregado" ? " · 🚚 agregado" : ""}{cpfDup.situacao && cpfDup.situacao !== "ativo" ? ` · ${SITUACAO_COLAB[cpfDup.situacao] || cpfDup.situacao}` : ""}.</div>
          <div style={{ fontSize: 12.5, color: C.muted, marginTop: 6 }}>Cada pessoa tem um cadastro só — assim documentos, treinamentos e histórico ficam juntos.{cpfDup.situacao === "desligado" ? " Se ela voltou, abra o cadastro e mude a situação para Ativo." : ""}</div>
          <div style={{ display: "flex", gap: 8, marginTop: 16, flexWrap: "wrap" }}>
            <button type="button" onClick={() => setCpfDup(null)} style={{ ...s.btn(false), flex: "1 1 100px", cursor: "pointer", color: C.text }}>Voltar</button>
            <button type="button" onClick={() => { const id = cpfDup.id; setCpfDup(null); setFormColab(null); abrirFicha(id); }} style={{ ...s.btn(false), flex: "1 1 100px", cursor: "pointer", color: C.accent }}>📋 Ver ficha</button>
            {editar && <button type="button" onClick={() => { const c = colabs.find((x) => String(x.id) === String(cpfDup.id)); setCpfDup(null); if (c) editarColab(c); }} style={{ ...s.btn(true), flex: "1 1 140px", cursor: "pointer" }}>✎ Abrir cadastro</button>}
          </div>
        </div>
      </div>}
      {fichaCarr && !ficha && modal(<div style={{ textAlign: "center", padding: "18px 0" }}>{/* 18zz: abre na hora */}
        {fichaCarr.foto && <img src={fichaCarr.foto} alt="" style={{ width: 54, height: 68, objectFit: "cover", borderRadius: 8, marginBottom: 8 }} />}
        <div style={{ fontSize: 16, fontWeight: 700 }}>📋 Ficha — {fichaCarr.nome}</div>
        {fichaCarr.erro ? <>
          <div style={{ color: C.danger, fontSize: 13.5, margin: "12px 0" }}>{fichaCarr.erro}</div>
          <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
            <button type="button" onClick={() => setFichaCarr(null)} style={{ ...s.btn(false), cursor: "pointer", color: C.text }}>Fechar</button>
            <button type="button" onClick={() => { const id = fichaCarr.id; setFichaCarr(null); abrirFicha(id); }} style={{ ...s.btn(true), cursor: "pointer" }}>Tentar de novo</button></div></>
          : <><div style={{ margin: "16px auto 8px", width: 28, height: 28, border: `3px solid ${C.border}`, borderTopColor: C.accent, borderRadius: "50%", animation: "qfgira 0.8s linear infinite" }} />
            <style>{"@keyframes qfgira{to{transform:rotate(360deg)}}"}</style>
            <div style={{ fontSize: 13, color: C.textSub }}>Carregando documentos, EPI, treinamentos e competências…</div>
            {fichaCarr.lento && <div style={{ fontSize: 12, color: C.warn, marginTop: 6 }}>Está demorando mais que o normal (conexão ou servidor acordando). Aguarde — não precisa clicar de novo.</div>}</>}
      </div>, () => { abrindoFicha.current = null; setFichaCarr(null); }, 420)}
      {ficha && modal(<>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>{(() => { const f = colabs.find((x) => String(x.id) === String(ficha.colaborador.id))?.foto_url; return f ? <img src={f} alt="" style={{ width: 54, height: 68, objectFit: "cover", borderRadius: 8 }} /> : null; })()}
          <div style={{ fontSize: 17, fontWeight: 700 }}>📋 Ficha — {ficha.colaborador.nome}</div></div>{/* 18zq: foto */}
        <div style={{ fontSize: 12, color: C.textSub, marginTop: 4 }}>{ficha.funcao ? <>Função: <b style={{ color: C.text }}>{ficha.funcao.nome}</b></> : "Sem função ligada a um modelo — escolha a função no cadastro do colaborador."}</div>
        <FichaContato C={C} colaborador={ficha.colaborador} />{/* B1.10 */}
        <FichaFeriasFaltas C={C} s={s} colaborador={ficha.colaborador} editar={editar} excluir={excluir} />{/* B1.6 */}
        {ficha.selo && (() => {
          const sl = SELO[ficha.selo.nivel] || SELO.em_andamento;
          return (
            <div style={{ marginTop: 12, padding: "10px 12px", border: `1px solid ${sl.c}`, borderRadius: 8, background: `${sl.c}12` }}>
              <div style={{ display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap" }}>
                <span style={{ fontSize: 18, fontWeight: 800, color: sl.c }}>{sl.i} {ficha.selo.nivel === "sem_funcao" ? "" : `${ficha.selo.geral}%`}</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: sl.c }}>{sl.l}{ficha.selo.total ? ` · ${ficha.selo.feitos} de ${ficha.selo.total} itens em dia` : ""}{ficha.selo.faltam ? ` · faltam ${ficha.selo.faltam}` : ""}</span>
                <span style={{ fontSize: 11, color: C.textSub }}>{ficha.selo.nivel === "sem_funcao" ? "sem função ligada não dá para saber o que exigir" : ficha.selo.nivel === "atencao" ? "há item vencido — evidência de não conformidade" : ficha.selo.nivel === "em_andamento" ? "falta registrar itens no sistema — não é não conformidade" : ficha.selo.total ? "tudo registrado e em dia" : "a função não exige documentos nem EPI"}</span>
              </div>
              <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 6, fontSize: 12, color: C.textSub }}>
                {ficha.selo.pilares.map((p) => <span key={p.pilar}>{PILAR[p.pilar]?.i} {PILAR[p.pilar]?.l}: <b style={{ color: p.vencidos ? SELO.atencao.c : p.pct >= 100 ? SELO.conforme.c : C.text }}>{p.feitos}/{p.total}</b>{p.vencidos ? <span style={{ color: SELO.atencao.c }}> · {p.vencidos} vencido(s)</span> : ""}</span>)}
                {!ficha.selo.pilares.some((p) => p.pilar === "treinamentos") && <span style={{ color: C.muted }}>🎓 Treinamentos: nenhum exigido</span>}
              </div>
            </div>
          );
        })()}
        {ficha.funcao && (
          <>
            {/* 12d.3.2: sem cards de totais — o selo é o resumo; cada seção mostra a própria contagem */}
            {(() => {
              const r = ficha.resumo; const emDia = (r.ok || 0) + (r.sem_vencimento || 0) + (r.vence_30 || 0);
              const partes = [r.falta ? `${r.falta} a cadastrar` : "", r.vencido ? `${r.vencido} vencido(s)` : "", r.vence_30 ? `${r.vence_30} vencendo` : ""].filter(Boolean);
              return (
                <div style={{ fontSize: 13, fontWeight: 700, margin: "16px 0 6px" }}>📄 Documentos
                  {r.total > 0 && <span style={{ fontWeight: 400, fontSize: 12, color: C.textSub }}> · {emDia} de {r.total} em dia{partes.length ? <> · <span style={{ color: r.vencido ? SITUACAO_FICHA.vencido.c : r.falta ? SITUACAO_FICHA.falta.c : SITUACAO_FICHA.vence_30.c }}>{partes.join(" · ")}</span></> : ""}</span>}
                </div>
              );
            })()}
            {ficha.itens.length === 0 ? <div style={{ fontSize: 13, color: C.muted }}>Essa função não exige documentos. Edite a função para incluir (ASO, CNH…).</div> : (
              <div style={{ border: `1px solid ${C.border}`, borderRadius: 8, overflow: "hidden" }}>
                {ficha.itens.map((it, i) => {
                  const cfg = SITUACAO_FICHA[it.situacao];
                  const det = it.situacao === "falta" ? "Não cadastrado" : it.situacao === "vencido" ? `Venceu há ${-it.dias} dia(s) (${dataBR(it.documento.vence_em)})`
                    : it.situacao === "vence_30" ? (it.dias === 0 ? "Vence hoje" : `Vence em ${it.dias} dia(s) (${dataBR(it.documento.vence_em)})`)
                    : it.documento?.vence_em ? `Vence ${dataBR(it.documento.vence_em)}` : "Sem vencimento";
                  return (
                    <div key={it.codigo} style={{ display: "flex", gap: 10, alignItems: "center", padding: "10px 12px", borderBottom: i < ficha.itens.length - 1 ? `1px solid ${C.border}` : "none", flexWrap: "wrap" }}>
                      <span>{cfg.i}</span>
                      <div style={{ flex: "1 1 200px", minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{it.nome}</div>
                        <div style={{ fontSize: 12, color: cfg.c }}>{det}{!it.tipo_existe ? " · tipo de documento não encontrado" : ""}</div>
                      </div>
                      {ficha.pode_editar && it.tipo_existe && it.situacao !== "ok" && it.situacao !== "sem_vencimento" && (
                        <button onClick={() => novoDocDaFicha(it)} style={{ ...s.btn(it.situacao === "falta"), cursor: "pointer", padding: "5px 12px", fontSize: 12, ...(it.situacao !== "falta" ? { color: C.success } : {}) }}>
                          {it.documento ? "↻ Renovar" : "＋ Cadastrar"}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            {ficha.epi && ficha.epi.itens.length > 0 && (
              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>🦺 EPIs da função
                  {(() => { const r = ficha.epi.resumo || {}; const partes = [r.nao_entregue ? `${r.nao_entregue} não entregue(s)` : "", r.vencido ? `${r.vencido} com troca vencida` : "", r.vence ? `${r.vence} troca em breve` : ""].filter(Boolean);
                    return <span style={{ fontWeight: 400, fontSize: 12, color: C.textSub }}> · {(r.ok || 0) + (r.vence || 0)} de {r.total} em dia{partes.length ? <> · <span style={{ color: r.vencido ? SIT_EPI.vencido.c : r.nao_entregue ? SIT_EPI.vencido.c : SIT_EPI.vence.c }}>{partes.join(" · ")}</span></> : ""}</span>; })()}
                </div>
                <div style={{ border: `1px solid ${C.border}`, borderRadius: 8, overflow: "hidden" }}>
                  {ficha.epi.itens.map((it, i) => {
                    const sc = SIT_EPI[it.situacao] || SIT_EPI.nao_entregue;
                    const det = it.situacao === "nao_entregue" ? "Não entregue" : it.proxima_troca ? (it.dias < 0 ? `Troca venceu há ${-it.dias} dia(s)` : `Troca em ${dataBR(it.proxima_troca)}`) : "Em uso";
                    return (
                      <div key={it.tipo} style={{ display: "flex", gap: 10, alignItems: "center", padding: "8px 12px", borderBottom: i < ficha.epi.itens.length - 1 ? `1px solid ${C.border}` : "none", fontSize: 12 }}>
                        <span>{sc.i}</span>
                        <div style={{ flex: 1 }}><b>{it.tipo_nome}</b>{it.item ? <span style={{ color: C.muted }}> · {it.item.item_nome}{it.item.ca ? ` · CA ${it.item.ca}` : ""}</span> : null}</div>
                        <span style={{ color: sc.c }}>{det}</span>
                      </div>
                    );
                  })}
                </div>
                <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>Para entregar ou trocar: aba 🦺 EPI → 👷 Gestão de funcionários.</div>
              </div>
            )}
            {ficha.disciplinar && ficha.disciplinar.lista.length > 0 && ( /* 12h — só quem edita recebe */
              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>⚖ Disciplinar
                  <span style={{ fontWeight: 400, fontSize: 12, color: C.textSub }}> · 12 meses: {ficha.disciplinar.resumo.por_tipo_12m.orientacao} orientação(ões), {ficha.disciplinar.resumo.por_tipo_12m.advertencia} advertência(s), {ficha.disciplinar.resumo.por_tipo_12m.suspensao} suspensão(ões){ficha.disciplinar.resumo.dias_suspensao_12m ? ` (${ficha.disciplinar.resumo.dias_suspensao_12m} d)` : ""}</span>
                </div>
                <div style={{ border: `1px solid ${C.border}`, borderRadius: 8, overflow: "hidden" }}>
                  {ficha.disciplinar.lista.map((m, i) => (
                    <div key={m.id} style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", padding: "7px 12px", borderBottom: i < ficha.disciplinar.lista.length - 1 ? `1px solid ${C.border}` : "none", fontSize: 12, opacity: m.status === "cancelada" ? 0.5 : 1 }}>
                      <span style={{ width: 74 }}>{String(m.data_aplicacao).slice(0, 10).split("-").reverse().join("/")}</span>
                      <span style={s.tag({ orientacao: "#3b82f6", advertencia: "#f59e0b", suspensao: "#ef4444", justa_causa: "#7f1d1d" }[m.tipo])}>{m.tipo_nome}{m.dias_suspensao ? ` ${m.dias_suspensao} d` : ""}</span>
                      <span style={{ flex: "2 1 200px", color: C.textSub }}>{m.categoria_nome} · {m.descricao.length > 80 ? `${m.descricao.slice(0, 80)}…` : m.descricao}</span>
                      {m.status === "cancelada" && <span style={s.tag(C.muted)}>Cancelada</span>}
                      {m.status === "vigente" && m.ciencia === "pendente" && <span style={s.tag("#f59e0b")}>⏳ aguardando ciência</span>}
                    </div>
                  ))}
                </div>
                <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>💡 Próxima sugerida: {ficha.disciplinar.resumo.sugestao.tipo === "orientacao" ? "orientação" : ficha.disciplinar.resumo.sugestao.tipo === "advertencia" ? "advertência escrita" : ficha.disciplinar.resumo.sugestao.tipo === "suspensao" ? "suspensão" : "avaliar justa causa com o jurídico"} — {ficha.disciplinar.resumo.sugestao.motivo}. Detalhes: aba ⚖ Disciplinar.</div>
              </div>
            )}
            {ficha.leituras && ficha.leituras.pendentes.length > 0 && ( /* 18zz.5: 📣 informativo — não entra no % */
              <div style={{ ...s.card, padding: 12, marginTop: 12, borderColor: "#8b5cf6" }}>
                <div style={{ fontSize: 14, fontWeight: 700 }}>📣 Leituras pendentes: {ficha.leituras.pendentes.length}<span style={{ fontWeight: 400, fontSize: 12, color: C.textSub }}> de {ficha.leituras.total} procedimento(s) distribuído(s) · informativo, não entra no %</span></div>
                {ficha.leituras.sem_login && <div style={{ fontSize: 12, color: C.warn, marginTop: 4 }}>Sem login no app — não tem como confirmar a leitura. Crie o acesso em Acesso.</div>}
                {ficha.leituras.pendentes.map((d) => (
                  <button key={d.id} type="button" onClick={() => { setFicha(null); window.qfAbrirGestaoDoc = d.id; if (modo === "documentos") { setAba("documentos"); setAbaDoc("gestao"); } else { window.qfDocsAba = "gestao"; window.dispatchEvent(new CustomEvent("qf-ir-tela", { detail: "documentos" })); } }}
                    style={{ display: "block", background: "none", border: "none", padding: "5px 0", color: C.accent, cursor: "pointer", fontSize: 13, textAlign: "left" }}>📘 {d.codigo} — {d.titulo} <span style={{ color: C.muted }}>(rev. {d.revisao}) ›</span></button>
                ))}
              </div>
            )}
            {ficha.multas && ficha.multas.lista.length > 0 && ( /* 12g */
              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>🚦 Multas
                  <span style={{ fontWeight: 400, fontSize: 12, color: C.textSub }}> · {ficha.multas.resumo.total_12m} nos últimos 12 meses · {ficha.multas.resumo.pontos_12m} pontos{ficha.multas.resumo.abertas ? <> · <span style={{ color: "#f59e0b" }}>{ficha.multas.resumo.abertas} aberta(s)</span></> : ""}{ficha.multas.resumo.descontado_total ? ` · descontado: ${Number(ficha.multas.resumo.descontado_total).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}` : ""}</span>
                </div>
                <div style={{ border: `1px solid ${C.border}`, borderRadius: 8, overflow: "hidden" }}>
                  {ficha.multas.lista.map((m, i) => (
                    <div key={m.id} style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", padding: "7px 12px", borderBottom: i < ficha.multas.lista.length - 1 ? `1px solid ${C.border}` : "none", fontSize: 12, opacity: m.status === "cancelada" ? 0.55 : 1 }}>
                      <span style={{ width: 74 }}>{String(m.data_infracao).slice(0, 10).split("-").reverse().join("/")}</span>
                      <span style={{ flex: "2 1 200px" }}>{m.infracao_descricao || m.infracao_codigo || "Infração"}{m.pontos != null ? <span style={{ color: C.muted }}> · {m.pontos} pts</span> : ""}<span style={{ color: C.muted }}> · {m.veiculo}</span></span>
                      <span>{m.valor != null ? Number(m.valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "—"}</span>
                      <span style={s.tag(m.aberta ? "#f59e0b" : m.status === "cancelada" ? C.muted : "#22c55e")}>{m.status_nome}{m.tem_aceite ? " ✍" : ""}</span>
                    </div>
                  ))}
                </div>
                <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>Detalhes e situação: aba 🚦 Multas.</div>
              </div>
            )}
            {ficha.competencias && <FichaCompetencias C={C} s={s} colaboradorId={ficha.colaborador.id} dados={ficha.competencias} podeEditar={ficha.pode_editar}
              onMudou={() => abrirFicha(ficha.colaborador.id)} onAviso={setAviso} onErro={setErro}
              onEditarCadastro={() => { const c = colabs.find((x) => String(x.id) === String(ficha.colaborador.id)); if (c) { setFicha(null); editarColab(c); } }} />}
            {ficha.treinamentos && ficha.treinamentos.itens.length > 0 && (() => {
              const r = ficha.treinamentos.resumo; const COR = { ok: "#22c55e", vence: "#f59e0b", vencido: "#ef4444", agendado: "#3b82f6", falta: "#94a3b8" }; const IC = { ok: "🟢", vence: "🟡", vencido: "🔴", agendado: "📅", falta: "⚪" };
              const partes = [r.falta ? `${r.falta} não realizado(s)` : "", r.agendado ? `${r.agendado} agendado(s)` : "", r.vencido ? `${r.vencido} vencido(s)` : "", r.vence ? `${r.vence} vencendo` : ""].filter(Boolean);
              return (
                <div style={{ marginTop: 14 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>🎓 Treinamentos
                    <span style={{ fontWeight: 400, fontSize: 12, color: C.textSub }}> · {r.ok + r.vence} de {r.total} em dia{partes.length ? <> · <span style={{ color: r.vencido || r.falta ? "#ef4444" : "#f59e0b" }}>{partes.join(" · ")}</span></> : ""}</span>
                    {ficha.treinamentos.horas && <span style={{ ...s.tag("#a855f7"), marginLeft: 8 }} title="Horas de treinamento creditadas">⏱ {Number(ficha.treinamentos.horas.ano).toLocaleString("pt-BR")} h no ano · {Number(ficha.treinamentos.horas.total).toLocaleString("pt-BR")} h no total</span>}
                  </div>
                  <div style={{ border: `1px solid ${C.border}`, borderRadius: 8, overflow: "hidden" }}>
                    {ficha.treinamentos.itens.map((it, i) => (
                      <div key={it.codigo} style={{ display: "flex", gap: 10, alignItems: "center", padding: "8px 12px", borderBottom: i < ficha.treinamentos.itens.length - 1 ? `1px solid ${C.border}` : "none", fontSize: 12 }}>
                        <span>{IC[it.situacao]}</span>
                        <div style={{ flex: 1 }}><b>{it.nome}</b>{it.ultimo ? <span style={{ color: C.muted }}> · feito em {dataBR(it.ultimo.data)}{it.ultimo.modalidade === "manual" ? " (registro manual)" : ""}</span> : null}</div>
                        <span style={{ color: COR[it.situacao] }}>{it.situacao === "agendado" ? `Turma ${dataBR(it.agendado.data)}` : it.situacao === "falta" ? "Não realizado" : it.valido_ate ? (it.dias < 0 ? `Venceu ${dataBR(it.valido_ate)}` : `Válido até ${dataBR(it.valido_ate)}`) : "Não vence"}</span>
                      </div>
                    ))}
                  </div>
                  <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>Para agendar ou registrar: aba 🎓 Treinamentos.</div>
                </div>
              );
            })()}
            {(ficha.historico_funcoes || []).length > 0 && (
              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>👔 Histórico de funções</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  {[...ficha.historico_funcoes].reverse().map((h) => (
                    <div key={h.id} style={{ fontSize: 12, color: h.fim ? C.textSub : C.text }}>
                      {h.fim ? "○" : "●"} <b>{h.funcao_nome}</b> · {dataBR(h.inicio)} → {h.fim ? dataBR(h.fim) : "atual"} <span style={{ color: C.muted }}>· {MOTIVO_FUNCAO[h.motivo] || h.motivo}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {ficha.funcao.descritivo && (
              <details style={{ marginTop: 14, fontSize: 12, color: C.textSub }}>
                <summary style={{ cursor: "pointer", color: C.text }}>Descritivo do cargo</summary>
                {infoFuncao(ficha.funcao)}
                <div style={{ whiteSpace: "pre-wrap", marginTop: 6, lineHeight: 1.55 }}>{ficha.funcao.descritivo}</div>
                {ficha.funcao.requisitos && <div style={{ marginTop: 6 }}><b style={{ color: C.text }}>Requisitos:</b> {ficha.funcao.requisitos}</div>}
              </details>
            )}
          </>
        )}
        {/* 18zq: 📁 TODOS os documentos da pessoa no rodapé da ficha (inclusive os que a função não exige) */}
        {(() => { const meus = docs.filter((d) => String(d.colaborador_id) === String(ficha.colaborador.id) && !d.substituido_por);
          return <div style={{ marginTop: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <div style={{ fontSize: 13, fontWeight: 700, flex: 1 }}>📁 Documentos de {String(ficha.colaborador.nome).split(" ")[0]} <span style={{ fontWeight: 400, fontSize: 12, color: C.textSub }}>· {meus.length}</span></div>
              {editar && <button type="button" onClick={() => { const cid = ficha.colaborador.id; setVoltarFicha(cid); setFicha(null); setFormDoc({ modo: "novo", alvo_tipo: "colaborador", colaborador_id: String(cid), equipamento_id: "", tipo_id: "", numero: "", emitido_em: "", vence_em: "", responsavel_id: "", obs: "", arquivo: null }); }}
                style={{ ...s.btn(false), cursor: "pointer", padding: "5px 10px", fontSize: 12, color: C.accent }}>＋ Documento</button>}
            </div>
            {meus.length === 0 ? <div style={{ fontSize: 12.5, color: C.muted }}>Nenhum documento cadastrado.</div>
              : <div style={{ border: `1px solid ${C.border}`, borderRadius: 8, overflow: "hidden" }}>{meus.map((d, i) => linhaDoc(d, i === meus.length - 1, true, true))}</div>}
            <div style={{ fontSize: 11.5, color: C.muted, marginTop: 4 }}>Para renovar, editar ou excluir: menu 📁 Documentos.</div>
          </div>; })()}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 18 }}>
          {ficha.pode_editar && <PainelDossie C={C} s={s} colaboradorId={ficha.colaborador.id} onErro={setErro} onAviso={setAviso} rodape />}
          <button onClick={() => setFicha(null)} style={{ ...s.btn(true), cursor: "pointer", flex: 1 }}>Fechar</button>
        </div>
      </>, () => setFicha(null), 620)}

      {/* ─── modal colaborador ─── */}
      {formColab && modal(<>
        <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 16 }}>{formColab.id ? "Editar colaborador" : "Novo colaborador"}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <LerCnh C={C} s={s} form={formColab} setForm={setFormColab} fotoAtual={formColab.foto_url || null} />
          {campo("NOME", <input value={formColab.nome} onChange={(e) => setFormColab({ ...formColab, nome: e.target.value })} style={s.input} />)}
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {campo("CPF", <input value={formColab.cpf} onChange={(e) => setFormColab({ ...formColab, cpf: e.target.value })} placeholder="000.000.000-00" style={s.input} />, "1 1 180px")}
            {funcoesOk && funcoes.length > 0
              ? campo("FUNÇÃO", <select value={formColab.funcao_id || ""} onChange={(e) => setFormColab({ ...formColab, funcao_id: e.target.value, sugerida: false })} style={s.input}>
                  <option value="">{formColab.funcao && !formColab.funcao_id ? `Sem modelo (“${formColab.funcao}”)` : "Sem função"}</option>
                  {funcoes.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}</select>, "1 1 180px")
              : campo("FUNÇÃO", <input value={formColab.funcao} onChange={(e) => setFormColab({ ...formColab, funcao: e.target.value })} placeholder="Motorista, mecânico…" style={s.input} />, "1 1 180px")}
          </div>
          {formColab.id && funcoesOk && String(formColab.funcao_id || "") !== String(formColab.funcao_original || "") && formColab.funcao_original && !formColab.sugerida && (
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", padding: 10, border: `1px dashed ${C.accent}`, borderRadius: 8 }}>
              <div style={{ fontSize: 12, color: C.textSub, flex: "1 1 100%" }}>Mudança de função — fica no histórico do colaborador (as entregas de EPI antigas continuam com a função da época).</div>
              {campo("A PARTIR DE", <input type="date" value={formColab.funcao_desde || ""} onChange={(e) => setFormColab({ ...formColab, funcao_desde: e.target.value })} style={s.input} />, "1 1 150px")}
              {campo("MOTIVO", <select value={formColab.funcao_motivo || "promocao"} onChange={(e) => setFormColab({ ...formColab, funcao_motivo: e.target.value })} style={s.input}>
                {["promocao", "transferencia", "readaptacao", "correcao", "outro"].map((k) => <option key={k} value={k}>{MOTIVO_FUNCAO[k]}</option>)}</select>, "1 1 160px")}
            </div>
          )}
          {formColab.sugerida && <div style={{ fontSize: 12, color: C.accent, marginTop: -4 }}>Sugestão: ligado ao modelo “{funcoes.find((f) => String(f.id) === String(formColab.funcao_id))?.nome}”, de mesmo nome. Salve para confirmar ou escolha outro.</div>}
          {funcoesOk && funcoes.length === 0 && <div style={{ fontSize: 12, color: C.muted, marginTop: -4 }}>Dica: crie ou importe funções na aba 👔 Funções para o sistema saber quais documentos cada cargo exige.</div>}
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {campo("ADMISSÃO", <input type="date" value={formColab.admissao} onChange={(e) => setFormColab({ ...formColab, admissao: e.target.value })} style={s.input} />, "1 1 160px")}
            {campo("NASCIMENTO", <input type="date" value={formColab.data_nascimento || ""} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setFormColab({ ...formColab, data_nascimento: e.target.value })} title="Confirma a identidade na prova online e entra nos aniversariantes do mês" style={s.input} />, "1 1 150px")}
            {campo("SITUAÇÃO", <select value={formColab.situacao} onChange={(e) => setFormColab({ ...formColab, situacao: e.target.value })} style={s.input}>
              {Object.entries(SITUACAO_COLAB).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>, "1 1 160px")}
          </div>
          {/* 18zw: 🚚 vínculo — agregado/terceiro não é funcionário (selo só com documentos) */}
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {campo("VÍNCULO", <select value={formColab.vinculo || "proprio"} onChange={(e) => setFormColab({ ...formColab, vinculo: e.target.value })} style={s.input}>
              <option value="proprio">Próprio (CLT)</option><option value="agregado">🚚 Agregado (motorista com veículo/empresa própria)</option><option value="terceiro">Terceiro (prestador eventual)</option></select>, "1 1 220px")}
            {(formColab.vinculo === "agregado" || formColab.vinculo === "terceiro") && <>
              {campo("CNPJ / CPF", <CampoCnpj C={C} s={s} valor={formColab.vinculo_cnpj || ""} onChange={(v) => setFormColab((f) => ({ ...f, vinculo_cnpj: v }))} onEmpresa={(x) => setFormColab((f) => ({ ...f, vinculo_empresa: f.vinculo_empresa || x.razao_social }))} />, "1 1 220px")}
              {campo("EMPRESA DO AGREGADO", <input value={formColab.vinculo_empresa || ""} onChange={(e) => setFormColab({ ...formColab, vinculo_empresa: e.target.value })} placeholder="Preenchida pela Receita ao digitar o CNPJ" style={s.input} />, "2 1 200px")}
              {campo("RNTRC (ANTT)", <input value={formColab.rntrc || ""} inputMode="numeric" onChange={(e) => setFormColab({ ...formColab, rntrc: e.target.value })} style={s.input} />, "1 1 120px")}</>}
          </div>
          {(formColab.vinculo === "agregado" || formColab.vinculo === "terceiro") && <div style={{ fontSize: 12, color: C.textSub, marginTop: -4 }}>Agregado/terceiro: a conformidade olha só os <b>documentos</b> exigidos (CNH, ASO, MOPP…) — EPI e treinamentos de funcionário são da empresa dele. Ele pode enviar a própria CNH pelo 📲 link da viagem.</div>}
          {funcoesOk && (formColab.tem_comp || !formColab.id) && ( /* 12e.3: comparadas com a função (🧩 na Ficha) */
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              {campo("ESCOLARIDADE", <select value={formColab.escolaridade || ""} onChange={(e) => setFormColab({ ...formColab, escolaridade: e.target.value })} style={s.input}>
                <option value="">Não informada</option>{listas.escolaridades.map((x) => <option key={x.codigo} value={x.codigo}>{x.nome}</option>)}</select>, "2 1 200px")}
              {campo("CATEGORIA DA CNH", <select value={formColab.cnh_categoria || ""} onChange={(e) => setFormColab({ ...formColab, cnh_categoria: e.target.value })} style={s.input}>
                <option value="">Sem CNH / não informada</option>{listas.cnh_categorias.map((x) => <option key={x} value={x}>{x}</option>)}</select>, "1 1 140px")}
            </div>
          )}
          {/* 18zn: 🪪 dados da CNH (a leitura preenche; dá para digitar) */}
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {campo("RG / ÓRGÃO / UF", <input value={formColab.rg || ""} onChange={(e) => setFormColab({ ...formColab, rg: e.target.value })} style={s.input} />, "1 1 180px")}
            {campo("Nº REGISTRO DA CNH", <input value={formColab.cnh_registro || ""} inputMode="numeric" onChange={(e) => setFormColab({ ...formColab, cnh_registro: e.target.value })} style={s.input} />, "1 1 160px")}
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {campo("1ª HABILITAÇÃO", <input type="date" value={formColab.cnh_primeira_habilitacao || ""} onChange={(e) => setFormColab({ ...formColab, cnh_primeira_habilitacao: e.target.value })} style={s.input} />, "1 1 140px")}
            {campo("EMISSÃO DA CNH", <input type="date" value={formColab.cnh_emissao || ""} onChange={(e) => setFormColab({ ...formColab, cnh_emissao: e.target.value })} style={s.input} />, "1 1 140px")}
            {campo("VALIDADE DA CNH", <input type="date" value={formColab.cnh_validade || ""} onChange={(e) => setFormColab({ ...formColab, cnh_validade: e.target.value })} style={{ ...s.input, ...(formColab.cnh_validade && formColab.cnh_validade < new Date().toISOString().slice(0, 10) ? { borderColor: C.danger } : {}) }} />, "1 1 140px")}
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {campo("OBSERVAÇÕES DA CNH (EX.: EAR)", <input value={formColab.cnh_observacoes || ""} onChange={(e) => setFormColab({ ...formColab, cnh_observacoes: e.target.value })} style={s.input} />, "1 1 180px")}
            {campo("LOCAL DE EMISSÃO", <input value={formColab.cnh_local_emissao || ""} onChange={(e) => setFormColab({ ...formColab, cnh_local_emissao: e.target.value })} style={s.input} />, "1 1 160px")}
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {campo("TELEFONE", <input value={formColab.telefone} onChange={(e) => setFormColab({ ...formColab, telefone: e.target.value })} style={s.input} />, "1 1 160px")}
            {campo("E-MAIL", <input value={formColab.email} onChange={(e) => setFormColab({ ...formColab, email: e.target.value })} style={s.input} />, "1 1 200px")}
            {campo("ESCALA", <select value={formColab.escala || ""} onChange={(e) => setFormColab({ ...formColab, escala: e.target.value })} style={s.input}>
              <option value="">Jornada da empresa (padrão)</option><option value="5x2">5x2 — segunda a sexta</option><option value="6x1">6x1 — segunda a sábado</option><option value="12x36">12x36 — plantão</option></select>, "1 1 220px")}{/* B1.14: férias não começam nos 2 dias antes da folga */}
            {/* B1.10: 🚑 contato de emergência e 🩺 plano de saúde (migration 107) */}
            <div style={{ flex: "1 1 100%", fontSize: 12, fontWeight: 700, color: C.textSub, marginTop: 6 }}>🚑 CONTATO DE EMERGÊNCIA</div>
            {campo("NOME", <input value={formColab.emergencia_nome || ""} onChange={(e) => setFormColab({ ...formColab, emergencia_nome: e.target.value })} style={s.input} />, "2 1 220px")}
            {campo("TELEFONE", <input value={formColab.emergencia_telefone || ""} onChange={(e) => setFormColab({ ...formColab, emergencia_telefone: e.target.value })} placeholder="(DDD) número" style={s.input} />, "1 1 160px")}
            {campo("PARENTESCO", <select value={formColab.emergencia_parentesco || ""} onChange={(e) => setFormColab({ ...formColab, emergencia_parentesco: e.target.value })} style={s.input}>
              <option value="">—</option>{["Cônjuge / companheiro(a)", "Pai", "Mãe", "Filho(a)", "Irmão(ã)", "Avô / avó", "Tio(a)", "Amigo(a)", "Outro"].map((x) => <option key={x}>{x}</option>)}</select>, "1 1 170px")}
            <div style={{ flex: "1 1 100%", fontSize: 12, fontWeight: 700, color: C.textSub, marginTop: 6 }}>🩺 PLANO DE SAÚDE</div>
            {campo("OPERADORA", <input value={formColab.plano_saude_operadora || ""} onChange={(e) => setFormColab({ ...formColab, plano_saude_operadora: e.target.value })} placeholder="ex.: Unimed" style={s.input} />, "1 1 160px")}
            {campo("PLANO", <input value={formColab.plano_saude_plano || ""} onChange={(e) => setFormColab({ ...formColab, plano_saude_plano: e.target.value })} placeholder="opcional" style={s.input} />, "1 1 140px")}
            {campo("Nº DA CARTEIRINHA", <input value={formColab.plano_saude_carteira || ""} onChange={(e) => setFormColab({ ...formColab, plano_saude_carteira: e.target.value })} style={s.input} />, "1 1 180px")}
            {campo("VALIDADE", <input type="date" value={formColab.plano_saude_validade ? String(formColab.plano_saude_validade).slice(0, 10) : ""} onChange={(e) => setFormColab({ ...formColab, plano_saude_validade: e.target.value })} style={s.input} />, "1 1 150px")}
          </div>
          <div>
            <span style={s.label}>TAMANHOS (PARA A ENTREGA DE EPI)</span>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {[["tam_calcado", "👟 Calçado", "42"], ["tam_camisa", "👕 Camisa", "M"], ["tam_calca", "👖 Calça", "42"], ["tam_luva", "🧤 Luva", "9"]].map(([k, l, ph]) => (
                <label key={k} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: C.textSub }}>{l}
                  <input value={formColab[k] || ""} onChange={(e) => setFormColab({ ...formColab, [k]: e.target.value })} placeholder={ph} style={{ ...s.input, width: 64, padding: "6px 8px", fontSize: 12 }} /></label>
              ))}
            </div>
          </div>
          {campo("LOGIN NO SISTEMA (OPCIONAL)", <select value={formColab.usuario_id} onChange={(e) => setFormColab({ ...formColab, usuario_id: e.target.value })} style={s.input}>
            <option value="">Não tem login</option>{(config.usuarios || []).map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}</select>)}
          {campo("OBSERVAÇÕES", <textarea rows={2} value={formColab.obs} onChange={(e) => setFormColab({ ...formColab, obs: e.target.value })} style={{ ...s.input, resize: "vertical" }} />)}
          <div style={{ fontSize: 11, color: C.muted }}>CPF é obrigatório (identifica a pessoa nos treinamentos e no dossiê) e é dado pessoal (LGPD): só admin, gestor e qualidade veem completo.</div>
          {formColab.id && <AcessoColaborador C={C} s={s} colaboradorId={formColab.id} emailPadrao={formColab.email} onAviso={setAviso} onErro={setErro} />}
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
          <button onClick={() => setFormColab(null)} style={{ ...s.btn(false), cursor: "pointer", flex: 1, color: C.text }}>Cancelar</button>
          <button onClick={salvarColab} disabled={salvando || !formColab.nome.trim() || formColab.cpf.replace(/\D/g, "").length !== 11} title={formColab.cpf.replace(/\D/g, "").length !== 11 ? "Informe o CPF (11 números)" : ""} style={{ ...s.btn(!salvando && !!formColab.nome.trim() && formColab.cpf.replace(/\D/g, "").length === 11), flex: 1 }}>{salvando ? "Salvando…" : "Salvar"}</button>
        </div>
      </>, () => setFormColab(null), 560)}

      {/* ─── modal documento (novo / editar / renovar) ─── */}
      {formDoc && modal(<>
        <div style={{ fontSize: 17, fontWeight: 700 }}>{formDoc.modo === "novo" ? "Novo documento" : formDoc.modo === "renovar" ? "↻ Renovar documento" : "Editar documento"}</div>
        {formDoc.titulo && <div style={{ fontSize: 12, color: C.textSub, marginTop: 4 }}>{formDoc.titulo}{formDoc.modo === "renovar" ? " — cadastre os dados do documento novo; o atual fica no histórico." : ""}</div>}
        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 16 }}>
          {formDoc.modo === "novo" && <>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              {campo("DE QUEM É", <select value={formDoc.alvo_tipo} onChange={(e) => setFormDoc({ ...formDoc, alvo_tipo: e.target.value, tipo_id: "", colaborador_id: "", equipamento_id: "" })} style={s.input}>
                {Object.entries(ALVO).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>, "1 1 150px")}
              {formDoc.alvo_tipo === "colaborador" && campo("COLABORADOR", <select value={formDoc.colaborador_id} onChange={(e) => setFormDoc({ ...formDoc, colaborador_id: e.target.value })} style={s.input}>
                <option value="">Escolha…</option>{colabs.filter((c) => c.situacao !== "desligado").map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>, "2 1 220px")}
              {formDoc.alvo_tipo === "equipamento" && campo("EQUIPAMENTO", <select value={formDoc.equipamento_id} onChange={(e) => setFormDoc({ ...formDoc, equipamento_id: e.target.value })} style={s.input}>
                <option value="">Escolha…</option>{[...equipamentos].sort((a, b) => String(a.tag || a.nome).localeCompare(String(b.tag || b.nome))).map((e) => <option key={e.id} value={e.id}>{e.tag ? `${e.tag} - ` : ""}{e.nome}</option>)}</select>, "2 1 220px")}
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
              {campo("TIPO DE DOCUMENTO", <select value={formDoc.tipo_id} onChange={(e) => setFormDoc({ ...formDoc, tipo_id: e.target.value, vence_em: sugerirVencimento(formDoc, formDoc.emitido_em, e.target.value) })} style={s.input}>
                <option value="">Escolha…</option>{tiposPorAlvo(formDoc.alvo_tipo).map((t) => <option key={t.id} value={t.id}>{t.nome}{t.validade_meses_padrao ? ` (validade ${t.validade_meses_padrao} meses)` : ""}</option>)}</select>, "1 1 auto")}
              <button onClick={() => setNovoTipo({ alvo: formDoc.alvo_tipo, nome: "", validade_meses_padrao: "" })} style={{ ...s.btn(false), cursor: "pointer", padding: "9px 12px", fontSize: 12, color: C.accent, whiteSpace: "nowrap" }}>＋ Outro tipo</button>
            </div>
          </>}
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {campo("NÚMERO (OPCIONAL)", <input value={formDoc.numero} onChange={(e) => setFormDoc({ ...formDoc, numero: e.target.value })} style={s.input} />, "1 1 160px")}
            {campo("EMITIDO EM", <input type="date" value={formDoc.emitido_em} onChange={(e) => setFormDoc({ ...formDoc, emitido_em: e.target.value, vence_em: sugerirVencimento(formDoc, e.target.value) })} style={s.input} />, "1 1 150px")}
            {campo("VENCE EM", <input type="date" value={formDoc.vence_em} min={formDoc.emitido_em || undefined} onChange={(e) => setFormDoc({ ...formDoc, vence_em: e.target.value, vence_em_manual: true })} style={s.input} />, "1 1 150px")}
          </div>
          {formDoc.emitido_em && formDoc.vence_em && formDoc.vence_em < formDoc.emitido_em && <div style={{ fontSize: 12, color: C.danger }}>O vencimento não pode ser antes da emissão.</div>}
          {campo("RESPONSÁVEL POR RENOVAR (RECEBE O AVISO)", <SeletorPessoa C={C} s={s} rotulo="Responsável por renovar" vazio="Ninguém específico (avisa o gestor)" opcoes={(config.usuarios || []).map((u) => ({ id: u.id, nome: u.nome, detalhe: u.email || null }))} valor={formDoc.responsavel_id} onChange={(id) => setFormDoc({ ...formDoc, responsavel_id: id })} />)}
          {campo(formDoc.arquivo_atual ? `ARQUIVO (ATUAL: ${formDoc.arquivo_atual} — ESCOLHA OUTRO PARA TROCAR)` : "ARQUIVO (PDF OU FOTO, ATÉ 10 MB)",
            <input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={async (e) => { const arq = await prepararArquivo(e.target.files?.[0]); setFormDoc((v0) => ({ ...v0, arquivo: arq })); }} style={{ ...s.input, padding: 7 }} />)}
          {campo("OBSERVAÇÕES", <textarea rows={2} value={formDoc.obs} onChange={(e) => setFormDoc({ ...formDoc, obs: e.target.value })} style={{ ...s.input, resize: "vertical" }} />)}
        </div>
        {(() => {
          const f = formDoc;
          const ok = !salvando && !(f.emitido_em && f.vence_em && f.vence_em < f.emitido_em)
            && (f.modo !== "novo" || (f.tipo_id && (f.alvo_tipo === "empresa" || (f.alvo_tipo === "colaborador" ? f.colaborador_id : f.equipamento_id))));
          return (
            <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
              <button onClick={() => { setFormDoc(null); if (voltarFicha) { const v = voltarFicha; setVoltarFicha(null); abrirFicha(v); } }} style={{ ...s.btn(false), cursor: "pointer", flex: 1, color: C.text }}>Cancelar</button>
              <button onClick={salvarDoc} disabled={!ok} style={{ ...s.btn(ok), flex: 1 }}>{salvando ? "Salvando…" : f.modo === "renovar" ? "Renovar" : "Salvar"}</button>
            </div>
          );
        })()}
      </>, () => { setFormDoc(null); if (voltarFicha) { const v = voltarFicha; setVoltarFicha(null); abrirFicha(v); } })}

      {/* ─── modal novo tipo ─── */}
      {novoTipo && modal(<>
        <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>Novo tipo de documento ({ALVO[novoTipo.alvo]})</div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {campo("NOME", <input value={novoTipo.nome} onChange={(e) => setNovoTipo({ ...novoTipo, nome: e.target.value })} placeholder="ex.: NR-35, certificado do munck…" style={s.input} />, "2 1 220px")}
          {campo("VALIDADE (MESES, OPCIONAL)", <input type="number" min={1} max={240} value={novoTipo.validade_meses_padrao} onChange={(e) => setNovoTipo({ ...novoTipo, validade_meses_padrao: e.target.value })} style={s.input} />, "1 1 140px")}
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
          <button onClick={() => setNovoTipo(null)} style={{ ...s.btn(false), cursor: "pointer", flex: 1, color: C.text }}>Cancelar</button>
          <button onClick={salvarNovoTipo} disabled={!novoTipo.nome.trim()} style={{ ...s.btn(!!novoTipo.nome.trim()), flex: 1 }}>Criar tipo</button>
        </div>
      </>, () => setNovoTipo(null), 480)}

      {/* ─── confirmação ─── */}
      {confirmar && modal(<>
        <div style={{ fontSize: 16, fontWeight: 700, color: confirmar.cor || C.danger }}>{confirmar.cor ? "" : "⚠ "}{confirmar.titulo}</div>
        <div style={{ fontSize: 13, color: C.textSub, marginTop: 10, lineHeight: 1.5 }}>{confirmar.texto}</div>
        <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
          <button onClick={() => setConfirmar(null)} style={{ ...s.btn(false), cursor: "pointer", flex: 1, color: C.text }}>Cancelar</button>
          <button onClick={executarConfirmar} style={{ ...s.btn(true, confirmar.cor || C.danger), cursor: "pointer", flex: 1 }}>{confirmar.botao || "Excluir"}</button>
        </div>
      </>, () => setConfirmar(null), 460)}
    </div>
  );
}
