import { useState, useRef, useEffect, Fragment } from "react";
//import TelaCotacoesNova from "./components/cotacoes/TelaCotacoesNova";
import TelaCotacoesNovaComAbas from "./components/cotacoes/TelaCotacoesNovaComAbas";
import TelaChamadosNova from "./components/chamados/TelaChamadosNova";
import TelaFornecedoresNova from "./components/fornecedores/TelaFornecedoresNova";
import TelaEquipamentos from './components/equipamentos/TelaEquipamentos';
import TelaUsuariosNova from './components/usuarios/TelaUsuariosNova';
import ModalMeuPerfil from './components/usuarios/ModalMeuPerfil';
import TelaPlanoAcaoNova from './components/plano/TelaPlanoAcaoNova';
import TelaFinanceiroNova from './components/financeiro/TelaFinanceiroNova';
import TelaRelatorioNova from './components/relatorio/TelaRelatorioNova';
import TelaHistoricoPrecosNova from './components/historico/TelaHistoricoPrecosNova';
import TelaInteligenciaNova from './components/inteligencia/TelaInteligenciaNova';
import TelaBenchmarkNova from './components/benchmark/TelaBenchmarkNova';
import TelaSuprimentos from './components/suprimentos/TelaSuprimentos'; // R1
import TelaNps from './components/nps/TelaNps'; // N1
import TelaAuditorias from './components/auditorias/TelaAuditorias'; // A1
import TelaAnaliseCritica from './components/auditorias/TelaAnaliseCritica'; // R2
import PainelValorGerado, { SeloValorGerado } from './components/valor/PainelValorGerado'; // 5a
import SalaControle from './components/home/SalaControle'; // SC1
import TelaMetas from './components/metas/TelaMetas'; // SC2
import Beta from './components/beta/Beta'; // B1
import TelaPortalFornecedor from './components/portal/TelaPortalFornecedor';
import TelaGestaoCotacoesFornecedor from './components/fornecedores/TelaGestaoCotacoesFornecedor';
import TelaLogin from './TelaLogin';
import TelaEsqueciSenha from './TelaEsqueciSenha';
import TelaResetSenha from './TelaResetSenha';
import apiService from './services/apiService';
import TelaCatalogo from "./components/catalogo/TelaCatalogo";
import { useCatalogo } from './hooks/useCatalogo';
import TelaOrdensVenda from './components/ordensvenda/TelaOrdensVenda';
import TelaCanalSpot from './components/spot/TelaCanalSpot';
import TelaEstoqueConsumiveis from './components/estoque/TelaEstoqueConsumiveis';
import TelaRetiradaConsumiveis from './components/estoque/TelaRetiradaConsumiveis';
import TelaHistoricoMovimentacoes from './components/estoque/TelaHistoricoMovimentacoes';
import TelaAprovacaoRetirada from './components/estoque/TelaAprovacaoRetirada';
import TelaRecebimento from './components/estoque/TelaRecebimento';
import TelaOrdemServico from './components/estoque/TelaOrdemServico';
import TelaConfiguracoes from './components/configuracoes/TelaConfiguracoes';
import BemVindo from './components/configuracoes/BemVindo';
import MeuPlano from './components/configuracoes/MeuPlano'; // 18j: ⭐ módulos do plano
import TelaPatio from './components/patio/TelaPatio'; // 18z: 📦 propriedade do cliente
import SinoNotificacoes from './components/shared/SinoNotificacoes'; // 18n: 🔔
import BarraCelular, { EditorBarra, useCelular, ALTURA_BARRA } from './components/shared/BarraCelular'; // M1: 📱 navegação no celular
import InstalarApp from './components/shared/InstalarApp'; // M4: 📲 instalar como app
import AvisoTermos from './components/shared/AvisoTermos'; // L1: ⚖ aceite de nova versão dos termos (admin/gestor)
import { pedirAbrirDemanda } from './components/spot/ChatSpot';
import { soAreaRestrita } from './utils/areaRestrita';
import { definirModulosSessao, definirSegmentosSessao, rotulo } from './utils/modulosSessao'; // 18k // 18i: 👋 roteiro inicial (substitui o "Complete o perfil" da 14d.5)
import TelaMonitorCnpj from './components/compliance/TelaMonitorCnpj'; // 14e
import TelaNaoConformidades from "./components/naoConformidades/TelaNaoConformidades";
import TelaInspecoes from "./components/inspecoes/TelaInspecoes"; // etapa 14a
import TelaFotoCartao from "./components/fotoCartao/TelaFotoCartao"; // E1
import TelaTurismo from "./components/turismo/TelaTurismo"; // T1
import TelaContratos from "./components/contratos/TelaContratos"; // etapa 14b.3
import TelaComercial from "./components/comercial/TelaComercial"; // etapa 15a — 📈 Comercial (mini-CRM + BID)
import TelaProgramacao from "./components/programacao/TelaProgramacao";
import TelaMinhasViagens from "./components/viagens/TelaMinhasViagens"; // etapa 17a — 🚛 motorista logado // etapa 16a — 🚛 Programação (AT por trecho)
import { carregarLogoEmpresa } from "./utils/logoEmpresa"; // etapa 14c
import TelaLocatario from "./components/contratos/TelaLocatario"; // etapa 14b.3
import TelaCalendarioManutencao from './components/manutencao/TelaCalendarioManutencao'; // etapa 12a
import MeusProcedimentos from "./components/pessoas/MeusProcedimentos"; // 18zz.2
import TelaPessoas from './components/pessoas/TelaPessoas'; // etapa 12c
import TelaMeusTreinamentos from './components/pessoas/TelaMeusTreinamentos'; // etapa 12e.2b
import AvisoPlanoTenant from './components/shared/AvisoPlanoTenant'; // etapa 11a: teste grátis / empresa em análise

import {
  useChamados,
  useCotacoes,
  useFornecedores,
  useEquipamentos,
  useTarefas,
  useUsuarios,
  useFinanceiro,
  useInteligencia,
  useBenchmark,
  useRelatorio,
  useEmail,
} from './hooks';
import { avisar, confirmar } from "./components/shared/dialogos"; // Q22

let cotacaoCounter = 9;
const gerarCOT = () => { cotacaoCounter++; return `COT-${new Date().getFullYear()}-${String(cotacaoCounter).padStart(4,"0")}`; };

// ─────────────────────────────────────────────
// HELPERS & CONSTANTS
// ─────────────────────────────────────────────
export const C = {
  bg:"#0a0e14", surface:"#111722", border:"#1e2535", accent:"#3b82f6",
  success:"#22c55e", warn:"#f59e0b", danger:"#ef4444", muted:"#64748b",
  text:"#e2e8f0", textSub:"#94a3b8", saving:"#a78bfa",
};
const urgCfg = { alta:{l:"Alta",c:"#ef4444",bg:"#3f0f0f"}, media:{l:"Média",c:"#f59e0b",bg:"#3f2a0a"}, baixa:{l:"Baixa",c:"#22c55e",bg:"#0f2f1a"} };
const catCfg = { corretiva:{l:"Corretiva",c:"#f87171"}, preventiva:{l:"Preventiva",c:"#60a5fa"}, preditiva:{l:"Preditiva",c:"#a78bfa"} };
const fsCfg = { respondido:{l:"Recebido",c:"#22c55e",dot:"#22c55e"}, pendente:{l:"Aguardando",c:"#f59e0b",dot:"#f59e0b"}, sem_resposta:{l:"Sem resposta",c:"#ef4444",dot:"#ef4444"} };
const MESES = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];

const fmtBRL = v => v!=null ? `R$ ${Number(v).toFixed(2).replace(".",",")}` : "—";
const fmtD = d => d ? new Date(d).toLocaleDateString("pt-BR") : "—";
const diasDesde = d => Math.floor((new Date()-new Date(d))/86400000);
const getMenor = fs => { const vs=fs.filter(f=>f.valor!=null).map(f=>f.valor); return vs.length?Math.min(...vs):null; };
const getMaior = fs => { const vs=fs.filter(f=>f.valor!=null).map(f=>f.valor); return vs.length?Math.max(...vs):null; };

// ─────────────────────────────────────────────
// UI ATOMS
// ─────────────────────────────────────────────
export const s = {
  input:{ width:"100%",background:C.bg,border:`1px solid ${C.border}`,borderRadius:6,padding:"9px 12px",color:C.text,fontSize:13,fontFamily:"inherit",outline:"none",boxSizing:"border-box" },
  btn:(v,color="#3b82f6")=>({ background:v?color:C.surface,border:`1px solid ${v?color:C.border}`,borderRadius:7,padding:"9px 18px",color:v?"#fff":C.muted,fontSize:13,fontWeight:600,cursor:v?"pointer":"not-allowed",fontFamily:"inherit",transition:"all .15s" }),
  tag:(c="#64748b")=>({ fontSize:10,background:`${c}22`,border:`1px solid ${c}44`,borderRadius:4,padding:"2px 8px",color:c,letterSpacing:"0.06em",fontWeight:600,whiteSpace:"nowrap" }),
  card:{ background:C.surface,border:`1px solid ${C.border}`,borderRadius:10 },
  label:{ fontSize:11,color:C.muted,letterSpacing:"0.08em",display:"block",marginBottom:5 },
};

function Input({label,...p}){ return <div style={{marginBottom:14}}>{label&&<label style={s.label}>{label.toUpperCase()}</label>}<input style={s.input} {...p}/></div>; }
function Select({label,children,...p}){ return <div style={{marginBottom:14}}>{label&&<label style={s.label}>{label.toUpperCase()}</label>}<select style={{...s.input,appearance:"none"}} {...p}>{children}</select></div>; }
function Modal({title,onClose,children,width=480}){
  return(
    <div style={{position:"fixed",inset:0,background:"#00000090",display:"flex",alignItems:"center",justifyContent:"center",zIndex:300,padding:20}}>
      <div style={{...s.card,width,maxWidth:"100%",maxHeight:"85vh",display:"flex",flexDirection:"column",boxShadow:"0 24px 48px #00000060"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"18px 22px",borderBottom:`1px solid ${C.border}`,flexShrink:0}}>
          <div style={{fontSize:15,fontWeight:700,color:C.text}}>{title}</div>
          <button onClick={onClose} style={{background:"transparent",border:"none",color:C.muted,fontSize:20,cursor:"pointer",lineHeight:1}}>×</button>
        </div>
        <div style={{padding:"20px 22px",overflowY:"auto",flex:1}}>{children}</div>
      </div>
    </div>
  );
}
function Badge({cfg}){ return <span style={{display:"inline-flex",alignItems:"center",gap:5,...s.tag(cfg.c)}}><span style={{width:6,height:6,borderRadius:"50%",background:cfg.dot||cfg.c}}/>{cfg.l}</span>; }

// ─────────────────────────────────────────────
// SAVING CALC HELPERS
// ─────────────────────────────────────────────
function calcSavings(chamados, cotacoes) {
  return chamados.filter(c=>c.status==="finalizado"&&c.valorAprovado).map(ch=>{
    const cot = cotacoes.find(c=>c.chamadoId===ch.id);
    const fs = cot?.fornecedores||[];
    const menor = getMenor(fs);
    const maior = getMaior(fs);
    const savingA = (maior!=null&&menor!=null&&maior!==menor) ? maior-menor : 0;
    const savingB = (ch.valorNegociado!=null&&ch.valorAprovado!=null) ? ch.valorAprovado-ch.valorNegociado : 0;
    const valorPago = ch.valorNegociado??ch.valorAprovado;
    return { ...ch, cot, menor, maior, savingA, savingB, savingTotal:savingA+savingB, valorPago };
  });
}

export default function App() {
  // 1. LOGS INICIAIS PARA DIAGNÓSTICO (síncronos)

  // 2. ESTADO PARA CONTROLAR SE ESTAMOS NO PORTAL
  const [isPortal, setIsPortal] = useState(false);
  // M4.6: rota de auth (esqueci/reset senha) via state, não hash.
  // O hash é capturado pelo Router do app e não propaga pro listener.
  const [authRoute, setAuthRoute] = useState(() => {
    // M4.6: detecta rota de auth no hash inicial (link do email)
    const h = window.location.hash || '';
    if (h.startsWith('#/reset-senha')) return 'reset-senha';
    if (h.startsWith('#/esqueci-senha')) return 'esqueci-senha';
    return null;
  });

  // 3. useEffect para monitorar mudanças no hash
  const [hashRota, setHashRota] = useState(window.location.hash || '');
  useEffect(() => {
    const checkHash = () => {
      const hash = window.location.hash;
      setIsPortal(hash.startsWith('#/portal/cotacao/'));
      setHashRota(hash);
    };

    checkHash(); // verifica na montagem
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, []);

  // 5. RESTANTE DO APP (login, estado do usuário, etc.)
  const [usuario, setUsuario] = useState(null);
  const chamados = useChamados();
  const cotacoes = useCotacoes();
  const fornecedores = useFornecedores();
  const token = localStorage.getItem('access_token');
  const catalogo = useCatalogo(token);
  // M4.7: destructuring direto — o resto do App usa itens/setItens soltos.
  // Mantém `catalogo` como objeto pro `<TelaCatalogo catalogo={catalogo} />`.
  const { itens, setItens, listar, importarFornecedor } = catalogo;
  const equipamentos = useEquipamentos();
  const tarefas = useTarefas();
  const usuarios = useUsuarios();
  const financeiro = useFinanceiro();
  const inteligencia = useInteligencia();
  const benchmark = useBenchmark();
  const relatorio = useRelatorio();
  const [tela,setTela]=useState("home");
  const [configAba,setConfigAba]=useState(null); // 14d.5: aba inicial das Configurações (vinda do "Complete o perfil")
  useEffect(() => { if (tela !== "configuracoes") setConfigAba(null); }, [tela]); // 14d.5
  useEffect(() => { const f = (e) => { if (e.detail && temAcessoRef.current?.(e.detail)) setTela(e.detail); }; window.addEventListener("qf-ir-tela", f); return () => window.removeEventListener("qf-ir-tela", f); }, []); // 18t.1: link "⭐ Meu plano"
  const [osParaAbrir, setOsParaAbrir] = useState(null);
  const [cotacaoParaAbrir, setCotacaoParaAbrir] = useState(null); // 14e.2
  const [ocParaAbrir, setOcParaAbrir] = useState(null); // 14e.2
  const [abrirAT, setAbrirAT] = useState(null); // 17b: multa → "abrir AT-…" na 🚛 Programação
  const [abrirContrato, setAbrirContrato] = useState(null); // 18b.7: Cliente 360° → 📑 contrato
  useEffect(() => { const f = (ev) => { setAbrirContrato({ id: ev.detail, em: Date.now() }); setTela("contratos"); }; window.addEventListener("qf-abrir-contrato", f); return () => window.removeEventListener("qf-abrir-contrato", f); }, []);
  // 18i: 👋 roteiro inicial → abre a tela (e a aba das Configurações) do passo; sem acesso à tela, avisa em vez de abrir em branco
  const temAcessoRef = useRef(() => true);
  // 18j: 🧩 módulos do plano da empresa — tela de módulo desligado some do menu e da tela inicial (null = tudo ligado / ainda carregando)
  const [modsEmpresa, setModsEmpresa] = useState(null);
  const [avisoRoteiro, setAvisoRoteiro] = useState(null);
  const celular = useCelular(); const [editorBarra, setEditorBarra] = useState(false); // M1: 📱
  const [instalarAberto, setInstalarAberto] = useState(false); // M4: 📲 "Instalar o app" pelo menu ☰
  useEffect(() => { const f = (ev) => { const p = ev.detail || {}; if (!p.tela) return;
      if (p.tela === "meu_perfil_barra") { setEditorBarra(true); return; } // M1: roteiro → 📱 Barra do celular
      if (!temAcessoRef.current(p.tela)) { setAvisoRoteiro(`"${p.titulo || p.tela}" fica numa tela que só o Administrador abre — peça a ele.`); setTimeout(() => setAvisoRoteiro(null), 6000); return; }
      if (p.tela === "configuracoes") setConfigAba(p.aba || null);
      if (p.tela === "documentos" && p.aba) window.qfDocsAba = p.aba; // A1.5: roteiro → 📁 Documentos já na aba 📘 Gestão
      setTela(p.tela); };
    window.addEventListener("qf-navegar", f); return () => window.removeEventListener("qf-navegar", f); }, []);
  const [abrirOcorrencia, setAbrirOcorrencia] = useState(null); // 18h.3.2: tarefa TSK-MT → ⚠️ ocorrência (SIN)
  useEffect(() => { const f = (ev) => { if (ev.detail == null) return; setAbrirOcorrencia({ id: ev.detail, em: Date.now() }); setTela("contratos"); }; window.addEventListener("qf-abrir-ocorrencia", f); return () => window.removeEventListener("qf-abrir-ocorrencia", f); }, []);
  const [abrirProsp, setAbrirProsp] = useState(null); // 18b.2: tarefa do ✅ Plano → 📣 prospecção no Comercial
  useEffect(() => { const f = (ev) => { setAbrirProsp({ id: ev.detail, em: Date.now() }); setTela("comercial"); }; window.addEventListener("qf-abrir-prospeccao", f); return () => window.removeEventListener("qf-abrir-prospeccao", f); }, []);
  useEffect(() => { const f = (ev) => { setAbrirAT({ id: ev.detail, em: Date.now() }); setTela("programacao"); }; window.addEventListener("qf-abrir-at", f); return () => window.removeEventListener("qf-abrir-at", f); }, []); // eslint-disable-line
  const [abrirTarefa, setAbrirTarefa] = useState(null); // 18g.1: selo 🧾 fiscal da Mesa → tarefa no ✅ Plano
  useEffect(() => { const f = (ev) => { if (!ev.detail) return; setAbrirTarefa({ numero: ev.detail, em: Date.now() }); setTela("plano"); }; window.addEventListener("qf-abrir-tarefa", f); return () => window.removeEventListener("qf-abrir-tarefa", f); }, []); // eslint-disable-line
  const [abaColaborador, setAbaColaborador] = useState("viagens"); // 14b.1: tela do colaborador · 17a: começa em 🚛 Minhas viagens
  useEffect(() => { const f = (e) => e.detail && setAbaColaborador(e.detail); window.addEventListener("qf-colab-aba", f); return () => window.removeEventListener("qf-colab-aba", f); }, []); // 18zz.5: "Leia também" → 📘 Procedimentos
  useEffect(() => { if (usuario?.id) carregarLogoEmpresa(); }, [usuario?.id]); // 14c: logo da empresa nos documentos
  useEffect(() => { // 18j
    const ps = usuario?.id ? (Array.isArray(usuario.perfis) && usuario.perfis.length ? usuario.perfis : [usuario.perfil].filter(Boolean)) : [];
    if (!usuario?.id || usuario.perfil === "fornecedor") { setModsEmpresa(null); definirModulosSessao(null); return; }
    if (soAreaRestrita(ps)) { // 18k: locatário/colaborador — só os módulos (para esconder abas), pela rota que eles podem chamar
      setModsEmpresa(null); if (!ps.includes("locatario")) return;
      const lerL = () => apiService.get("/locatario/modulos").then((r) => definirModulosSessao(r?.ativos)).catch(() => {}); lerL(); // 18u: também relê
      const tmL = setInterval(lerL, 5 * 60000); const focoL = () => { if (document.visibilityState === "visible") lerL(); }; document.addEventListener("visibilitychange", focoL);
      return () => { clearInterval(tmL); document.removeEventListener("visibilitychange", focoL); }; }
    // 18u: relê sozinho a cada 5 min e ao voltar para a aba — mudança de plano aparece sem sair e entrar
    let assinatura = null; let vivo = true;
    const ler = () => apiService.get("/configuracoes/modulos").then((r) => {
      if (!vivo) return; const a = JSON.stringify([r?.ativos || null, r?.segmentos || null]);
      if (assinatura && a !== assinatura) { setAvisoRoteiro("⭐ Seu plano foi atualizado — o menu já mostra as telas novas."); setTimeout(() => setAvisoRoteiro(null), 7000); }
      assinatura = a;
      setModsEmpresa(r?.telas ? { telas: new Set(r.telas), mapeadas: new Set(r.telas_mapeadas || []) } : null); definirModulosSessao(r?.ativos); definirSegmentosSessao(r?.segmentos);
    }).catch(() => { if (assinatura == null) { setModsEmpresa(null); definirModulosSessao(null); } });
    ler(); const tm = setInterval(ler, 5 * 60000);
    const foco = () => { if (document.visibilityState === "visible") ler(); }; document.addEventListener("visibilitychange", foco);
    return () => { vivo = false; clearInterval(tm); document.removeEventListener("visibilitychange", foco); };
  }, [usuario?.id]);
  // 14c.2: "é clicável" — mãozinha + realce ao passar o mouse (className="qf-clicavel")
  useEffect(() => {
    if (document.getElementById("qf-estilos")) return;
    const el = document.createElement("style"); el.id = "qf-estilos";
    el.textContent = ".qf-clicavel{cursor:pointer!important;transition:filter .12s,transform .12s}.qf-clicavel:hover{filter:brightness(1.35);transform:translateY(-1px);text-decoration:underline}";
    document.head.appendChild(el);
  }, []);
  const [novaOSData, setNovaOSData] = useState(null); // etapa 12a: "Nova OS programada" a partir do calendário
  const [abaPessoas, setAbaPessoas] = useState(null); // etapa 12d.3: abrir Pessoas numa aba (ex.: "epi") a partir do calendário
  const [ncParaAbrir, setNcParaAbrir] = useState(null);
  const [totalPendencias, setTotalPendencias] = useState(0);
  const [meuPerfilAberto, setMeuPerfilAberto] = useState(false);
  const [participaBench,setParticipaBench]=useState(true);
  const email = useEmail();
  const [notasPeriodo,setNotasPeriodo]=useState({
    "2026-01":"Equipe completa. Mês tranquilo de manutenção.",
    "2026-02":"Greve parcial da transportadora regional. Lead times 40% maiores que o normal.",
    "2026-03":"Retorno normal. Dois técnicos em treinamento — aumento de chamados corretivos.",
  });

    const buscarTotalPendencias = async () => {
    try {
      const res = await apiService.get('/estoque/solicitacoes'); 
         
      const qtd = Array.isArray(res) ? res.length : 0;
      setTotalPendencias(qtd || 0);
    } catch (error) {
      console.error("Erro ao buscar contagem de pendências:", error);
      setTotalPendencias(0);
    }
  };

  const setNota = (chave, texto) => setNotasPeriodo(prev=>({...prev,[chave]:texto}));

  // Buscar pendências assim que o usuário logar
  // 18h.2: locatário e colaborador (sozinhos) não acessam o estoque — o 403 desta chamada derrubava a sessão e o login entrava em loop
  useEffect(() => {
    if (!usuario) return;
    const ps = Array.isArray(usuario.perfis) && usuario.perfis.length ? usuario.perfis : [usuario.perfil].filter(Boolean);
    if (ps.length && ps.every((p) => ["locatario", "colaborador"].includes(p))) return;
    buscarTotalPendencias();
  }, [usuario]);

  // M4.6: rotas por hash — portal, esqueci senha, reset senha.
  // IMPORTANTE: ficam DEPOIS de todos os hooks (regra dos Hooks do React —
  // número/ordem de chamadas tem que ser idêntico em todo render). Antes,
  // estavam antes dos hooks, o que quebrava o React ao navegar pra elas.
  if (isPortal) {
    return (
      <div style={{ fontFamily: "'DM Sans','Segoe UI',sans-serif", background: C.bg, height: "100vh", color: C.text }}>
        <TelaPortalFornecedor />
      </div>
    );
  }
  if (authRoute === 'esqueci-senha') {
    return <TelaEsqueciSenha onVoltar={() => setAuthRoute(null)} />;
  }
  if (authRoute === 'reset-senha') {
    return <TelaResetSenha onVoltar={() => setAuthRoute(null)} />;
  }

  const login = (user) => {
    setUsuario(user); // 18h.2: o contador de pendências vem pelo useEffect (que pula locatário/colaborador)
  
    // Salvar dados no localStorage
    localStorage.setItem('usuario', JSON.stringify(user));
    if (user.access_token) {
      localStorage.setItem('access_token', user.access_token);
      apiService.setToken(user.access_token);
    }
    
    // 18h.2: locatário/colaborador (sozinhos) têm tela própria — não carregam os dados do sistema (403 → loop de login)
    { const ps = Array.isArray(user.perfis) && user.perfis.length ? user.perfis : [user.perfil].filter(Boolean);
      if (ps.length && ps.every((x) => ["locatario", "colaborador"].includes(x))) return; }

    // 🔥 SE FOR FORNECEDOR, REDIRECIONA PARA O PORTAL E NÃO CARREGA DADOS DE COMPRADOR
    if (user.perfil === 'fornecedor' || user.fornecedor_id) {
      window.location.hash = '#/portal'; // Redireciona para o portal
      return; // Não carrega dados de comprador
    }
    
    // ✅ DEPOIS carregar dados
    if (typeof chamados.carregar === 'function') {
      chamados.carregar();
    }
    if (typeof cotacoes.listar === 'function') {
      cotacoes.listar();
    }
    if (typeof fornecedores.listar === 'function') {
      fornecedores.listar();
    }
    if (typeof equipamentos.listar === 'function') {
      equipamentos.listar();
    }
    if (typeof tarefas.listar === 'function') {
      tarefas.listar();
    }
    if (typeof usuarios.listar === 'function') {
      usuarios.listar();
    }
    if (typeof catalogo.listar === 'function') {
      catalogo.listar();
    }
    
    // TODO M4.6 — Dashboard "Analista Sênior"
    //
    // Aqui é onde vai morar a lógica do dashboard personalizado por perfil.
    // A ideia: quando o usuário logar, ele vê um resumo com TUDO que precisa
    // ser feito no dia pro(s) seu(s) perfil(s):
    //
    //   comprador  → OCs pendentes, cotações aguardando resposta, aprovações
    //   qualidade  → NCs abertas, respostas de fornecedor, itens fora do catálogo
    //   operacao   → OS abertas, recebimentos do dia, apontamentos pendentes
    //   gestor     → visão consolidada (aprovações + KPIs)
    //   financeiro → contas do dia, custos pendentes
    //
    // Por ora, todos caem em "home" (que hoje é só um menu de atalhos).
    // Quando o dashboard existir, ele substitui a `TelaHome` atual e o
    // roteamento continua sendo só `setTela("home")`.
    //
    // A "TelaHome" recebe `usuario.perfis` (array) e monta os widgets
    // conforme os perfis do usuário logado.
    setTela("home");
  };
  // Etapa 11a.3: "Sair" também limpa a sessão guardada no navegador — antes só
  // limpava a tela, e a sessão antiga fazia o "Criar conta" voltar para o login.
  const logout = () => {
    ['access_token', 'refresh_token', 'usuario', 'user_type'].forEach((k) => {
      try { localStorage.removeItem(k); } catch { /* ok */ }
    });
    setUsuario(null);
    setTela("home");
  };

  // Verificar permissão
  // 18j: a tela pertence a um módulo desligado? (tela fora do catálogo continua liberada)
  const telaDoPlano = (t) => !modsEmpresa || !modsEmpresa.mapeadas.has(t) || modsEmpresa.telas.has(t);
  const temAcesso = (t) => {
    // M4.5: aceita perfis múltiplos. Se o usuário tem QUALQUER perfil que dá
    // acesso à tela, libera. Cai pro `usuario.perfil` (legado) se `perfis` vazio.
    const perfisUsuario = Array.isArray(usuario?.perfis) && usuario.perfis.length > 0
      ? usuario.perfis
      : [usuario?.perfil].filter(Boolean);
    const resultado = !PERMISSOES[t] || (usuario && PERMISSOES[t].some(p => perfisUsuario.includes(p)));
    return resultado && telaDoPlano(t);
  };
  temAcessoRef.current = temAcesso; // 18i: o listener do roteiro usa a versão atual


  // Navegar com verificação
  const navegar = (t) => { 
    if (temAcesso(t)) setTela(t); 
  };

  const abrirPlanoDeAcao = (recomendacoes, periodoLabel) => {
    const novas = recomendacoes.map(r => {
      tarefaIdCounter++;
      const prazoDate = new Date();
      prazoDate.setDate(prazoDate.getDate() + r.prazo);
      return { id:tarefaIdCounter, titulo:r.txt, detalhe:r.detalhe+` — Gerado de ${periodoLabel}.`, responsavel:"", prazo:prazoDate.toISOString().split("T")[0], prioridade:r.prioridade, status:"pendente", criacao:new Date().toISOString(), comentarios:[] };
    });
    setTarefas(prev=>{
      const ex=prev.map(t=>t.titulo);
      return [...prev,...novas.filter(n=>!ex.includes(n.titulo))];
    });
    navegar("plano");
  };

  // Mostrar login se não autenticado
  if (!usuario) return (
    <TelaLogin
      onLogin={login}
      onNavegarPara={(rota) => setAuthRoute(rota)}
    />
  );

// M4.5: fallback se o perfil do usuário não existe no mapa PERFIS
// (proteção contra dado legado ou perfil órfão).
const perfil = PERFIS[usuario.perfil] || {
  l: usuario.perfil || 'Usuário',
  c: C.accent,
  icon: '👤',
};

  // Etapa 12e.2b: perfil "colaborador" (sozinho) só vê "🎓 Meus treinamentos" — tela própria, sem o menu do sistema.
  // (o backend também barra o resto da API para esse perfil — middleware/tenantMiddleware.js)
  const perfisLogado = Array.isArray(usuario?.perfis) && usuario.perfis.length > 0 ? usuario.perfis : [usuario?.perfil].filter(Boolean);
  // Etapa 14b.3: perfil "locatario" (cliente que aluga equipamento) só vê os contratos DELE — tela própria, sem o menu.
  // (o backend barra o resto da API para esse perfil — middleware/tenantMiddleware.js — e filtra pelo usuário logado)
  if (perfisLogado.length > 0 && perfisLogado.every((p) => p === "locatario")) return (
    <div style={{ background: C.bg, height: "100vh", display: "flex", flexDirection: "column", color: C.text, fontFamily: "-apple-system, 'Segoe UI', Roboto, sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 20px", borderBottom: `1px solid ${C.border}` }}>
        <div style={{ fontWeight: 800, fontSize: 16, flex: 1 }}>QuotaFlow <span style={{ color: C.muted, fontWeight: 400, fontSize: 13 }}>· 📑 Meus contratos</span></div>
        <button onClick={() => setMeuPerfilAberto(true)} title="Meu perfil e senha" style={{ background: "transparent", border: "none", fontSize: 12, color: C.textSub, cursor: "pointer", fontFamily: "inherit" }}>👤 {usuario.nome}</button>
        <button onClick={logout} style={{ background: "transparent", border: `1px solid ${C.border}`, borderRadius: 6, padding: "6px 12px", color: C.muted, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>Sair</button>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflow: "hidden" }}><TelaLocatario C={C} s={s} usuario={usuario} /></div>
      {meuPerfilAberto && <ModalMeuPerfil usuario={usuario} onFechar={() => setMeuPerfilAberto(false)} onAtualizado={(u) => { const novo = { ...usuario, ...u }; setUsuario(novo); localStorage.setItem("usuario", JSON.stringify(novo)); }} />}
    </div>
  );

  if (perfisLogado.length > 0 && perfisLogado.every((p) => p === "colaborador")) return (
    <div style={{ background: C.bg, height: "100vh", display: "flex", flexDirection: "column", color: C.text, fontFamily: "-apple-system, 'Segoe UI', Roboto, sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 20px", borderBottom: `1px solid ${C.border}` }}>
        <div style={{ fontWeight: 800, fontSize: 16, flex: 1 }}>QuotaFlow</div>
        <div style={{ fontSize: 12, color: C.textSub }}>{usuario.nome}</div>
        <button onClick={logout} style={{ background: "transparent", border: `1px solid ${C.border}`, borderRadius: 6, padding: "6px 12px", color: C.muted, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>Sair</button>
      </div>
      {/* 14b.1: abas do colaborador — 🎓 treinamentos | 🔍 inspeções */}
      <div style={{ display: "flex", gap: 4, padding: "6px 12px", borderBottom: `1px solid ${C.border}`, overflowX: "auto", flexShrink: 0 }}>
        {[["viagens", "🚛 Viagens"], ["treinos", "🎓 Treinamentos"], ["inspecoes", "🔍 Inspeções"], ["fotos", "📸 Fotos"], ["procedimentos", "📘 Procedimentos"]].map(([k, l]) => (
          <button key={k} onClick={() => setAbaColaborador(k)} style={{ background: "transparent", border: "none", borderBottom: `2px solid ${abaColaborador === k ? C.accent : "transparent"}`, padding: "8px 12px", color: abaColaborador === k ? C.text : C.muted, fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>{l}</button>
        ))}
      </div>
      <div style={{ flex: 1, overflow: abaColaborador === "treinos" ? "hidden" : "auto" }}>{abaColaborador === "procedimentos" ? <MeusProcedimentos C={C} s={s} /> : abaColaborador === "viagens" ? <TelaMinhasViagens C={C} s={s} /> : abaColaborador === "inspecoes" ? <TelaInspecoes C={C} s={s} embutida /> : abaColaborador === "fotos" ? <TelaFotoCartao C={C} s={s} embutida /> : <TelaMeusTreinamentos />}</div>
    </div>
  );

  // Nav items filtrados por perfil
  // 18zz.15 (Marcony): menu do tenant em SEÇÕES (como o painel da plataforma) — ordem pelo fluxo do trabalho
  const navItems = [
    // ── GERAL
    {sec:"GERAL", id:"home",          l:"🏠 Início",                  perfis:["admin","gestor","comprador","operacao","qualidade","financeiro","comercial","fiscal"]},
    {sec:"GERAL", id:"aprovacoes",    l:"✅ Aprovações",           perfis:["admin","gestor"], badge: totalPendencias > 0 ? totalPendencias : null},
    {sec:"GERAL", id:"plano",         l:`✅ Plano${tarefas.dados.filter(t=>t.status==="em_andamento").length>0?` (${tarefas.dados.filter(t=>t.status==="em_andamento").length})`:""}`, perfis:["admin","gestor","comprador","fiscal"]},
    {sec:"GERAL", id:"calendario",    l:"📅 Calendário",           perfis:["admin","gestor","comprador","operacao"]},
    // ── OPERAÇÃO
    {sec:"OPERAÇÃO", id:"programacao",   l:rotulo("programacao"),          perfis:["admin","gestor","operacao"]}, // etapa 16a
    {sec:"OPERAÇÃO", id:"ordem_servico", l:"🛠️ Ordem de Serviço",    perfis:["admin","gestor","operacao","qualidade"]},
    {sec:"OPERAÇÃO", id:"equipamentos",  l:rotulo("frota"),          perfis:["admin","gestor","comprador","operacao"]},
    {sec:"OPERAÇÃO", id:"inspecoes",     l:"🔍 Inspeções",             perfis:["admin","gestor","comprador","operacao","qualidade"]}, // etapa 14a
    {sec:"OPERAÇÃO", id:"foto_cartao",   l:"📸 Inspeção de campo",    perfis:["admin","gestor","operacao","qualidade"]}, // E1
    {sec:"OPERAÇÃO", id:"turismo",       l:"🚌 Viagens e embarque",   perfis:["admin","gestor","comercial","operacao"]}, // T1
    {sec:"OPERAÇÃO", id:"contratos",     l:"📑 Contratos",             perfis:["admin","gestor","comprador","operacao","qualidade"]}, // etapa 14b.3
    {sec:"OPERAÇÃO", id:"patio",         l:"📦 Propriedade do cliente", perfis:["admin","gestor","comprador","operacao"]}, // 18z
    // ── COMPRAS E ESTOQUE
    {sec:"COMPRAS E ESTOQUE", id:"tecnico",       l:"🔧 Requisição de Compras",perfis:["admin","gestor","comprador","operacao"]},
    {sec:"COMPRAS E ESTOQUE", id:"compradora",    l:"📋 Compras",              perfis:["admin","gestor","comprador"]},
    {sec:"COMPRAS E ESTOQUE", id:"spot",          l:"⚡ Canal Spot",            perfis:["admin","gestor","comprador"]},
    {sec:"COMPRAS E ESTOQUE", id:"recebimento",   l:"📥 Recebimento",         perfis:["admin","gestor","comprador","operacao"]},
    {sec:"COMPRAS E ESTOQUE", id:"retirada",      l:"📤 Retirada",             perfis:["admin","gestor","comprador","operacao"]},
    {sec:"COMPRAS E ESTOQUE", id:"estoque",       l:"📦 Consumíveis",          perfis:["admin","gestor","comprador","operacao"]},
    {sec:"COMPRAS E ESTOQUE", id:"historico_estoque", l:"📜 Movimentações",    perfis:["admin","gestor","comprador"]},
    {sec:"COMPRAS E ESTOQUE", id:"ordensvenda",   l:"📄 Ordens de Venda",      perfis:["admin","gestor","comprador"]},
    {sec:"COMPRAS E ESTOQUE", id:"catalogo",      l:"📦 Catálogo",             perfis:["admin","gestor","comprador","qualidade"]},
    {sec:"COMPRAS E ESTOQUE", id:"fornecedores",  l:"🏭 Fornecedores",         perfis:["admin","gestor","comprador"]},
    {sec:"COMPRAS E ESTOQUE", id:"monitor_cnpj",  l:"🛡 Monitor de CNPJs",     perfis:["admin","gestor","comprador"]}, // etapa 14e
    // ── QUALIDADE E PESSOAS
    {sec:"QUALIDADE E PESSOAS", id:"nao_conformidades", l:"⚠️ Não Conformidades", perfis:["admin","gestor","operacao","qualidade"]},
    {sec:"QUALIDADE E PESSOAS", id:"auditorias",    l:"🔎 Auditorias",            perfis:["admin","gestor","qualidade"]}, // A1
    {sec:"QUALIDADE E PESSOAS", id:"analise_critica", l:"🧭 Análise Crítica",     perfis:["admin","gestor"]}, // R2: ISO 9001 9.3
    {sec:"QUALIDADE E PESSOAS", id:"documentos",    l:"📁 Documentos",            perfis:["admin","gestor","qualidade","operacao"]}, // 18zq: repositório por dono (pessoas · equipamentos · empresa)
    {sec:"QUALIDADE E PESSOAS", id:"pessoas",       l:"👷 Pessoas",               perfis:["admin","gestor","qualidade","operacao"]},
    // ── COMERCIAL E FINANCEIRO
    {sec:"COMERCIAL E FINANCEIRO", id:"comercial",     l:"📈 Comercial",            perfis:["admin","gestor","comercial"]}, // etapa 15a
    {sec:"COMERCIAL E FINANCEIRO", id:"financeiro",    l:"💰 Financeiro",           perfis:["admin","gestor","financeiro"]},
    // ── ANÁLISES
    {sec:"ANÁLISES", id:"metas",         l:"🎯 Metas do negócio",     perfis:["admin","gestor"]}, // SC2
    {sec:"ANÁLISES", id:"valor_gerado",  l:"💰 Valor gerado",         perfis:["admin","gestor"]}, // 5a
    {sec:"ANÁLISES", id:"nps",           l:"⭐ NPS",                   perfis:["admin","gestor","comercial"]}, // N1
    {sec:"ANÁLISES", id:"suprimentos",   l:"📊 Suprimentos",          perfis:["admin","gestor","comprador"]}, // R1: substitui Histórico Preços e Inteligência (1ª versão)
    {sec:"ANÁLISES", id:"benchmark",     l:"📈 Benchmark",            perfis:["admin","gestor"]},
    // ── MEU ESPAÇO
    {sec:"MEU ESPAÇO", id:"minhas_viagens", l:rotulo("minhas_viagens"),  perfis:["admin","gestor","comprador","operacao","qualidade","financeiro","comercial"]}, // etapa 17a.1 — motorista com outros perfis
    {sec:"MEU ESPAÇO", id:"meus_treinamentos", l:"🎓 Meus treinamentos",  perfis:["admin","gestor","comprador","operacao","qualidade","financeiro","comercial"]}, // etapa 12e.2b
    // ── FORNECEDOR
    {sec:"FORNECEDOR", id:"portalfornecedor", l:"🏢 Portal Fornecedor", perfis:["admin","fornecedor"]},
    // ── ADMINISTRAÇÃO
    {sec:"ADMINISTRAÇÃO", id:"usuarios",      l:"👥 Usuários",             perfis:["admin"]},
    {sec:"ADMINISTRAÇÃO", id:"configuracoes", l:"⚙️ Configurações",        perfis:["admin","gestor"]},
    {sec:"ADMINISTRAÇÃO", id:"meu_plano",     l:"⭐ Meu plano",             perfis:["admin","gestor"]}, // 18j
  ].filter(n => {
    // M4.5: multi-perfil. `usuario.perfis` é array (do backend). Cai pro
    // `usuario.perfil` (singular) quando não vier — compat com login antigo.
    const perfisUsuario = Array.isArray(usuario?.perfis) && usuario.perfis.length > 0
      ? usuario.perfis
      : [usuario?.perfil].filter(Boolean);
    return n.perfis.some(p => perfisUsuario.includes(p)) && telaDoPlano(n.id); // 18j: só os módulos do plano
  });

  // M1: 📱 grava os favoritos da barra do celular no usuário (null = sugestão do perfil)
  async function salvarBarra(lista) {
    const r = await apiService.put("/usuarios/me", { barra_mobile: lista });
    const novo = { ...usuario, barra_mobile: r?.usuario?.barra_mobile ?? lista };
    setUsuario(novo); localStorage.setItem("usuario", JSON.stringify(novo));
  }

  return(
    <div style={{fontFamily:"'DM Sans','Segoe UI',sans-serif",background:C.bg,height:"100vh",color:C.text,display:"flex",flexDirection:"column",overflow:"hidden"}}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap" rel="stylesheet"/>

      {/* Navbar com info do usuário logado */}
      <div style={{display:"flex", height:"100vh", overflow:"hidden"}}>
        {/* ─── SIDEBAR ─── (M1: no celular vira a barra de baixo + ☰ Menu) */}
        {!celular && <div style={{
          width: 170,
          background: C.surface,
          borderRight: `1px solid ${C.border}`,
          display: "flex",
          flexDirection: "column",
          flexShrink: 0,
          height: "100vh",
          padding: "16px 12px",
          gap: 4,
          overflowY: "auto",
        }}>
          {/* Logo */}
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:16,paddingBottom:12,borderBottom:`1px solid ${C.border}`}}>
            <div style={{width:4,height:22,background:"#f87171",borderRadius:2}}/>
            <span style={{fontSize:16,fontWeight:700,color:C.text,letterSpacing:"0.02em"}}>QuotaFlow</span>
          </div>

          {/* Navegação */}
          {navItems.map((t, i) => (<Fragment key={t.id}>
            {(i === 0 || navItems[i - 1].sec !== t.sec) && <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.09em", color: C.muted, opacity: 0.75, padding: i === 0 ? "0 14px 4px" : "12px 14px 4px" }}>{t.sec}</div>}
            <button
              onClick={() => navegar(t.id)}
              style={{
                background: tela === t.id ? "#1e2a3f" : "transparent",
                border: "none",
                borderRadius: 6,
                padding: "10px 14px",
                color: tela === t.id ? C.accent : C.muted,
                fontSize: 13,
                cursor: "pointer",
                fontFamily: "inherit",
                textAlign: "left",
                width: "100%",
                transition: "all .1s",
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
              onMouseEnter={e => { if (tela !== t.id) e.currentTarget.style.background = "#151d2e" }}
              onMouseLeave={e => { if (tela !== t.id) e.currentTarget.style.background = "transparent" }}
            >
              <span style={{width:20, display:"inline-block"}}>{t.l.split(" ")[0]}</span>
              <span>{t.l.split(" ").slice(1).join(" ")}</span>
              {/* AQUI É O CONTADOR */}
              {t.badge && (
                <span style={{
                  background: "#4CAF50",
                  color: "white",
                  fontSize: "11px",
                  fontWeight: "bold",
                  padding: "2px 6px",
                  borderRadius: "10px",
                  minWidth: "18px",
                  textAlign: "center"
                }}>
                  {t.badge}
                </span>
              )}
            </button>
          </Fragment>))}

          {/* Espaçador para empurrar o logout para baixo */}
          <div style={{ flex: 1 }} />

          {/* Informações do usuário + logout */}
          <div style={{
            borderTop: `1px solid ${C.border}`,
            paddingTop: 12,
            marginTop: 8,
          }}>
            <button
              onClick={() => setMeuPerfilAberto(true)}
              title="Meu perfil"
              style={{
                background: 'transparent', border: 'none', padding: 0,
                cursor: 'pointer', textAlign: 'left', width: '100%',
                fontFamily: 'inherit', marginBottom: 8,
              }}>
              <div style={{ fontSize: 11, color: C.text, fontWeight: 500, marginBottom: 2 }}>
                {usuario.nome}
              </div>
              <div style={{ fontSize: 9, color: perfil.c }}>
                {perfil.icon} {perfil.l} · editar
              </div>
            </button>
            <button
              onClick={logout}
              style={{
                background: "transparent",
                border: `1px solid ${C.border}`,
                borderRadius: 6,
                padding: "6px 10px",
                color: C.muted,
                fontSize: 11,
                cursor: "pointer",
                fontFamily: "inherit",
                width: "100%",
              }}
            >
              Sair
            </button>
          </div>
        </div>}

      {celular && <BarraCelular C={C} navItems={navItems} tela={tela} navegar={navegar} usuario={usuario} perfil={perfil} onSalvar={salvarBarra}
        onPerfil={() => setMeuPerfilAberto(true)} onSair={logout} onPersonalizar={() => setEditorBarra(true)} onInstalar={() => setInstalarAberto(true)} />}
      <AvisoTermos C={C} usuario={usuario} />
      {celular && <InstalarApp C={C} />}{/* M4: 📲 convite para instalar (some se já instalado ou dispensado) */}
      {instalarAberto && <InstalarApp C={C} forcar onFechar={() => setInstalarAberto(false)} />}
      {editorBarra && <EditorBarra C={C} s={s} navItems={navItems} usuario={usuario} onSalvar={salvarBarra} onFechar={() => setEditorBarra(false)} />}

      {/* Conteúdo */}
      <div className="qf-conteudo" style={{flex:1,minWidth:0,overflow:"hidden",display:"flex",flexDirection:"column",...(celular?{marginBottom:`calc(${ALTURA_BARRA}px + env(safe-area-inset-bottom))`,position:"relative",zIndex:130}:{})}}>{/* M2: no celular fica ACIMA da barra (sem cobri-la) — assim qualquer janela aberta cobre a barra */}        
        {celular && <div style={{ height: 48, flexShrink: 0, display: "flex", alignItems: "center", gap: 8, padding: "0 56px 0 12px", borderBottom: `1px solid ${C.border}`, background: C.surface }}>{/* M2: cabeçalho do celular — nome da tela + espaço do 🔔 */}
          <div style={{ width: 4, height: 20, background: "#f87171", borderRadius: 2, flexShrink: 0 }} />
          <span style={{ fontWeight: 700, fontSize: 15.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{(navItems.find((n) => n.id === tela)?.l || "QuotaFlow").replace(/\s*\(\d+\)$/, "")}</span>
        </div>}
        <AvisoPlanoTenant />
        {usuario?.id && temAcesso("valor_gerado") && <Beta C={C} s={s} podeAbrir={temAcesso} />}{/* B1 · B1.9: 👋 Beta — só gestor/admin enquanto valida (para liberar a todos: temAcesso("home") + routes/beta.js) */}
        {usuario?.id && usuario.perfil !== "fornecedor" && <SinoNotificacoes C={C} compacto={celular} base="/notificacoes" onAbrir={(l)=>{ if (l.tela==="spot") { setTela("spot"); pedirAbrirDemanda(l); } else if (l.ocorrencia_id != null) window.dispatchEvent(new CustomEvent("qf-abrir-ocorrencia", { detail: l.ocorrencia_id })); else if (l.tela && temAcesso(l.tela)) { if (l.tela === "documentos" && l.aba) window.qfDocsAba = l.aba; /* 18zv */ setTela(l.tela); } }} />}
        {tela==="home"&&(
          <div style={{flex:1,display:"flex",alignItems:"flex-start",justifyContent:"center",padding:celular?"14px 12px 24px":"24px 28px 48px",overflowY:"auto"}}>{/* 18j: no topo — centralizado na vertical cortava o cartão de boas-vindas */}
            <div style={{width:"100%",textAlign:"center",margin:"0"}}>{/* SC2.8: Início na largura toda */}
              {temAcesso("configuracoes") && <BemVindo C={C} s={s} onAbrir={(p)=>window.dispatchEvent(new CustomEvent("qf-navegar",{detail:p}))} />}
              {avisoRoteiro && <div style={{...s.card,padding:"10px 14px",marginBottom:12,fontSize:13,color:C.warn||"#f59e0b",textAlign:"left"}}>{avisoRoteiro}</div>}
              {/* SC1: 🛰 Sala de Controle — substitui o "Olá" + atalhos (o menu já tem tudo, em seções) */}
              <SalaControle C={C} s={s} podeAbrir={temAcesso} topo={temAcesso("valor_gerado") ? <SeloValorGerado C={C} s={s} onAbrir={()=>navegar("valor_gerado")} /> : null} />
            </div>
          </div>
        )}

        {/* Acesso negado */}
        {!temAcesso(tela)&&tela!=="home"&&(
          <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:16}}>
            <div style={{fontSize:48}}>🔒</div>
            <div style={{fontSize:18,fontWeight:700,color:C.text}}>Acesso restrito</div>
            <div style={{fontSize:13,color:C.muted}}>Seu perfil ({perfil.l}) não tem permissão para esta área.</div>
            <button onClick={()=>setTela("home")} style={{...s.btn(true),padding:"9px 20px"}}>← Voltar ao início</button>
          </div>
        )}
        {temAcesso(tela) && tela === "tecnico" && (
          <div style={{flex:1,overflowY:"auto"}}>
            <TelaChamadosNova 
              chamados={chamados.dados || []} 
              loading={chamados.loading} 
              erro={chamados.erro} 
              listar={chamados.carregar}
              criar={chamados.criar} 
              atualizar={chamados.atualizar} 
              deletar={chamados.deletar} 
              equipamentos={equipamentos.dados || []} 
              fmtBRL={fmtBRL} 
              fmtD={fmtD} 
              C={C} 
              s={s} 
            />
          </div>
        )}

        {temAcesso(tela) && tela === "ordem_servico" && (
          <div style={{ flex: 1, overflowY: "auto" }}>
            <TelaOrdemServico
              C={C}
              s={s}
              equipamentos={equipamentos.dados || []}
              fmtBRL={fmtBRL}
              fmtD={fmtD}
              chamadoInicialId={osParaAbrir}
              onOSAberta={() => setOsParaAbrir(null)}
              novaOSData={novaOSData}
              onNovaOSAberta={() => setNovaOSData(null)}
              onIrParaNC={(ncId) => {
                setNcParaAbrir(ncId);
                setTela("nao_conformidades");
              }}
            />
          </div>
        )}

        {temAcesso(tela) && tela === "pessoas" && (
          <div style={{ flex: 1, overflowY: "auto" }}>
            <TelaPessoas C={C} s={s} equipamentos={equipamentos.dados || []} abaInicial={abaPessoas} onAbaConsumida={() => setAbaPessoas(null)} />
          </div>
        )}
        {temAcesso(tela) && tela === "documentos" && ( /* 18zq: 📁 Documentos — mesmo componente, só a aba de documentos */
          <div style={{ flex: 1, overflowY: "auto" }}>
            <TelaPessoas key="docs" C={C} s={s} modo="documentos" equipamentos={equipamentos.dados || []} />
          </div>
        )}

        {temAcesso(tela) && tela === "meus_treinamentos" && <TelaMeusTreinamentos />}
        {temAcesso(tela) && tela === "minhas_viagens" && (<div style={{ flex: 1, overflowY: "auto" }}><TelaMinhasViagens C={C} s={s} /></div>)}
        {temAcesso(tela) && tela === "calendario" && (
          <div style={{ flex: 1, overflowY: "auto" }}>
            <TelaCalendarioManutencao
              C={C}
              s={s}
              equipamentos={equipamentos.dados || []}
              onAbrirOS={temAcesso("ordem_servico") ? (id) => { setOsParaAbrir(id); setTela("ordem_servico"); } : null}
              onNovaOS={temAcesso("ordem_servico") ? (data) => { setNovaOSData(data); setTela("ordem_servico"); } : null}
              onAbrirPessoas={temAcesso("pessoas") ? (aba) => { setAbaPessoas(typeof aba === "string" ? aba : null); setTela("pessoas"); } : null}
            />
          </div>
        )}

        {temAcesso(tela) && tela === "compradora" && (
          <div style={{flex:1,overflowY:"auto"}}>
            <TelaCotacoesNovaComAbas 
              C={C} 
              s={s} 
              cotacaoInicialId={cotacaoParaAbrir}
              onCotacaoAberta={() => setCotacaoParaAbrir(null)}
              fmtBRL={fmtBRL} 
              fmtD={fmtD} 
            />
          </div>
        )}
        {temAcesso(tela) && tela === "spot" && (
          <div style={{flex:1, overflowY:"auto"}}>
            <TelaCanalSpot C={C} s={s} fmtD={fmtD} />
          </div>
        )}

        {temAcesso(tela) && tela === "ordensvenda" && (
          <div style={{flex:1, overflowY:"auto"}}>
            <TelaOrdensVenda C={C} s={s} fmtBRL={fmtBRL} fmtD={fmtD} ocInicialId={ocParaAbrir} onOcAberta={() => setOcParaAbrir(null)} />
          </div>
        )}

        {temAcesso(tela) && tela === "patio" && <div style={{ flex: 1, minHeight: 0 }}><TelaPatio C={C} s={s} usuario={usuario} /></div>}{/* 18z */}
        {temAcesso(tela) && tela === "recebimento" && (
          <div style={{ flex: 1, overflowY: "auto" }}>
            <TelaRecebimento
              C={C}
              s={s}
              onIrParaNC={(ncId) => {
                setNcParaAbrir(ncId);
                setTela("nao_conformidades");
              }}
            />
          </div>
        )}

        {temAcesso(tela) && tela === "estoque" && (
          <div style={{flex:1, overflowY:"auto"}}>
            <TelaEstoqueConsumiveis C={C} s={s} fmtBRL={fmtBRL} fmtD={fmtD} />
          </div>
        )}

        {temAcesso(tela) && tela === "historico_estoque" && (
          <div style={{flex:1, overflowY:"auto"}}>
            <TelaHistoricoMovimentacoes C={C} s={s} fmtD={fmtD} />
          </div>
        )}

        {temAcesso(tela) && tela === "aprovacoes" && (
          <div style={{flex:1, overflowY:"auto"}}>
            {/* 🔥 Adicione a prop onAtualizarBadge */}
            <TelaAprovacaoRetirada 
              C={C} 
              s={s} 
              fmtD={fmtD} 
              onAtualizarBadge={buscarTotalPendencias} 
            />
          </div>
        )}

        {temAcesso(tela)&&tela==="financeiro"&&
          <div style={{flex:1,overflowY:"auto"}}>
            <TelaFinanceiroNova chamados={chamados.dados || []} cotacoes={cotacoes.dados || []} equipamentos={equipamentos.dados || []} />
          </div>}
        
        {temAcesso(tela) && tela === "retirada" && (
          <div style={{flex:1, overflowY:"auto"}}>
            <TelaRetiradaConsumiveis 
              C={C} 
              s={s} 
              fmtBRL={fmtBRL} 
              fmtD={fmtD}
            />
          </div>
        )}

        {temAcesso(tela) && tela === "suprimentos" && <div style={{flex:1,overflowY:"auto"}}><TelaSuprimentos C={C} s={s} /></div>}{/* R1 */}
        {temAcesso(tela) && tela === "nps" && <div style={{flex:1,overflowY:"auto"}}><TelaNps C={C} s={s} /></div>}{/* N1 */}
        {temAcesso(tela) && tela === "auditorias" && <div style={{flex:1,overflowY:"auto"}}><TelaAuditorias C={C} s={s} /></div>}{/* A1 */}
        {temAcesso(tela) && tela === "analise_critica" && <div style={{flex:1,overflowY:"auto"}}><TelaAnaliseCritica C={C} s={s} /></div>}{/* R2 */}
        {temAcesso(tela) && tela === "inteligencia" && (
          <div style={{flex:1,overflowY:"auto"}}>
            <TelaInteligenciaNova 
              chamados={chamados.dados || []} 
              cotacoes={cotacoes.dados || []} 
              fornecedores={fornecedores.dados || []} 
              equipamentos={equipamentos.dados || []} 
                            perfilUsuario={usuario.perfil}
              perfisUsuario={Array.isArray(usuario.perfis) ? usuario.perfis : [usuario.perfil].filter(Boolean)}
              C={C} 
              s={s} 
              fmtBRL={fmtBRL} 
            />
          </div>
        )}
        {temAcesso(tela) && tela === "metas" && <div style={{flex:1,overflowY:"auto"}}><TelaMetas C={C} s={s} /></div>}
        {temAcesso(tela) && tela === "valor_gerado" && <div style={{flex:1,overflowY:"auto"}}><PainelValorGerado C={C} s={s} /></div>}
        {temAcesso(tela) && tela === "benchmark" && (
          <div style={{flex:1,overflowY:"auto"}}>
            <TelaBenchmarkNova 
              chamados={chamados.dados || []} 
              participaBench={participaBench} 
              setParticipaBench={setParticipaBench} 
              C={C} 
              s={s} 
              fmtBRL={fmtBRL} 
              fmtD={fmtD} 
            />
          </div>
        )}
        {temAcesso(tela)&&tela==="equipamentos"&&
          <div style={{flex:1,overflowY:"auto"}}>
            <TelaEquipamentos fmtBRL={fmtBRL} fmtD={fmtD} C={C} s={s}/>
          </div>}
        {temAcesso(tela) && tela === "fornecedores" && (
          <div style={{flex:1,overflowY:"auto"}}>
            <TelaFornecedoresNova C={C} s={s} fmtD={fmtD} />
          </div>
        )}
        {temAcesso(tela) && tela === "catalogo" && (
          <div style={{flex:1,overflowY:"auto"}}>
            <TelaCatalogo 
              itens={itens}
              setItens={setItens}
              fornecedores={fornecedores.dados || []}
              catalogo={catalogo}
              C={C} 
              s={s} 
              fmtBRL={fmtBRL} 
            />
          </div>
        )}
        {temAcesso(tela) && tela === "portalfornecedor" &&
          <div style={{flex:1,overflowY:"auto"}}>
            {/* Fase "hub do fornecedor" (2026-09): esta tela antes montava
                TelaPortalFornecedor sem token de cotação — nunca funcionava.
                Agora é o hub de gestão: lista todas as cotações do
                fornecedor logado com status derivado. O TelaPortalFornecedor
                continua existindo pro link tokenizado (rota /#/portal/cotacao/..). */}
            <TelaGestaoCotacoesFornecedor C={C} s={s} usuario={usuario} />
          </div>}

        {temAcesso(tela) && tela === "usuarios" && (
          <div style={{ flex: 1, overflowY: "auto" }}>
            <TelaUsuariosNova useUsuarios={useUsuarios} C={C} s={s} />
          </div>)}

        {temAcesso(tela) && tela === "monitor_cnpj" && (<div style={{ flex: 1, overflowY: "auto" }}><TelaMonitorCnpj C={C} s={s} onAbrir={(p) => { if (p.tipo === "oc") { if (temAcesso("ordensvenda")) { setOcParaAbrir(p.id); setTela("ordensvenda"); } } else if (temAcesso("compradora")) { setCotacaoParaAbrir(p.id); setTela("compradora"); } }} /></div>)}

        {temAcesso(tela) && tela === "configuracoes" && (
          <div style={{ flex: 1, overflowY: "auto" }}>
            <TelaConfiguracoes key={configAba||"jornada"} C={C} s={s} abaInicial={configAba} />
          </div>)}
        {temAcesso(tela) && tela === "meu_plano" && (
          <div style={{ flex: 1, overflowY: "auto" }}><MeuPlano C={C} s={s} /></div>)}{/* 18j */}

        {temAcesso(tela) && tela === "comercial" && (<div style={{ flex: 1, overflowY: "auto" }}><TelaComercial C={C} s={s} abrirProspeccao={abrirProsp} podeContratos={temAcesso("contratos")} /></div>)}
        {temAcesso(tela) && tela === "programacao" && (<div style={{ flex: 1, overflowY: "auto" }}><TelaProgramacao C={C} s={s} abrirAT={abrirAT} perfis={usuario?.perfis || [usuario?.perfil].filter(Boolean)} /></div>)}

        {temAcesso(tela) && tela === "contratos" && (
          <div style={{ flex: 1, overflowY: "auto" }}>
            <TelaContratos C={C} s={s} abrirContrato={abrirContrato} abrirOcorrencia={abrirOcorrencia} onAbrirInspecoes={temAcesso("inspecoes") ? () => setTela("inspecoes") : null} />
          </div>)}

        {temAcesso(tela) && tela === "foto_cartao" && <div style={{flex:1,overflowY:"auto"}}><TelaFotoCartao C={C} s={s} /></div>}{/* E1 */}
        {temAcesso(tela) && tela === "turismo" && <div style={{flex:1,overflowY:"auto"}}><TelaTurismo C={C} s={s} /></div>}{/* T1 */}
        {temAcesso(tela) && tela === "inspecoes" && (
          <div style={{ flex: 1, overflowY: "auto" }}>
            <TelaInspecoes C={C} s={s}
              onAbrirOS={temAcesso("ordem_servico") ? (dados) => { setNovaOSData(dados); setTela("ordem_servico"); } : null}
              onIrParaOS={temAcesso("ordem_servico") ? (id) => { setOsParaAbrir(id); setTela("ordem_servico"); } : null} />
          </div>)}

        {temAcesso(tela) && tela === "nao_conformidades" && (
          <div style={{ flex: 1, overflowY: "auto" }}>
            <TelaNaoConformidades
              C={C}
              s={s}
              fmtD={fmtD}
              initialNCId={ncParaAbrir}
              onNCInicialConsumida={() => setNcParaAbrir(null)}
              onIrParaOS={(chamadoId) => {
                setOsParaAbrir(chamadoId);
                setTela("ordem_servico");
              }}
            />
          </div>)}

        {temAcesso(tela) && tela === "historico" && (
          <div style={{flex:1,overflowY:"auto"}}>
            <TelaHistoricoPrecosNova 
              chamados={chamados.dados || []} 
              cotacoes={cotacoes.dados || []} 
              C={C} 
              s={s} 
              fmtBRL={fmtBRL} 
              fmtD={fmtD} 
            />
          </div>
        )}
        {temAcesso(tela) && tela === "relatorio" && (
          <div style={{flex:1,overflowY:"auto"}}>
            <TelaRelatorioNova 
              chamados={chamados.dados || []} 
              cotacoes={cotacoes.dados || []} 
              fornecedores={fornecedores.dados || []} 
              equipamentos={equipamentos.dados || []} 
              onAbrirPlano={abrirPlanoDeAcao} 
              tarefas={tarefas.dados || []} 
              notasPeriodo={notasPeriodo} 
              setNota={setNota} 
              C={C} 
              s={s} 
              fmtBRL={fmtBRL} 
              fmtD={fmtD} 
            />
          </div>
        )}
        {temAcesso(tela) && tela === "plano" && (
          <div style={{flex:1,overflowY:"auto"}}>
            <TelaPlanoAcaoNova useTarefas={useTarefas} onVoltar={()=>{ const v = window.qfVoltarPlano; window.qfVoltarPlano = null; if (v?.tela) { window.qfVoltarAcd = v.acd || null; navegar(v.tela); } else navegar("relatorio"); }} C={C} s={s} abrirTarefa={abrirTarefa} ambienteInicial={perfisLogado.includes("fiscal") && !perfisLogado.some(p => ["admin","gestor"].includes(p)) ? "TR" : "todos"} />
          </div>
        )}        
      </div>
      </div>

      {/* M4.7: modal de perfil */}
      {meuPerfilAberto && (
        <ModalMeuPerfil
          usuario={usuario}
          onBarra={() => setEditorBarra(true)}
          onFechar={() => setMeuPerfilAberto(false)}
          onAtualizado={(u) => {
            // Atualiza o state + localStorage pra refletir nome/telefone novos
            const novo = { ...usuario, ...u };
            setUsuario(novo);
            localStorage.setItem('usuario', JSON.stringify(novo));
          }}
        />
      )}
      </div>
    );
    if (!usuario) return <TelaLogin onLogin={login}/>;
  }

// ─────────────────────────────────────────────
// ÁRVORE DE CATEGORIAS
// ─────────────────────────────────────────────
const CATEGORIAS_ARVORE = {
  "Transportes e Logística": [
    "Sistema de Freios","Rodagem e Pneus","Suspensão","Sistema Elétrico e Iluminação",
    "Estrutura e Chassi","Componentes de Conexão","Fluidos e Lubrificantes",
    "Carroceria e Baú","Rastreamento e Telemetria","Manutenção Preventiva",
  ],
  "Manutenção Industrial": [
    "Rolamentos e Mancais","Correias e Transmissão","Filtros e Lubrificação",
    "Hidráulico e Pneumático","Elétrica e Automação","Instrumentação e Sensores",
    "Vedações e Juntas","Ferramentas e EPI",
  ],
  "Comércio e Varejo": [
    "Embalagens","Equipamentos de Loja","Refrigeração","Mobiliário Comercial",
    "Sistemas de Pagamento","Segurança Eletrônica",
  ],
  "Tecnologia e Serviços Digitais": [
    "Hardware e Infraestrutura","Software e Licenças","Telecomunicações",
    "Segurança da Informação","Cloud e Hosting",
  ],
  "Serviços Profissionais": [
    "Consultoria","Treinamento","Limpeza e Conservação","Segurança Patrimonial",
    "Alimentação (Refeitório)","Medicina do Trabalho",
  ],
  "Construção e Predial": [
    "Materiais de Construção","Instalações Elétricas","Hidráulica e Saneamento",
    "Ar Condicionado e Climatização","Elevadores e Escadas Rolantes",
  ],
};

// Validar CNPJ (dígito verificador)
function validarCNPJ(cnpj) {
  const c = cnpj.replace(/\D/g,"");
  if (c.length!==14||/^(\d)\1+$/.test(c)) return false;
  const calc = (s,n) => {
    let sum=0, pos=n-7;
    for(let i=n;i>=1;i--){sum+=parseInt(s.charAt(n-i))*pos--;if(pos<2)pos=9;}
    const r=sum%11<2?0:11-sum%11;
    return r===parseInt(s.charAt(n));
  };
  return calc(c,12)&&calc(c,13);
}

function fmtCNPJ(v) {
  const d=v.replace(/\D/g,"").slice(0,14);
  return d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,"$1.$2.$3/$4-$5")
          .replace(/^(\d{2})(\d{3})(\d{3})(\d{4})$/,"$1.$2.$3/$4")
          .replace(/^(\d{2})(\d{3})(\d{3})$/,"$1.$2.$3")
          .replace(/^(\d{2})(\d{3})$/,"$1.$2")
          .replace(/^(\d{2})$/,"$1");
}

const situacaoCfg = {
  "ATIVA":    { c:C.success, icon:"✓", risco:"Baixo"  },
  "SUSPENSA": { c:C.warn,    icon:"⚠", risco:"Médio"  },
  "INAPTA":   { c:"#ef4444", icon:"✕", risco:"Alto"   },
  "BAIXADA":  { c:"#ef4444", icon:"✕", risco:"Alto"   },
  "NULA":     { c:"#ef4444", icon:"✕", risco:"Alto"   },
};

// Contato em branco
const contatoVazio = () => ({ id:Date.now()+Math.random(), nome:"", papel:"comercial", email:"", telefone:"", whatsapp:"" });

function TelaFornecedores({ fornecedores, setFornecedores }) {
  const [aba, setAba] = useState("lista"); // lista | categorias
  const [search, setSearch] = useState("");
  const [filtroSit, setFiltroSit] = useState("todos");
  const [modal, setModal] = useState(null);
  const [catAbertas, setCatAbertas] = useState({});
  const [categoriasCustom, setCategoriasCustom] = useState({});
  const [novaCategoria, setNovaCategoria] = useState({ grupo:"", nome:"" });

  // Form completo do fornecedor
  const formVazio = () => ({
    nome:"", cnpj:"", razaoSocial:"", situacaoCNPJ:null, ultimaConsultaCNPJ:null,
    loadingCNPJ:false, erroCNPJ:null,
    endereco:"", cidade:"", estado:"", cep:"",
    contatos:[contatoVazio()],
    categoriasSel:[],
    obs:"",
  });
  const [form, setForm] = useState(formVazio());

  // Categorias combinadas
  const todasCategorias = { ...CATEGORIAS_ARVORE };
  Object.entries(categoriasCustom).forEach(([grupo, items]) => {
    if (!todasCategorias[grupo]) todasCategorias[grupo] = [];
    todasCategorias[grupo] = [...new Set([...todasCategorias[grupo], ...items])];
  });

  // Consultar CNPJ via BrasilAPI
  const consultarCNPJ = async (cnpj) => {
    const c = cnpj.replace(/\D/g,"");
    if (c.length!==14) return;
    if (!validarCNPJ(c)) { setForm(f=>({...f,erroCNPJ:"CNPJ inválido (dígito verificador).",situacaoCNPJ:null})); return; }
    setForm(f=>({...f,loadingCNPJ:true,erroCNPJ:null,situacaoCNPJ:null}));
    try {
      const res = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${c}`);
      if (!res.ok) throw new Error("CNPJ não encontrado.");
      const data = await res.json();
      setForm(f=>({...f,
        loadingCNPJ:false,
        razaoSocial: data.razao_social||f.razaoSocial,
        cidade: data.municipio||f.cidade,
        estado: data.uf||f.estado,
        cep: data.cep||f.cep,
        endereco: [data.logradouro, data.numero, data.bairro].filter(Boolean).join(", ")||f.endereco,
        situacaoCNPJ: {
          situacao: data.descricao_situacao_cadastral||"ATIVA",
          abertura: data.data_inicio_atividade,
          porte: data.porte,
          natureza: data.natureza_juridica,
          atualizado: new Date().toLocaleDateString("pt-BR"),
        },
        ultimaConsultaCNPJ: new Date().toISOString(),
      }));
    } catch(e) {
      setForm(f=>({...f, loadingCNPJ:false, erroCNPJ:e.message||"Erro ao consultar CNPJ. Verifique a conexão."}));
    }
  };

  const salvar = () => {
    if (!form.nome) return;
    const novo = {
      id: modal==="novo"?Date.now():modal.id,
      nome:form.nome, cnpj:form.cnpj, razaoSocial:form.razaoSocial,
      situacaoCNPJ:form.situacaoCNPJ, ultimaConsultaCNPJ:form.ultimaConsultaCNPJ,
      endereco:form.endereco, cidade:form.cidade, estado:form.estado, cep:form.cep,
      contatos:form.contatos.filter(c=>c.nome||c.email),
      categorias:form.categoriasSel,
      // compat com código antigo
      email: form.contatos.find(c=>c.papel==="cotacao")?.email || form.contatos[0]?.email || "",
      telefone: form.contatos[0]?.telefone||"",
      whatsapp: form.contatos.find(c=>c.whatsapp)?.whatsapp||"",
      obs:form.obs, ativo:true,
    };
    if (modal==="novo") setFornecedores(prev=>[...prev,novo]);
    else setFornecedores(prev=>prev.map(f=>f.id===novo.id?novo:f));
    setModal(null);
  };

  const abrirEditar = (f) => {
    setForm({
      nome:f.nome||"", cnpj:f.cnpj||"", razaoSocial:f.razaoSocial||"",
      situacaoCNPJ:f.situacaoCNPJ||null, ultimaConsultaCNPJ:f.ultimaConsultaCNPJ||null,
      loadingCNPJ:false, erroCNPJ:null,
      endereco:f.endereco||"", cidade:f.cidade||"", estado:f.estado||"", cep:f.cep||"",
      contatos: f.contatos?.length ? f.contatos : [contatoVazio()],
      categoriasSel: f.categorias||[],
      obs:f.obs||"",
    });
    setModal(f);
  };

  const abrirNovo = () => { setForm(formVazio()); setModal("novo"); };
  const excluir = async id => { if((await confirmar("Excluir fornecedor?"))) setFornecedores(prev=>prev.filter(f=>f.id!==id)); };

  const toggleCat = (cat) => setForm(f=>({...f, categoriasSel: f.categoriasSel.includes(cat) ? f.categoriasSel.filter(c=>c!==cat) : [...f.categoriasSel, cat]}));
  const toggleGrupo = (grupo, items) => {
    const todos = items.every(i=>form.categoriasSel.includes(i));
    setForm(f=>({...f, categoriasSel: todos ? f.categoriasSel.filter(c=>!items.includes(c)) : [...new Set([...f.categoriasSel,...items])]}));
  };

  const addContato = () => setForm(f=>({...f,contatos:[...f.contatos,contatoVazio()]}));
  const remContato = id => setForm(f=>({...f,contatos:f.contatos.filter(c=>c.id!==id)}));
  const setContato = (id,campo,val) => setForm(f=>({...f,contatos:f.contatos.map(c=>c.id===id?{...c,[campo]:val}:c)}));

  const lista = fornecedores.filter(f=>{
    const matchS = !search || f.nome.toLowerCase().includes(search.toLowerCase()) || f.cnpj?.includes(search) || f.cidade?.toLowerCase().includes(search.toLowerCase());
    const sit = f.situacaoCNPJ?.situacao||"";
    const matchF = filtroSit==="todos" || (filtroSit==="ativa"&&sit==="ATIVA") || (filtroSit==="risco"&&["SUSPENSA","INAPTA","BAIXADA"].includes(sit)) || (filtroSit==="sem_cnpj"&&!f.cnpj);
    return f.ativo!==false && matchS && matchF;
  });

  const papelLabel = { comercial:"Comercial", cotacao:"Cotação/Compras", tecnico:"Técnico", financeiro:"Financeiro", outro:"Outro" };

  return (
    <div style={{padding:"22px 24px",overflowY:"auto",height:"100%"}}>
      {/* Header */}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:20,flexWrap:"wrap",gap:12}}>
        <div>
          <div style={{fontSize:11,color:C.muted,letterSpacing:"0.1em",marginBottom:4}}>CADASTROS</div>
          <div style={{fontSize:20,fontWeight:700,color:C.text}}>Fornecedores</div>
        </div>
        <div style={{display:"flex",gap:8}}>
          <button onClick={()=>setAba(aba==="lista"?"categorias":"lista")}
            style={{...s.btn(aba==="categorias"),padding:"8px 14px",fontSize:12}}>
            🗂 {aba==="categorias"?"← Voltar":"Gerenciar Categorias"}
          </button>
          <button onClick={abrirNovo} style={{...s.btn(true),padding:"8px 18px"}}>+ Novo fornecedor</button>
        </div>
      </div>

      {/* ── ABA CATEGORIAS ── */}
      {aba==="categorias"&&(
        <div>
          <div style={{fontSize:13,color:C.muted,marginBottom:16}}>Gerencie a árvore de categorias disponível no cadastro de fornecedores.</div>
          {/* Adicionar categoria */}
          <div style={{...s.card,padding:"16px 20px",marginBottom:16}}>
            <div style={{fontSize:11,color:C.muted,letterSpacing:"0.08em",marginBottom:12}}>ADICIONAR CATEGORIA</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 2fr auto",gap:10,alignItems:"flex-end"}}>
              <div>
                <label style={s.label}>GRUPO</label>
                <select value={novaCategoria.grupo} onChange={e=>setNovaCategoria(n=>({...n,grupo:e.target.value}))}
                  style={{...s.input,appearance:"none"}}>
                  <option value="">Selecione ou crie...</option>
                  {Object.keys(todasCategorias).map(g=><option key={g} value={g}>{g}</option>)}
                  <option value="__novo__">+ Novo grupo</option>
                </select>
              </div>
              {novaCategoria.grupo==="__novo__"&&(
                <Input label="Nome do novo grupo" value={novaCategoria.grupoNome||""} onChange={e=>setNovaCategoria(n=>({...n,grupoNome:e.target.value}))} placeholder="Ex: Agronegócio"/>
              )}
              <div>
                <label style={s.label}>SUBCATEGORIA</label>
                <input value={novaCategoria.nome} onChange={e=>setNovaCategoria(n=>({...n,nome:e.target.value}))}
                  placeholder="Ex: Implementos Agrícolas" style={s.input}/>
              </div>
              <button onClick={()=>{
                const grupo = novaCategoria.grupo==="__novo__"?(novaCategoria.grupoNome||"").trim():novaCategoria.grupo;
                const nome = novaCategoria.nome.trim();
                if(!grupo||!nome) return;
                setCategoriasCustom(prev=>({...prev,[grupo]:[...(prev[grupo]||[]),nome]}));
                setNovaCategoria({grupo:"",nome:""});
              }} style={{...s.btn(true),padding:"9px 16px",marginBottom:0}}>+ Adicionar</button>
            </div>
          </div>
          {/* Árvore completa */}
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {Object.entries(todasCategorias).map(([grupo,items])=>(
              <div key={grupo} style={{...s.card,overflow:"hidden"}}>
                <div style={{padding:"12px 18px",display:"flex",alignItems:"center",justifyContent:"space-between",background:`${C.accent}08`}}>
                  <span style={{fontSize:13,fontWeight:600,color:C.text}}>{grupo}</span>
                  <span style={{fontSize:11,color:C.muted}}>{items.length} subcategorias</span>
                </div>
                <div style={{padding:"10px 18px",display:"flex",flexWrap:"wrap",gap:6}}>
                  {items.map(it=>(
                    <span key={it} style={{...s.tag(C.accent),display:"inline-flex",alignItems:"center",gap:6}}>
                      {it}
                      {categoriasCustom[grupo]?.includes(it)&&(
                        <span onClick={()=>setCategoriasCustom(prev=>({...prev,[grupo]:prev[grupo].filter(x=>x!==it)}))}
                          style={{cursor:"pointer",color:"#ef4444",fontSize:10,lineHeight:1}}>✕</span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── ABA LISTA ── */}
      {aba==="lista"&&(
        <>
          {/* Filtros */}
          <div style={{display:"flex",gap:10,marginBottom:16,flexWrap:"wrap"}}>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar por nome, CNPJ ou cidade..."
              style={{...s.input,flex:1,minWidth:200,marginBottom:0}}/>
            {["todos","ativa","risco","sem_cnpj"].map(f=>(
              <button key={f} onClick={()=>setFiltroSit(f)}
                style={{background:filtroSit===f?"#1e2a3f":"transparent",border:`1px solid ${filtroSit===f?C.accent:C.border}`,borderRadius:6,padding:"6px 12px",color:filtroSit===f?C.accent:C.muted,fontSize:12,cursor:"pointer",fontFamily:"inherit"}}>
                {{todos:"Todos",ativa:"✓ Ativos",risco:"⚠ Com risco",sem_cnpj:"Sem CNPJ"}[f]}
              </button>
            ))}
          </div>

          <div style={{...s.card,overflow:"hidden"}}>
            <div className="qf-cab" style={{display:"grid",gridTemplateColumns:"2fr 130px 1fr 1fr 1fr 100px 80px",padding:"10px 18px",background:C.bg,borderBottom:`1px solid ${C.border}`,fontSize:10,color:C.muted,letterSpacing:"0.08em"}}>
              <span>FORNECEDOR / RAZÃO SOCIAL</span><span>CNPJ</span><span>CIDADE/UF</span><span>CONTATO PRINCIPAL</span><span>CATEGORIAS</span><span>SITUAÇÃO</span><span></span>
            </div>
            {lista.map((f,i)=>{
              const sit = f.situacaoCNPJ?.situacao;
              const sitCfg = sit?situacaoCfg[sit]:null;
              const contatoPrincipal = f.contatos?.find(c=>c.papel==="cotacao")||f.contatos?.[0];
              return(
                <div className="qf-linha" key={f.id} style={{display:"grid",gridTemplateColumns:"2fr 130px 1fr 1fr 1fr 100px 80px",padding:"13px 18px",borderBottom:i<lista.length-1?`1px solid ${C.border}22`:"none",alignItems:"center"}}>
                  <div>
                    <div style={{fontSize:13,color:C.text,fontWeight:500}}>{f.nome}</div>
                    {f.razaoSocial&&f.razaoSocial!==f.nome&&<div style={{fontSize:10,color:C.muted}}>{f.razaoSocial}</div>}
                  </div>
                  <div style={{fontSize:11,color:C.accent,fontFamily:"'IBM Plex Mono',monospace"}}>{f.cnpj||<span style={{color:C.muted}}>—</span>}</div>
                  <div style={{fontSize:12,color:C.textSub}}>{f.cidade&&f.estado?`${f.cidade}/${f.estado}`:"—"}</div>
                  <div>
                    {contatoPrincipal?.nome&&<div style={{fontSize:12,color:C.text}}>{contatoPrincipal.nome}</div>}
                    {contatoPrincipal?.whatsapp?(
                      <a href={`https://wa.me/${contatoPrincipal.whatsapp}`} target="_blank" rel="noreferrer"
                        style={{fontSize:11,color:"#22c55e",textDecoration:"none",display:"inline-flex",alignItems:"center",gap:3}}>
                        💬 WhatsApp
                      </a>
                    ):contatoPrincipal?.email?(
                      <div style={{fontSize:11,color:C.accent}}>{contatoPrincipal.email}</div>
                    ):<span style={{fontSize:11,color:C.muted}}>—</span>}
                  </div>
                  <div style={{display:"flex",gap:3,flexWrap:"wrap"}}>
                    {(f.categorias||[]).slice(0,2).map(c=><span key={c} style={{fontSize:9,background:C.border,borderRadius:3,padding:"1px 5px",color:C.muted}}>{c}</span>)}
                    {(f.categorias||[]).length>2&&<span style={{fontSize:9,color:C.muted}}>+{(f.categorias||[]).length-2}</span>}
                  </div>
                  <div>
                    {sitCfg?(
                      <span style={{...s.tag(sitCfg.c),fontSize:10}}>{sitCfg.icon} {sit}</span>
                    ):<span style={{fontSize:10,color:C.muted}}>Não verificado</span>}
                    {f.situacaoCNPJ?.atualizado&&<div style={{fontSize:9,color:C.muted,marginTop:2}}>{f.situacaoCNPJ.atualizado}</div>}
                  </div>
                  <div style={{display:"flex",gap:5}}>
                    <button onClick={()=>abrirEditar(f)} style={{background:"transparent",border:`1px solid ${C.border}`,borderRadius:5,padding:"4px 8px",color:C.muted,fontSize:11,cursor:"pointer",fontFamily:"inherit"}}>✏</button>
                    <button onClick={()=>excluir(f.id)} style={{background:"transparent",border:`1px solid #ef444433`,borderRadius:5,padding:"4px 7px",color:"#ef4444",fontSize:11,cursor:"pointer",fontFamily:"inherit"}}>✕</button>
                  </div>
                </div>
              );
            })}
            {lista.length===0&&<div style={{padding:32,textAlign:"center",color:C.muted,fontSize:13}}>Nenhum fornecedor encontrado</div>}
          </div>
        </>
      )}

      {/* ── MODAL CADASTRO COMPLETO ── */}
      {modal&&(
        <Modal title={modal==="novo"?"Novo fornecedor":"Editar fornecedor"} onClose={()=>setModal(null)} width={620}>
          <div style={{display:"flex",flexDirection:"column",gap:0}}>

            {/* SEÇÃO 1 — Dados da empresa */}
            <div style={{fontSize:11,color:C.muted,letterSpacing:"0.08em",marginBottom:12}}>DADOS DA EMPRESA</div>
            <Input label="Nome fantasia *" value={form.nome} onChange={e=>setForm(f=>({...f,nome:e.target.value}))}/>

            {/* CNPJ com consulta */}
            <div style={{marginBottom:14}}>
              <label style={s.label}>CNPJ</label>
              <div style={{display:"flex",gap:8}}>
                <input value={form.cnpj} onChange={e=>setForm(f=>({...f,cnpj:fmtCNPJ(e.target.value),erroCNPJ:null,situacaoCNPJ:null}))}
                  placeholder="00.000.000/0000-00" style={{...s.input,flex:1,fontFamily:"'IBM Plex Mono',monospace"}}/>
                <button onClick={()=>consultarCNPJ(form.cnpj)} disabled={form.loadingCNPJ||form.cnpj.replace(/\D/g,"").length!==14}
                  style={{...s.btn(form.cnpj.replace(/\D/g,"").length===14&&!form.loadingCNPJ,"#0891b2"),padding:"0 14px",whiteSpace:"nowrap",fontSize:12}}>
                  {form.loadingCNPJ?"⟳ Consultando...":"🔍 Consultar Receita"}
                </button>
              </div>
              {/* Resultado da consulta */}
              {form.erroCNPJ&&<div style={{fontSize:11,color:"#ef4444",marginTop:5,background:"#2d1515",borderRadius:5,padding:"5px 10px"}}>{form.erroCNPJ}</div>}
              {form.situacaoCNPJ&&(()=>{
                const sit=form.situacaoCNPJ.situacao||"ATIVA";
                const cfg=situacaoCfg[sit]||{c:C.muted,icon:"?",risco:"Desconhecido"};
                return(
                  <div style={{marginTop:8,background:`${cfg.c}12`,border:`1px solid ${cfg.c}33`,borderRadius:7,padding:"10px 14px"}}>
                    <div style={{display:"flex",gap:12,alignItems:"center",flexWrap:"wrap"}}>
                      <span style={{...s.tag(cfg.c),fontSize:11}}>{cfg.icon} {sit} — Risco {cfg.risco}</span>
                      {form.situacaoCNPJ.porte&&<span style={{fontSize:11,color:C.textSub}}>Porte: {form.situacaoCNPJ.porte}</span>}
                      {form.situacaoCNPJ.abertura&&<span style={{fontSize:11,color:C.textSub}}>Abertura: {form.situacaoCNPJ.abertura}</span>}
                    </div>
                    {form.situacaoCNPJ.natureza&&<div style={{fontSize:11,color:C.muted,marginTop:4}}>{form.situacaoCNPJ.natureza}</div>}
                    <div style={{fontSize:10,color:C.muted,marginTop:4}}>Consultado em: {form.situacaoCNPJ.atualizado}</div>
                  </div>
                );
              })()}
            </div>

            <Input label="Razão social" value={form.razaoSocial} onChange={e=>setForm(f=>({...f,razaoSocial:e.target.value}))} placeholder="Preenchida automaticamente pela consulta CNPJ"/>
            <Input label="Endereço" value={form.endereco} onChange={e=>setForm(f=>({...f,endereco:e.target.value}))} placeholder="Rua, número, bairro"/>
            <div style={{display:"grid",gridTemplateColumns:"2fr 1fr 60px",gap:10}}>
              <Input label="Cidade" value={form.cidade} onChange={e=>setForm(f=>({...f,cidade:e.target.value}))}/>
              <Input label="Estado (UF)" value={form.estado} onChange={e=>setForm(f=>({...f,estado:e.target.value.slice(0,2).toUpperCase()}))} placeholder="SP"/>
              <Input label="CEP" value={form.cep} onChange={e=>setForm(f=>({...f,cep:e.target.value}))}/>
            </div>

            {/* SEÇÃO 2 — Contatos */}
            <div style={{fontSize:11,color:C.muted,letterSpacing:"0.08em",marginBottom:12,marginTop:8,paddingTop:12,borderTop:`1px solid ${C.border}`}}>CONTATOS</div>
            {form.contatos.map((ct,idx)=>(
              <div key={ct.id} style={{background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,padding:"12px 14px",marginBottom:10}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
                  <select value={ct.papel} onChange={e=>setContato(ct.id,"papel",e.target.value)}
                    style={{...s.input,width:"auto",padding:"4px 8px",fontSize:11,marginBottom:0,appearance:"none"}}>
                    {Object.entries(papelLabel).map(([k,v])=><option key={k} value={k}>{v}</option>)}
                  </select>
                  {form.contatos.length>1&&(
                    <button onClick={()=>remContato(ct.id)} style={{background:"transparent",border:"none",color:"#ef4444",fontSize:14,cursor:"pointer"}}>✕</button>
                  )}
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                  <input value={ct.nome} onChange={e=>setContato(ct.id,"nome",e.target.value)} placeholder="Nome do contato" style={{...s.input,fontSize:12}}/>
                  <input value={ct.email} onChange={e=>setContato(ct.id,"email",e.target.value)} placeholder="email@fornecedor.com" style={{...s.input,fontSize:12}}/>
                  <input value={ct.telefone} onChange={e=>setContato(ct.id,"telefone",e.target.value)} placeholder="(11) 3333-4444" style={{...s.input,fontSize:12}}/>
                  <div style={{position:"relative"}}>
                    <input value={ct.whatsapp} onChange={e=>setContato(ct.id,"whatsapp",e.target.value)} placeholder="55119..." style={{...s.input,fontSize:12}}/>
                    {ct.whatsapp&&<a href={`https://wa.me/${ct.whatsapp}`} target="_blank" rel="noreferrer" style={{fontSize:10,color:"#22c55e",position:"absolute",right:8,top:"50%",transform:"translateY(-50%)"}}>💬</a>}
                  </div>
                </div>
              </div>
            ))}
            <button onClick={addContato} style={{background:"transparent",border:`1px dashed ${C.border}`,borderRadius:7,padding:"8px",color:C.muted,fontSize:12,cursor:"pointer",fontFamily:"inherit",marginBottom:12,width:"100%"}}>
              + Adicionar contato
            </button>

            {/* SEÇÃO 3 — Categorias */}
            <div style={{fontSize:11,color:C.muted,letterSpacing:"0.08em",marginBottom:10,paddingTop:12,borderTop:`1px solid ${C.border}`}}>CATEGORIAS DE FORNECIMENTO</div>
            <div style={{maxHeight:220,overflowY:"auto",border:`1px solid ${C.border}`,borderRadius:8,padding:10,marginBottom:14}}>
              {Object.entries(todasCategorias).map(([grupo,items])=>{
                const aberta=catAbertas[grupo]!==false;
                const todosGrupo=items.every(i=>form.categoriasSel.includes(i));
                const algunsGrupo=items.some(i=>form.categoriasSel.includes(i));
                return(
                  <div key={grupo} style={{marginBottom:6}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,padding:"5px 6px",cursor:"pointer",borderRadius:5,background:algunsGrupo?`${C.accent}10`:"transparent"}}
                      onClick={()=>setCatAbertas(p=>({...p,[grupo]:!aberta}))}>
                      <span style={{fontSize:10,color:C.muted,width:12}}>{aberta?"▼":"▶"}</span>
                      <div onClick={e=>{e.stopPropagation();toggleGrupo(grupo,items);}}
                        style={{width:14,height:14,borderRadius:3,border:`2px solid ${todosGrupo?C.accent:algunsGrupo?"#818cf8":C.border}`,background:todosGrupo?C.accent:algunsGrupo?"#818cf822":"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                        {todosGrupo&&<span style={{fontSize:9,color:"#fff"}}>✓</span>}
                        {!todosGrupo&&algunsGrupo&&<span style={{fontSize:9,color:"#818cf8"}}>-</span>}
                      </div>
                      <span style={{fontSize:12,fontWeight:600,color:C.text}}>{grupo}</span>
                      <span style={{fontSize:10,color:C.muted,marginLeft:"auto"}}>{items.filter(i=>form.categoriasSel.includes(i)).length}/{items.length}</span>
                    </div>
                    {aberta&&(
                      <div style={{paddingLeft:28,display:"flex",flexWrap:"wrap",gap:5,marginTop:4}}>
                        {items.map(it=>{
                          const sel=form.categoriasSel.includes(it);
                          return(
                            <div key={it} onClick={()=>toggleCat(it)}
                              style={{display:"inline-flex",alignItems:"center",gap:5,padding:"3px 8px",borderRadius:5,border:`1px solid ${sel?C.accent:C.border}`,background:sel?`${C.accent}18`:C.bg,cursor:"pointer",fontSize:11,color:sel?C.accent:C.muted}}>
                              {sel&&<span style={{fontSize:9}}>✓</span>}
                              {it}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {form.categoriasSel.length>0&&(
              <div style={{fontSize:11,color:C.muted,marginBottom:12}}>
                Selecionadas: <strong style={{color:C.accent}}>{form.categoriasSel.length}</strong> — {form.categoriasSel.slice(0,4).join(", ")}{form.categoriasSel.length>4?` +${form.categoriasSel.length-4}`:""}
              </div>
            )}

            {/* SEÇÃO 4 — Observações */}
            <div style={{marginBottom:16,paddingTop:4,borderTop:`1px solid ${C.border}`}}>
              <label style={{...s.label,marginTop:12}}>OBSERVAÇÕES INTERNAS</label>
              <textarea value={form.obs} onChange={e=>setForm(f=>({...f,obs:e.target.value}))} rows={2}
                placeholder="Condições de pagamento, prazo padrão, histórico de relacionamento..." style={{...s.input,resize:"none"}}/>
            </div>

            <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
              <button onClick={()=>setModal(null)} style={{...s.btn(false),padding:"8px 18px"}}>Cancelar</button>
              <button onClick={salvar} disabled={!form.nome} style={s.btn(!!form.nome)}>Salvar fornecedor</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// TELA: TÉCNICO
// ─────────────────────────────────────────────
function TelaTecnico({equipamentos,onChamadoAberto}){
  const [form,setForm]=useState({peca:"",codigo:"",equipamentoId:"",urgencia:"media",categoria:"corretiva",tecnico:"",descricao:""});
  const [eqSearch,setEqSearch]=useState("");
  const [showDrop,setShowDrop]=useState(false);
  const [enviado,setEnviado]=useState(null);
  const ref=useRef();
  const eqFiltrados=equipamentos.filter(e=>e.ativo!==false&&(e.nome.toLowerCase().includes(eqSearch.toLowerCase())||e.tag.toLowerCase().includes(eqSearch.toLowerCase())));
  const eqSel=equipamentos.find(e=>e.id===parseInt(form.equipamentoId));
  useEffect(()=>{const h=e=>{if(ref.current&&!ref.current.contains(e.target))setShowDrop(false);};document.addEventListener("mousedown",h);return()=>document.removeEventListener("mousedown",h);},[]);
  const submit=()=>{
    const numero=gerarCOT();
    const novo={id:Date.now(),numero,...form,equipamentoId:parseInt(form.equipamentoId),abertura:new Date().toISOString().replace("T"," ").slice(0,16),status:"aguardando_cotacao"};
    onChamadoAberto(novo);setEnviado(novo);
  };
  if(enviado)return(
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:"100%",gap:20,padding:40}}>
      <div style={{fontSize:52}}>✅</div>
      <div style={{fontSize:22,fontWeight:700,color:C.text}}>Chamado aberto!</div>
      <div style={{...s.card,padding:"20px 28px",textAlign:"center",minWidth:320}}>
        <div style={{fontSize:11,color:C.muted,marginBottom:4}}>NÚMERO DO CHAMADO</div>
        <div style={{fontSize:22,fontWeight:700,color:C.accent,fontFamily:"'IBM Plex Mono',monospace"}}>{enviado.numero}</div>
        <div style={{fontSize:13,color:C.textSub,marginTop:10}}>{enviado.peca}</div>
        <div style={{fontSize:12,color:C.muted,marginTop:4}}>{eqSel?.nome}</div>
      </div>
      <button onClick={()=>{setEnviado(null);setForm({peca:"",codigo:"",equipamentoId:"",urgencia:"media",categoria:"corretiva",tecnico:"",descricao:""});setEqSearch("");}} style={{...s.btn(true),marginTop:8}}>Abrir outro chamado</button>
    </div>
  );
  return(
    <div style={{maxWidth:520,margin:"0 auto",padding:"32px 24px",overflowY:"auto"}}>
      <div style={{marginBottom:24}}>
        <div style={{fontSize:11,color:C.muted,letterSpacing:"0.1em",marginBottom:6}}>ABERTURA DE CHAMADO</div>
        <div style={{fontSize:22,fontWeight:700,color:C.text}}>Nova solicitação de peça</div>
      </div>
      <div style={{...s.card,padding:24}}>
        <Input label="Peça / Componente *" value={form.peca} onChange={e=>setForm(f=>({...f,peca:e.target.value}))} placeholder="Ex: Rolamento SKF 6205"/>
        <Input label="Código / Referência" value={form.codigo} onChange={e=>setForm(f=>({...f,codigo:e.target.value}))} placeholder="Ex: 6205-2RS1"/>
        <div style={{marginBottom:14,position:"relative"}} ref={ref}>
          <label style={s.label}>EQUIPAMENTO *</label>
          <input value={eqSel?`${eqSel.tag} — ${eqSel.nome}`:eqSearch}
            onChange={e=>{setEqSearch(e.target.value);setForm(f=>({...f,equipamentoId:""}));setShowDrop(true);}}
            onFocus={()=>setShowDrop(true)} placeholder="Buscar equipamento por nome ou TAG..." style={s.input}/>
          {showDrop&&eqFiltrados.length>0&&(
            <div style={{position:"absolute",top:"100%",left:0,right:0,background:"#1a2233",border:`1px solid ${C.border}`,borderRadius:6,zIndex:50,marginTop:4,maxHeight:200,overflowY:"auto"}}>
              {eqFiltrados.map(eq=>(
                <div key={eq.id} onClick={()=>{setForm(f=>({...f,equipamentoId:eq.id}));setEqSearch("");setShowDrop(false);}}
                  style={{padding:"10px 14px",cursor:"pointer",borderBottom:`1px solid ${C.border}22`}}
                  onMouseEnter={e=>e.currentTarget.style.background="#1e2a3f"}
                  onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                  <div style={{fontSize:13,color:C.text}}>{eq.nome}</div>
                  <div style={{fontSize:11,color:C.accent}}>{eq.tag} · {eq.local}</div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
          <Select label="Urgência" value={form.urgencia} onChange={e=>setForm(f=>({...f,urgencia:e.target.value}))}>
            <option value="baixa">🟢 Baixa — preventiva</option>
            <option value="media">🟡 Média — necessário em breve</option>
            <option value="alta">🔴 Alta — equipamento parado</option>
          </Select>
          <Select label="Categoria" value={form.categoria} onChange={e=>setForm(f=>({...f,categoria:e.target.value}))}>
            <option value="corretiva">Corretiva</option>
            <option value="preventiva">Preventiva</option>
            <option value="preditiva">Preditiva</option>
          </Select>
        </div>
        <Input label="Seu nome *" value={form.tecnico} onChange={e=>setForm(f=>({...f,tecnico:e.target.value}))} placeholder="Ex: Carlos Mendes"/>
        <div style={{marginBottom:14}}>
          <label style={s.label}>DESCRIÇÃO DO PROBLEMA</label>
          <textarea value={form.descricao} onChange={e=>setForm(f=>({...f,descricao:e.target.value}))} rows={3} placeholder="Descreva o problema ou necessidade..." style={{...s.input,resize:"none"}}/>
        </div>
        <button onClick={submit} disabled={!form.peca||!form.equipamentoId||!form.tecnico}
          style={{...s.btn(form.peca&&form.equipamentoId&&form.tecnico,"#238636"),width:"100%",padding:13,fontSize:14}}>
          Abrir chamado →
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// TELA: COMPRADORA
// ─────────────────────────────────────────────
function TelaCompradora({chamados,setChamados,cotacoes,setCotacoes,fornecedores,equipamentos}){
  const [aba,setAba]=useState("cotacoes");
  const [search,setSearch]=useState("");
  const [filtro,setFiltro]=useState("todos");
  const [expandido,setExpandido]=useState(null);
  const [modalIniciar,setModalIniciar]=useState(null);
  const [modalEmail,setModalEmail]=useState(null);
  const [modalResposta,setModalResposta]=useState(null);
  const [modalFinalizar,setModalFinalizar]=useState(null);
  const [fornSel,setFornSel]=useState([]);
  const [respostaForm,setRespostaForm]=useState({valor:"",prazo:""});
  const [finalizarForm,setFinalizarForm]=useState({valorNegociado:"",aprovadoPor:""});

  const aguardando=chamados.filter(c=>c.status==="aguardando_cotacao");
  const semResposta=cotacoes.filter(c=>c.fornecedores.some(f=>f.status==="sem_resposta")).length;

  const enviarCotacao=()=>{
    const flist=fornecedores.filter(f=>fornSel.includes(f.id));
    const nova={id:Date.now(),chamadoId:modalIniciar.id,dataEnvio:new Date().toISOString().split("T")[0],status:"em_curso",
      fornecedores:flist.map(f=>({fornecedorId:f.id,nome:f.nome,email:f.email,status:"pendente",valor:null,prazo:null,dataResposta:null,token:`tok_${Math.random().toString(36).slice(2,9)}`}))};
    setCotacoes(prev=>[...prev,nova]);
    setChamados(prev=>prev.map(c=>c.id===modalIniciar.id?{...c,status:"cotando"}:c));
    setModalIniciar(null);
  };

  const registrarResposta=()=>{
    const {cotId,fornIdx}=modalResposta;
    const val=parseFloat(respostaForm.valor), prazo=parseInt(respostaForm.prazo);
    const frete=respostaForm.frete||"CIF";
    const valorFrete=frete==="FOB"?parseFloat(respostaForm.valorFrete||0):0;
    if(!val||!prazo)return;
    setCotacoes(prev=>prev.map(c=>{
      if(c.id!==cotId)return c;
      const fs=c.fornecedores.map((f,i)=>i!==fornIdx?f:{...f,status:"respondido",valor:val,prazo,frete,valorFrete,dataResposta:new Date().toISOString().split("T")[0]});
      return{...c,fornecedores:fs};
    }));
    setModalResposta(null);setRespostaForm({valor:"",prazo:"",frete:"CIF",valorFrete:""});
  };

  const confirmarFinalizar=()=>{
    const {cotId,melhor}=modalFinalizar;
    const cot=cotacoes.find(c=>c.id===cotId);
    if(!cot)return;
    const valNeg=finalizarForm.valorNegociado?parseFloat(finalizarForm.valorNegociado):null;
    const abertura=chamados.find(c=>c.id===cot.chamadoId)?.abertura;
    const leadTime=abertura?Math.max(1,Math.floor((new Date()-new Date(abertura))/86400000)):null;
    setCotacoes(prev=>prev.map(c=>c.id!==cotId?c:{...c,status:"finalizado"}));
    setChamados(prev=>prev.map(c=>c.id!==cot.chamadoId?c:{...c,status:"finalizado",valorAprovado:melhor.valor,valorNegociado:valNeg,fornecedorAprovado:melhor.nome,aprovadoPor:finalizarForm.aprovadoPor||"(não informado)",leadTime}));
    setModalFinalizar(null);setFinalizarForm({valorNegociado:"",aprovadoPor:""});
  };

  const cotsFiltered=cotacoes.filter(c=>{
    const ch=chamados.find(x=>x.id===c.chamadoId);
    const eq=equipamentos.find(e=>e.id===ch?.equipamentoId);
    const term=search.toLowerCase();
    const matchSearch=!term||ch?.peca.toLowerCase().includes(term)||ch?.numero?.toLowerCase().includes(term)||eq?.nome.toLowerCase().includes(term)||eq?.tag.toLowerCase().includes(term);
    const matchFiltro=filtro==="todos"||(filtro==="em_curso"&&c.status==="em_curso")||(filtro==="finalizado"&&c.status==="finalizado")||(filtro==="sem_resposta"&&c.fornecedores.some(f=>f.status==="sem_resposta"))||(filtro==="urgente"&&ch?.urgencia==="alta"&&c.status==="em_curso");
    return matchSearch&&matchFiltro;
  });

  return(
    <div style={{display:"flex",flexDirection:"column",height:"100%"}}>
      <div style={{background:C.surface,borderBottom:`1px solid ${C.border}`,padding:"0 24px",display:"flex",gap:0,flexShrink:0}}>
        {[{id:"cotacoes",l:"Cotações"},{id:"aguardando",l:"Aguardando"}].map(t=>(
          <button key={t.id} onClick={()=>setAba(t.id)}
            style={{background:"transparent",border:"none",borderBottom:aba===t.id?`2px solid ${C.accent}`:"2px solid transparent",padding:"13px 20px",color:aba===t.id?C.text:C.muted,fontSize:13,cursor:"pointer",fontFamily:"inherit",whiteSpace:"nowrap"}}>
            {t.l}{t.id==="aguardando"&&aguardando.length>0&&<span style={{marginLeft:6,background:"#ef4444",borderRadius:10,padding:"1px 6px",fontSize:10,color:"#fff"}}>{aguardando.length}</span>}
          </button>
        ))}
      </div>

      <div style={{flex:1,overflowY:"auto",padding:"20px 24px"}}>
        {aba==="cotacoes"&&(
          <>
            <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginBottom:18}}>
              {[
                {l:"Em andamento",v:cotacoes.filter(c=>c.status==="em_curso").length,c:C.accent},
                {l:"Finalizados",v:cotacoes.filter(c=>c.status==="finalizado").length,c:C.success},
                {l:"Sem resposta",v:semResposta,c:"#ef4444"},
                {l:"Aguardando cotação",v:aguardando.length,c:"#f78500"},
              ].map(k=>(
                <div key={k.l} style={{...s.card,padding:"14px 18px",borderLeft:`3px solid ${k.c}`}}>
                  <div style={{fontSize:10,color:C.muted,letterSpacing:"0.07em",marginBottom:6}}>{k.l.toUpperCase()}</div>
                  <div style={{fontSize:26,fontWeight:700,color:k.c}}>{k.v}</div>
                </div>
              ))}
            </div>
            <div style={{display:"flex",gap:10,marginBottom:16,flexWrap:"wrap"}}>
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar por número, peça, equipamento..." style={{...s.input,width:300,marginBottom:0}}/>
              {["todos","em_curso","finalizado","urgente","sem_resposta"].map(f=>(
                <button key={f} onClick={()=>setFiltro(f)} style={{background:filtro===f?"#1e2a3f":"transparent",border:`1px solid ${filtro===f?C.accent:C.border}`,borderRadius:6,padding:"7px 14px",color:filtro===f?C.accent:C.muted,fontSize:12,cursor:"pointer",fontFamily:"inherit"}}>
                  {{todos:"Todos",em_curso:"Em curso",finalizado:"Finalizados",urgente:"Urgentes",sem_resposta:"Sem resposta"}[f]}
                </button>
              ))}
            </div>
            <div style={{...s.card,overflow:"hidden"}}>
              <div className="qf-cab" style={{display:"grid",gridTemplateColumns:"120px 2fr 1.2fr 60px 2fr 110px 100px 32px",padding:"10px 18px",background:C.bg,borderBottom:`1px solid ${C.border}`,fontSize:10,color:C.muted,letterSpacing:"0.08em"}}>
                <span>Nº COT.</span><span>PEÇA</span><span>EQUIPAMENTO</span><span>DIAS</span><span>STATUS</span><span>MENOR VALOR</span><span>PROCESSO</span><span></span>
              </div>
              {cotsFiltered.map(cot=>{
                const ch=chamados.find(c=>c.id===cot.chamadoId);
                const eq=equipamentos.find(e=>e.id===ch?.equipamentoId);
                if(!ch)return null;
                const menor=getMenor(cot.fornecedores);
                const melhor=cot.fornecedores.filter(f=>f.valor!=null).sort((a,b)=>a.valor-b.valor)[0];
                const dias=diasDesde(cot.dataEnvio);
                const exp=expandido===cot.id;
                return(
                  <div key={cot.id} style={{borderBottom:`1px solid ${C.border}22`}}>
                    <div className="qf-linha" onClick={()=>setExpandido(exp?null:cot.id)}
                      style={{display:"grid",gridTemplateColumns:"120px 2fr 1.2fr 60px 2fr 110px 100px 32px",padding:"12px 18px",cursor:"pointer",background:exp?"#151d2e":"transparent",alignItems:"center"}}
                      onMouseEnter={e=>!exp&&(e.currentTarget.style.background="#111927")}
                      onMouseLeave={e=>!exp&&(e.currentTarget.style.background="transparent")}>
                      <span style={{fontSize:11,color:C.accent,fontFamily:"'IBM Plex Mono',monospace"}}>{ch.numero}</span>
                      <div>
                        <div style={{display:"flex",gap:7,alignItems:"center"}}>
                          <span style={{width:6,height:6,borderRadius:"50%",background:urgCfg[ch.urgencia].c,flexShrink:0}}/>
                          <span style={{fontSize:13,color:C.text,fontWeight:500}}>{ch.peca}</span>
                        </div>
                        <div style={{fontSize:11,color:C.muted,paddingLeft:13,marginTop:2}}>{ch.tecnico}</div>
                      </div>
                      <div>
                        <div style={{fontSize:12,color:C.textSub}}>{eq?.nome||"—"}</div>
                        <div style={{fontSize:10,color:C.accent}}>{eq?.tag}</div>
                      </div>
                      <div style={{fontSize:13,fontWeight:700,color:dias>3?"#ef4444":dias>1?"#f59e0b":"#22c55e"}}>{dias}d</div>
                      <div style={{display:"flex",flexDirection:"column",gap:3}}>
                        {cot.fornecedores.map((f,i)=>(
                          <div key={i} style={{display:"flex",gap:6,alignItems:"center"}}>
                            <Badge cfg={fsCfg[f.status]}/>
                            {f.valor&&<span style={{fontSize:11,color:C.muted}}>{fmtBRL(f.valor)}</span>}
                          </div>
                        ))}
                      </div>
                      <div>{menor?<span style={{fontSize:14,fontWeight:700,color:C.success}}>{fmtBRL(menor)}</span>:<span style={{color:C.muted}}>—</span>}</div>
                      <span style={{fontSize:11,borderRadius:4,padding:"3px 8px",fontWeight:500,background:cot.status==="finalizado"?"#0f2f1a":"#0f1e35",color:cot.status==="finalizado"?C.success:C.accent,border:`1px solid ${cot.status==="finalizado"?C.success:C.accent}33`}}>
                        {cot.status==="finalizado"?"✓ Finalizado":"⏳ Em curso"}
                      </span>
                      <span style={{color:C.muted,fontSize:13,textAlign:"center"}}>{exp?"▲":"▼"}</span>
                    </div>
                    {exp&&(
                      <div style={{background:C.bg,borderTop:`1px solid ${C.border}22`,padding:"16px 18px 16px 30px"}}>
                        {melhor&&cot.status==="em_curso"&&(
                          <div style={{background:"#0f2f1a",border:`1px solid ${C.success}44`,borderRadius:8,padding:"10px 16px",marginBottom:14,display:"flex",alignItems:"center",gap:10}}>
                            <span>🏆</span>
                            <span style={{fontSize:13,color:C.success,fontWeight:600}}>{melhor.nome} — {fmtBRL(melhor.valor)} · {melhor.prazo}d úteis</span>
                            <button onClick={()=>{setModalFinalizar({cotId:cot.id,melhor});setFinalizarForm({valorNegociado:"",aprovadoPor:"Mariana Costa"});}}
                              style={{marginLeft:"auto",...s.btn(true,"#238636"),padding:"6px 16px",fontSize:12}}>
                              Aprovar e finalizar
                            </button>
                          </div>
                        )}
                        {cot.fornecedores.map((f,i)=>(
                          <div key={i} style={{display:"flex",alignItems:"center",justifyContent:"space-between",...s.card,padding:"10px 14px",marginBottom:6}}>
                            <div style={{display:"flex",alignItems:"center",gap:10}}>
                              <Badge cfg={fsCfg[f.status]}/>
                              <span style={{fontSize:13,color:C.text}}>{f.nome}</span>
                              {f.dataResposta&&<span style={{fontSize:11,color:C.muted}}>Resp: {fmtD(f.dataResposta)}</span>}
                              {f.prazo&&<span style={{fontSize:11,color:C.muted}}>{f.prazo}d úteis</span>}
                            </div>
                            <div style={{display:"flex",gap:8,alignItems:"center"}}>
                              {f.valor?<span style={{fontSize:14,fontWeight:700,color:f.valor===menor?C.success:C.text}}>{fmtBRL(f.valor)}{f.valor===menor&&<span style={{fontSize:10,color:C.success}}> ◀</span>}</span>
                                :<span style={{fontSize:12,color:C.muted}}>Sem proposta</span>}
                              {f.status!=="respondido"&&(
                                <>
                                  <button onClick={()=>{setModalResposta({cotId:cot.id,fornIdx:i});setRespostaForm({valor:"",prazo:""}); }}
                                    style={{background:"#1e3a5f",border:`1px solid #3b82f644`,borderRadius:5,padding:"4px 10px",color:C.accent,fontSize:11,cursor:"pointer",fontFamily:"inherit"}}>+ Registrar</button>
                                  <button onClick={()=>setModalEmail({chamado:ch,fornecedor:f})}
                                    style={{background:"#2a1f0a",border:`1px solid #f59e0b44`,borderRadius:5,padding:"4px 10px",color:C.warn,fontSize:11,cursor:"pointer",fontFamily:"inherit"}}>Ver e-mail</button>
                                </>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              {cotsFiltered.length===0&&<div style={{padding:40,textAlign:"center",color:C.muted,fontSize:13}}>Nenhuma cotação encontrada</div>}
            </div>
            <div style={{marginTop:10,fontSize:11,color:C.muted,textAlign:"right"}}>{cotsFiltered.length} de {cotacoes.length} cotações</div>
          </>
        )}

        {aba==="aguardando"&&(
          <div>
            <div style={{fontSize:13,color:C.muted,marginBottom:16}}>Chamados sem cotação iniciada</div>
            {aguardando.length===0&&<div style={{...s.card,padding:40,textAlign:"center",color:C.muted,fontSize:13}}>✅ Nenhum chamado aguardando cotação</div>}
            {aguardando.map(c=>{
              const eq=equipamentos.find(e=>e.id===c.equipamentoId);
              return(
                <div key={c.id} style={{...s.card,padding:20,marginBottom:12}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                    <div style={{flex:1}}>
                      <div style={{display:"flex",gap:8,alignItems:"center",marginBottom:8}}>
                        <span style={{fontSize:11,color:C.accent,fontFamily:"'IBM Plex Mono',monospace"}}>{c.numero}</span>
                        <span style={s.tag(urgCfg[c.urgencia].c)}>{urgCfg[c.urgencia].l.toUpperCase()}</span>
                        <span style={s.tag(catCfg[c.categoria]?.c)}>{catCfg[c.categoria]?.l}</span>
                      </div>
                      <div style={{fontSize:15,fontWeight:600,color:C.text,marginBottom:4}}>{c.peca} {c.codigo&&<span style={{fontSize:12,color:C.muted}}>({c.codigo})</span>}</div>
                      <div style={{fontSize:13,color:C.textSub,marginBottom:4}}>{eq?.nome} · {eq?.tag}</div>
                      <div style={{fontSize:12,color:C.muted}}>Técnico: {c.tecnico} · {c.descricao}</div>
                    </div>
                    <button onClick={()=>{setFornSel(fornecedores.slice(0,2).map(f=>f.id));setModalIniciar(c);}} style={{...s.btn(true,"#238636"),marginLeft:20,whiteSpace:"nowrap",flexShrink:0}}>Iniciar cotação →</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MODAL INICIAR */}
      {modalIniciar&&(
        <Modal title="Iniciar cotação" onClose={()=>setModalIniciar(null)} width={540}>
          <div style={{fontSize:13,color:C.muted,marginBottom:16}}>{modalIniciar.peca} · {equipamentos.find(e=>e.id===modalIniciar.equipamentoId)?.nome}</div>
          <div style={{fontSize:11,color:C.muted,letterSpacing:"0.08em",marginBottom:10}}>SELECIONAR FORNECEDORES</div>
          <div style={{display:"flex",flexDirection:"column",gap:6,marginBottom:20}}>
            {fornecedores.filter(f=>f.ativo!==false).map(f=>(
              <div key={f.id} onClick={()=>setFornSel(s=>s.includes(f.id)?s.filter(x=>x!==f.id):[...s,f.id])}
                style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",background:fornSel.includes(f.id)?"#1e3a5f":C.bg,border:`1px solid ${fornSel.includes(f.id)?C.accent:C.border}`,borderRadius:6,cursor:"pointer"}}>
                <div style={{width:16,height:16,borderRadius:4,border:`2px solid ${fornSel.includes(f.id)?C.accent:C.border}`,background:fornSel.includes(f.id)?C.accent:"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                  {fornSel.includes(f.id)&&<span style={{fontSize:10,color:"#fff"}}>✓</span>}
                </div>
                <div style={{flex:1}}><div style={{fontSize:13,color:C.text}}>{f.nome}</div><div style={{fontSize:11,color:C.muted}}>{f.email}</div></div>
                {f.whatsapp&&<span style={{fontSize:10,color:"#22c55e"}}>WhatsApp</span>}
              </div>
            ))}
          </div>
          <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
            <button onClick={()=>setModalIniciar(null)} style={{...s.btn(false),padding:"8px 18px"}}>Cancelar</button>
            <button onClick={enviarCotacao} disabled={!fornSel.length} style={{...s.btn(fornSel.length>0),padding:"8px 20px"}}>Enviar para {fornSel.length} fornecedor{fornSel.length!==1?"es":""}</button>
          </div>
        </Modal>
      )}

      {/* MODAL FINALIZAR — com saving B e comprador */}
      {modalFinalizar&&(()=>{
        // Buscar histórico interno desse item
        const ch = chamados.find(c=>c.id===modalFinalizar.cotId||cotacoes.find(x=>x.id===modalFinalizar.cotId)?.chamadoId===c.id);
        const historico = chamados.filter(c=>c.status==="finalizado"&&c.valorAprovado&&c.codigo&&ch?.codigo&&c.codigo===ch.codigo&&c.id!==ch?.id).sort((a,b)=>new Date(b.abertura)-new Date(a.abertura)).slice(0,4);
        const precoAtual = parseFloat(finalizarForm.valorNegociado)||modalFinalizar.melhor?.valor||0;
        const ultimoPago = historico[0]?.custoTotalReal||historico[0]?.valorNegociado||historico[0]?.valorAprovado;
        const varVsUltimo = ultimoPago ? ((precoAtual-ultimoPago)/ultimoPago)*100 : null;
        return(
          <Modal title="Finalizar cotação" onClose={()=>setModalFinalizar(null)} width={480}>
            <div style={{background:"#0f2f1a",border:`1px solid ${C.success}44`,borderRadius:8,padding:"12px 16px",marginBottom:14}}>
              <div style={{fontSize:12,color:C.muted,marginBottom:4}}>MELHOR PROPOSTA RECEBIDA</div>
              <div style={{fontSize:20,fontWeight:700,color:C.success}}>{fmtBRL(modalFinalizar.melhor?.valor)}</div>
              <div style={{fontSize:12,color:C.textSub,marginTop:2}}>{modalFinalizar.melhor?.nome} · {modalFinalizar.melhor?.prazo}d úteis</div>
            </div>

            {/* Histórico inline */}
            {historico.length>0&&(
              <div style={{background:"#0f1e35",border:`1px solid ${C.accent}33`,borderRadius:8,padding:"12px 16px",marginBottom:14}}>
                <div style={{fontSize:11,color:C.accent,letterSpacing:"0.08em",marginBottom:8}}>📋 HISTÓRICO DESTE ITEM</div>
                <div style={{display:"flex",flexDirection:"column",gap:6}}>
                  {historico.map((h,i)=>{
                    const pago=h.custoTotalReal||h.valorNegociado||h.valorAprovado;
                    const diff=((precoAtual-pago)/pago)*100;
                    return(
                      <div key={h.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                        <div style={{fontSize:12,color:C.textSub}}>{fmtD(h.abertura)} · {h.fornecedorAprovado}</div>
                        <div style={{display:"flex",gap:8,alignItems:"center"}}>
                          <span style={{fontSize:13,color:C.text,fontWeight:500}}>{fmtBRL(pago)}</span>
                          <span style={{fontSize:11,color:diff>10?"#ef4444":diff<-5?C.success:C.warn,fontWeight:600}}>
                            {diff>0?"+":""}{diff.toFixed(0)}% vs agora
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {varVsUltimo!==null&&(
                  <div style={{marginTop:10,paddingTop:10,borderTop:`1px solid ${C.border}`,fontSize:12,color:varVsUltimo>15?"#ef4444":varVsUltimo>5?C.warn:C.success,fontWeight:600}}>
                    {varVsUltimo>15 ? `⚠ Preço ${varVsUltimo.toFixed(0)}% acima da última compra — verifique se há alternativas`
                     :varVsUltimo>5 ? `↑ Leve alta de ${varVsUltimo.toFixed(0)}% vs última compra`
                     :varVsUltimo<-5 ? `↓ Preço ${Math.abs(varVsUltimo).toFixed(0)}% abaixo da última compra — boa compra!`
                     : `✓ Preço estável vs histórico (${varVsUltimo>0?"+":""}${varVsUltimo.toFixed(0)}%)`}
                  </div>
                )}
              </div>
            )}

            <div style={{marginBottom:14}}>
              <label style={s.label}>VALOR FINAL NEGOCIADO (R$)</label>
              <input type="number" value={finalizarForm.valorNegociado} onChange={e=>setFinalizarForm(f=>({...f,valorNegociado:e.target.value}))}
                placeholder={`Deixe em branco se igual a ${fmtBRL(modalFinalizar.melhor?.valor)}`} style={{...s.input,fontSize:15}}/>
              {finalizarForm.valorNegociado&&parseFloat(finalizarForm.valorNegociado)<(modalFinalizar.melhor?.valor||0)&&(
                <div style={{fontSize:12,color:C.saving,marginTop:5,background:`${C.saving}11`,borderRadius:5,padding:"5px 10px"}}>
                  💰 Saving de negociação: {fmtBRL((modalFinalizar.melhor?.valor||0)-parseFloat(finalizarForm.valorNegociado))}
                </div>
              )}
            </div>

            <div style={{marginBottom:20}}>
              <label style={s.label}>APROVADO POR (COMPRADOR)</label>
              <input value={finalizarForm.aprovadoPor} onChange={e=>setFinalizarForm(f=>({...f,aprovadoPor:e.target.value}))}
                placeholder="Nome do comprador responsável" style={s.input}/>
            </div>

            <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
              <button onClick={()=>setModalFinalizar(null)} style={{...s.btn(false),padding:"8px 18px"}}>Cancelar</button>
              <button onClick={confirmarFinalizar} style={{...s.btn(true,"#238636"),padding:"8px 20px"}}>Confirmar aprovação</button>
            </div>
          </Modal>
        );
      })()}

      {/* MODAL E-MAIL */}
      {modalEmail&&(
        <Modal title="E-mail de cotação" onClose={()=>setModalEmail(null)} width={560}>
          <div style={{fontSize:12,color:C.muted,marginBottom:10}}>Para: <span style={{color:C.accent}}>{modalEmail.fornecedor.email}</span></div>
          <pre style={{background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,padding:16,fontSize:12,color:C.text,whiteSpace:"pre-wrap",lineHeight:1.8,fontFamily:"'IBM Plex Mono',monospace"}}>
{`Assunto: Solicitação de Cotação - ${modalEmail.chamado.peca} [${modalEmail.chamado.numero}]

Prezado(a) ${modalEmail.fornecedor.nome},

Solicitamos cotação para o item abaixo:

  Peça / Item:  ${modalEmail.chamado.peca}
  Código:       ${modalEmail.chamado.codigo||"—"}
  Equipamento:  ${equipamentos.find(e=>e.id===modalEmail.chamado.equipamentoId)?.nome||"—"}
  Urgência:     ${urgCfg[modalEmail.chamado.urgencia]?.l}

Para enviar sua proposta, acesse:
👉 https://quotaflow.app/r/${modalEmail.fornecedor.token}

Aguardamos retorno em até 24 horas.

Atenciosamente,
Departamento de Compras`}
          </pre>
          <div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:14}}>
            <button onClick={()=>setModalEmail(null)} style={{...s.btn(false),padding:"8px 18px"}}>Fechar</button>
            <button onClick={()=>{avisar("E-mail reenviado!");setModalEmail(null);}} style={{background:"#2a1f0a",border:`1px solid ${C.warn}`,borderRadius:7,padding:"8px 18px",color:C.warn,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>↺ Reenviar</button>
          </div>
        </Modal>
      )}

      {/* MODAL RESPOSTA */}
      {modalResposta&&(
        <Modal title="Registrar resposta manual" onClose={()=>setModalResposta(null)} width={400}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
            <div><label style={s.label}>VALOR UNITÁRIO (R$) *</label><input type="number" value={respostaForm.valor} onChange={e=>setRespostaForm(f=>({...f,valor:e.target.value}))} placeholder="0,00" style={{...s.input,fontSize:16}}/></div>
            <div><label style={s.label}>PRAZO (DIAS ÚTEIS) *</label><input type="number" value={respostaForm.prazo} onChange={e=>setRespostaForm(f=>({...f,prazo:e.target.value}))} placeholder="Ex: 3" style={{...s.input,fontSize:16}}/></div>
          </div>
          {/* CIF / FOB */}
          <div style={{marginBottom:12}}>
            <label style={s.label}>MODALIDADE DE FRETE *</label>
            <div style={{display:"flex",gap:8}}>
              {["CIF","FOB"].map(op=>(
                <div key={op} onClick={()=>setRespostaForm(f=>({...f,frete:op,valorFrete:""}))}
                  style={{flex:1,padding:"10px",borderRadius:7,border:`1px solid ${(respostaForm.frete||"CIF")===op?C.accent:C.border}`,background:(respostaForm.frete||"CIF")===op?"#1e2a3f":C.bg,cursor:"pointer",textAlign:"center"}}>
                  <div style={{fontSize:13,fontWeight:700,color:(respostaForm.frete||"CIF")===op?C.accent:C.muted}}>{op}</div>
                  <div style={{fontSize:10,color:C.muted,marginTop:2}}>{op==="CIF"?"Frete incluso no preço":"Frete cobrado à parte"}</div>
                </div>
              ))}
            </div>
          </div>
          {(respostaForm.frete||"CIF")==="FOB"&&(
            <div style={{marginBottom:12}}>
              <label style={s.label}>VALOR DO FRETE (R$)</label>
              <input type="number" value={respostaForm.valorFrete} onChange={e=>setRespostaForm(f=>({...f,valorFrete:e.target.value}))} placeholder="0,00" style={{...s.input,fontSize:15}}/>
            </div>
          )}
          {/* Preview custo total */}
          {respostaForm.valor&&(
            <div style={{background:"#0f1e35",border:`1px solid ${C.accent}33`,borderRadius:7,padding:"10px 14px",marginBottom:14}}>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:12}}>
                <span style={{color:C.muted}}>Valor da peça</span>
                <span style={{color:C.text}}>{fmtBRL(parseFloat(respostaForm.valor))}</span>
              </div>
              {(respostaForm.frete||"CIF")==="FOB"&&respostaForm.valorFrete&&(
                <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginTop:4}}>
                  <span style={{color:C.muted}}>Frete FOB</span>
                  <span style={{color:C.warn}}>{fmtBRL(parseFloat(respostaForm.valorFrete||0))}</span>
                </div>
              )}
              <div style={{display:"flex",justifyContent:"space-between",fontSize:13,fontWeight:700,marginTop:6,paddingTop:6,borderTop:`1px solid ${C.border}`}}>
                <span style={{color:C.text}}>Custo total</span>
                <span style={{color:C.success}}>{fmtBRL(parseFloat(respostaForm.valor||0)+parseFloat((respostaForm.frete||"CIF")==="FOB"?respostaForm.valorFrete||0:0))}</span>
              </div>
            </div>
          )}
          <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
            <button onClick={()=>setModalResposta(null)} style={{...s.btn(false),padding:"8px 18px"}}>Cancelar</button>
            <button onClick={registrarResposta} disabled={!respostaForm.valor||!respostaForm.prazo} style={{...s.btn(respostaForm.valor&&respostaForm.prazo,"#238636"),padding:"8px 18px"}}>Confirmar</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// TELA: BENCHMARK DE MERCADO
// ─────────────────────────────────────────────

// Dados simulados de rede (o que viria do backend quando tiver N clientes)
// Representa preços de outras empresas anonimizados — mínimo 5 por item
const BENCHMARK_REDE = [
  { codigo:"SKF-6205",     peca:"Rolamento SKF 6205",         amostras:47, mediana:71.0,  minimo:52.0,  maximo:98.0,  regiao:"SP", categoriaItem:"rolamentos",    tipoDisponib:"prateleira" },
  { codigo:"FH-10-G1",     peca:"Filtro Hidráulico 10µ",      amostras:31, mediana:89.5,  minimo:74.0,  maximo:128.0, regiao:"SP", categoriaItem:"filtros",        tipoDisponib:"prateleira" },
  { codigo:"OIL-80W90-20", peca:"Óleo Câmbio 80W90 (20L)",    amostras:62, mediana:162.0, minimo:138.0, maximo:198.0, regiao:"SP", categoriaItem:"lubrificantes",  tipoDisponib:"prateleira" },
  { codigo:"T5-600-10",    peca:"Correia Dentada T5-600",      amostras:18, mediana:36.0,  minimo:28.0,  maximo:49.0,  regiao:"SP", categoriaItem:"transmissão",   tipoDisponib:"prateleira" },
  { codigo:"UCF205",       peca:"Mancal de Rolamento UCF205",  amostras:23, mediana:118.0, minimo:95.0,  maximo:155.0, regiao:"SP", categoriaItem:"rolamentos",    tipoDisponib:"prateleira" },
  { codigo:"WL-CFC-01",    peca:"Chave Fim de Curso WL",       amostras:12, mediana:58.5,  minimo:44.0,  maximo:79.0,  regiao:"SP", categoriaItem:"elétrica",      tipoDisponib:"prateleira" },
];

const catItemCfg = {
  rolamentos:    { c:"#60a5fa", icon:"⚙" },
  filtros:       { c:"#34d399", icon:"🔵" },
  lubrificantes: { c:"#fbbf24", icon:"🟡" },
  transmissão:   { c:"#a78bfa", icon:"🔗" },
  elétrica:      { c:"#f87171", icon:"⚡" },
  pneumático:    { c:"#38bdf8", icon:"💨" },
  instrumentação:{ c:"#fb923c", icon:"📡" },
  automação:     { c:"#c084fc", icon:"🤖" },
};

function TelaBenchmark({ chamados, participaBench, setParticipaBench }) {
  const [filtroTipo, setFiltroTipo] = useState("todos");
  const [filtroCategoria, setFiltroCategoria] = useState("todas");

  const finalizados = chamados.filter(c => c.status === "finalizado" && c.valorAprovado && c.participaBench !== false);

  // Cruzar dados internos com benchmark de rede
  const itensCruzados = finalizados.map(ch => {
    const bench = BENCHMARK_REDE.find(b => b.codigo === ch.codigo);
    const pago = ch.custoTotalReal ?? ch.valorNegociado ?? ch.valorAprovado;
    const diffPct = bench ? ((pago - bench.mediana) / bench.mediana) * 100 : null;
    return { ...ch, pago, bench, diffPct };
  }).filter(c => c.bench); // só os que têm referência de mercado

  const acimaMercado = itensCruzados.filter(c => c.diffPct > 10);
  const abaixoMercado = itensCruzados.filter(c => c.diffPct < -5);
  const naMedia = itensCruzados.filter(c => c.diffPct >= -5 && c.diffPct <= 10);

  const potencialEconomia = acimaMercado.reduce((s, c) => s + (c.pago - c.bench.mediana), 0);

  const filtrados = BENCHMARK_REDE.filter(b => {
    const matchTipo = filtroTipo === "todos" || b.tipoDisponib === filtroTipo;
    const matchCat = filtroCategoria === "todas" || b.categoriaItem === filtroCategoria;
    return matchTipo && matchCat;
  });

  const categorias = [...new Set(BENCHMARK_REDE.map(b => b.categoriaItem))];

  return (
    <div style={{ padding:"22px 24px", overflowY:"auto", height:"100%" }}>

      {/* Header */}
      <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", marginBottom:22, flexWrap:"wrap", gap:12 }}>
        <div>
          <div style={{ fontSize:11, color:C.muted, letterSpacing:"0.1em", marginBottom:4 }}>BENCHMARK COLABORATIVO</div>
          <div style={{ fontSize:22, fontWeight:700, color:C.text }}>Índice de Preços de Mercado</div>
          <div style={{ fontSize:13, color:C.muted, marginTop:4 }}>Preços medianos anonimizados da rede QuotaFlow · Mínimo 5 empresas por item</div>
        </div>
        {/* Opt-in toggle */}
        <div style={{ ...s.card, padding:"14px 18px", display:"flex", alignItems:"center", gap:14, flexShrink:0 }}>
          <div>
            <div style={{ fontSize:12, fontWeight:600, color:C.text }}>Participar do benchmark</div>
            <div style={{ fontSize:11, color:C.muted }}>Seus dados contribuem anonimamente</div>
          </div>
          <div onClick={() => setParticipaBench(!participaBench)}
            style={{ width:44, height:24, borderRadius:12, background: participaBench ? C.success : C.border, cursor:"pointer", position:"relative", transition:"background .2s", flexShrink:0 }}>
            <div style={{ width:18, height:18, borderRadius:"50%", background:"#fff", position:"absolute", top:3, left: participaBench ? 23 : 3, transition:"left .2s" }}/>
          </div>
        </div>
      </div>

      {/* Como funciona */}
      <div style={{ ...s.card, padding:"16px 20px", marginBottom:20, background:"linear-gradient(135deg,#0f1e35,#111722)", border:`1px solid ${C.accent}33` }}>
        <div style={{ fontSize:11, color:C.accent, letterSpacing:"0.1em", marginBottom:10 }}>ℹ COMO FUNCIONA O BENCHMARK COLABORATIVO</div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16 }}>
          {[
            { icon:"🔒", title:"100% anônimo", desc:"Nenhuma empresa é identificada. O sistema exibe apenas mediana, mínimo e máximo da rede — sem revelar quem comprou o quê." },
            { icon:"📊", title:"Mínimo 5 empresas", desc:"Um item só aparece no benchmark quando ao menos 5 empresas diferentes registraram compras dele. Sem isso, não há dado suficiente para anonimato." },
            { icon:"🤝", title:"Quanto mais, melhor", desc:"Cada empresa que participa torna o índice mais preciso. Quem contribui recebe o benchmark gratuitamente. É um modelo de valor compartilhado." },
          ].map(c => (
            <div key={c.title} style={{ display:"flex", gap:10 }}>
              <span style={{ fontSize:20, flexShrink:0 }}>{c.icon}</span>
              <div>
                <div style={{ fontSize:12, fontWeight:600, color:C.text, marginBottom:3 }}>{c.title}</div>
                <div style={{ fontSize:11, color:C.muted, lineHeight:1.6 }}>{c.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* KPIs de posicionamento */}
      {itensCruzados.length > 0 && (
        <>
          <div style={{ fontSize:11, color:C.muted, letterSpacing:"0.1em", marginBottom:10 }}>SUA POSIÇÃO VS MERCADO</div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10, marginBottom:20 }}>
            {[
              { l:"Itens com referência de mercado", v:itensCruzados.length, c:C.accent },
              { l:"Acima da mediana de mercado", v:acimaMercado.length, c:"#ef4444" },
              { l:"Dentro da faixa normal", v:naMedia.length, c:C.success },
              { l:"Potencial de economia", v:fmtBRL(potencialEconomia), c:"#a78bfa" },
            ].map(k => (
              <div key={k.l} style={{ ...s.card, padding:"14px 18px", borderLeft:`3px solid ${k.c}` }}>
                <div style={{ fontSize:10, color:C.muted, letterSpacing:"0.07em", marginBottom:6 }}>{k.l.toUpperCase()}</div>
                <div style={{ fontSize:22, fontWeight:700, color:k.c }}>{k.v}</div>
              </div>
            ))}
          </div>

          {/* Comparativo seus preços vs mercado */}
          <div style={{ ...s.card, overflow:"hidden", marginBottom:20 }}>
            <div style={{ padding:"14px 20px", borderBottom:`1px solid ${C.border}`, fontSize:11, color:C.muted, letterSpacing:"0.08em" }}>
              SUAS ÚLTIMAS COMPRAS × MEDIANA DE MERCADO
            </div>
            <div className="qf-cab" style={{ display:"grid", gridTemplateColumns:"120px 2fr 90px 100px 100px 110px 100px", padding:"10px 20px", background:C.bg, borderBottom:`1px solid ${C.border}`, fontSize:10, color:C.muted, letterSpacing:"0.08em" }}>
              <span>CÓDIGO</span><span>ITEM</span><span>CATEGORIA</span><span>VOCÊ PAGOU</span><span>MEDIANA REDE</span><span>AMOSTRAS REDE</span><span>POSIÇÃO</span>
            </div>
            {itensCruzados.map((c, i) => {
              const catCfgItem = catItemCfg[c.categoriaItem] || { c: C.muted, icon: "•" };
              const pos = c.diffPct > 10 ? { l:"Acima", c:"#ef4444", bg:"#3f0f0f" }
                : c.diffPct < -5 ? { l:"Abaixo", c:C.success, bg:"#0f2f1a" }
                : { l:"Na média", c:C.warn, bg:"#3f2a0a" };
              return (
                <div className="qf-linha" key={c.id} style={{ display:"grid", gridTemplateColumns:"120px 2fr 90px 100px 100px 110px 100px", padding:"12px 20px", borderBottom: i < itensCruzados.length-1 ? `1px solid ${C.border}22` : "none", alignItems:"center" }}>
                  <span style={{ fontSize:11, color:C.accent, fontFamily:"'IBM Plex Mono',monospace" }}>{c.codigo}</span>
                  <div>
                    <div style={{ fontSize:13, color:C.text, fontWeight:500 }}>{c.peca}</div>
                    <div style={{ fontSize:10, color:C.muted }}>{c.numero}</div>
                  </div>
                  <span style={{ ...s.tag(catCfgItem.c) }}>{catCfgItem.icon} {c.categoriaItem}</span>
                  <span style={{ fontSize:13, fontWeight:700, color:C.text }}>{fmtBRL(c.pago)}</span>
                  <span style={{ fontSize:13, fontWeight:700, color:C.accent }}>{fmtBRL(c.bench.mediana)}</span>
                  <div>
                    <div style={{ fontSize:11, color:C.muted }}>{c.bench.amostras} empresas</div>
                    <div style={{ fontSize:10, color:C.muted }}>{fmtBRL(c.bench.minimo)} – {fmtBRL(c.bench.maximo)}</div>
                  </div>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <span style={{ fontSize:11, background:pos.bg, color:pos.c, border:`1px solid ${pos.c}44`, borderRadius:4, padding:"2px 8px", fontWeight:600 }}>{pos.l}</span>
                    {c.diffPct !== null && (
                      <span style={{ fontSize:11, color: c.diffPct > 0 ? "#ef4444" : C.success, fontWeight:600 }}>
                        {c.diffPct > 0 ? "+" : ""}{c.diffPct.toFixed(0)}%
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Alerta de oportunidade */}
          {acimaMercado.length > 0 && (
            <div style={{ ...s.card, padding:"16px 20px", marginBottom:20, border:`1px solid #ef444444`, background:"#1a0808" }}>
              <div style={{ fontSize:11, color:"#ef4444", letterSpacing:"0.1em", marginBottom:10 }}>⚠ OPORTUNIDADES DE REDUÇÃO DE CUSTO</div>
              {acimaMercado.map(c => (
                <div key={c.id} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"10px 0", borderBottom:`1px solid #ef444422` }}>
                  <div>
                    <span style={{ fontSize:13, color:C.text, fontWeight:500 }}>{c.peca}</span>
                    <span style={{ fontSize:11, color:C.muted, marginLeft:10 }}>Você pagou {fmtBRL(c.pago)} · Mediana {fmtBRL(c.bench.mediana)}</span>
                  </div>
                  <div style={{ textAlign:"right" }}>
                    <div style={{ fontSize:14, fontWeight:700, color:"#ef4444" }}>+{c.diffPct?.toFixed(0)}% acima</div>
                    <div style={{ fontSize:11, color:C.muted }}>Potencial: economizar {fmtBRL(c.pago - c.bench.mediana)}</div>
                  </div>
                </div>
              ))}
              <div style={{ marginTop:12, fontSize:12, color:C.muted }}>
                💡 Dica: inclua mais fornecedores nas próximas cotações desses itens para pressionar o preço.
              </div>
            </div>
          )}
        </>
      )}

      {/* Índice completo da rede */}
      <div style={{ fontSize:11, color:C.muted, letterSpacing:"0.1em", marginBottom:12 }}>ÍNDICE DE PREÇOS DA REDE QUOTAFLOW</div>

      {/* Filtros */}
      <div style={{ display:"flex", gap:10, marginBottom:14, flexWrap:"wrap" }}>
        {["todos","prateleira","encomenda","importado"].map(t => (
          <button key={t} onClick={() => setFiltroTipo(t)}
            style={{ background: filtroTipo===t?"#1e2a3f":"transparent", border:`1px solid ${filtroTipo===t?C.accent:C.border}`, borderRadius:6, padding:"6px 14px", color: filtroTipo===t?C.accent:C.muted, fontSize:12, cursor:"pointer", fontFamily:"inherit" }}>
            {{ todos:"Todos", prateleira:"🛒 Prateleira", encomenda:"📦 Encomenda", importado:"✈ Importado" }[t]}
          </button>
        ))}
        <select value={filtroCategoria} onChange={e => setFiltroCategoria(e.target.value)}
          style={{ ...s.input, width:"auto", padding:"6px 12px", fontSize:12, marginBottom:0 }}>
          <option value="todas">Todas as categorias</option>
          {categorias.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div style={{ ...s.card, overflow:"hidden" }}>
        <div className="qf-cab" style={{ display:"grid", gridTemplateColumns:"130px 2fr 100px 60px 110px 110px 110px 80px", padding:"10px 20px", background:C.bg, borderBottom:`1px solid ${C.border}`, fontSize:10, color:C.muted, letterSpacing:"0.08em" }}>
          <span>CÓDIGO</span><span>ITEM</span><span>CATEGORIA</span><span>TIPO</span><span>MÍNIMO</span><span>MEDIANA</span><span>MÁXIMO</span><span>AMOSTRAS</span>
        </div>
        {filtrados.map((b, i) => {
          const catCfgItem = catItemCfg[b.categoriaItem] || { c:C.muted, icon:"•" };
          const amplitude = b.maximo - b.minimo;
          const meuItem = itensCruzados.find(c => c.codigo === b.codigo);
          return (
            <div key={b.codigo} style={{ borderBottom: i < filtrados.length-1 ? `1px solid ${C.border}22` : "none" }}>
              <div className="qf-linha" style={{ display:"grid", gridTemplateColumns:"130px 2fr 100px 60px 110px 110px 110px 80px", padding:"13px 20px", alignItems:"center" }}>
                <span style={{ fontSize:11, color:C.accent, fontFamily:"'IBM Plex Mono',monospace" }}>{b.codigo}</span>
                <div>
                  <div style={{ fontSize:13, color:C.text, fontWeight:500 }}>{b.peca}</div>
                  {meuItem && (
                    <div style={{ fontSize:10, marginTop:2 }}>
                      <span style={{ color:C.muted }}>Você: </span>
                      <span style={{ color: meuItem.diffPct > 10 ? "#ef4444" : meuItem.diffPct < -5 ? C.success : C.warn, fontWeight:600 }}>
                        {fmtBRL(meuItem.pago)} ({meuItem.diffPct > 0 ? "+" : ""}{meuItem.diffPct?.toFixed(0)}%)
                      </span>
                    </div>
                  )}
                </div>
                <span style={{ ...s.tag(catCfgItem.c) }}>{catCfgItem.icon} {b.categoriaItem}</span>
                <span style={{ ...s.tag(b.tipoDisponib==="prateleira"?C.success:b.tipoDisponib==="importado"?"#f87171":C.warn), fontSize:9 }}>
                  {b.tipoDisponib}
                </span>
                <span style={{ fontSize:12, color:C.success }}>{fmtBRL(b.minimo)}</span>
                <div>
                  <span style={{ fontSize:14, fontWeight:700, color:C.accent }}>{fmtBRL(b.mediana)}</span>
                  {/* Barra de amplitude */}
                  <div style={{ marginTop:4, height:3, background:C.border, borderRadius:2, position:"relative", width:80 }}>
                    <div style={{ position:"absolute", left:`${((b.mediana-b.minimo)/amplitude)*100}%`, width:6, height:6, borderRadius:"50%", background:C.accent, top:-1.5 }}/>
                  </div>
                </div>
                <span style={{ fontSize:12, color:"#ef4444" }}>{fmtBRL(b.maximo)}</span>
                <div style={{ fontSize:11, color:C.muted }}>
                  <div>{b.amostras} empresas</div>
                  <div style={{ fontSize:9, marginTop:1 }}>anônimas</div>
                </div>
              </div>
            </div>
          );
        })}
        {filtrados.length === 0 && (
          <div style={{ padding:32, textAlign:"center", color:C.muted, fontSize:13 }}>Nenhum item encontrado com esses filtros</div>
        )}
      </div>

      {/* Itens sem benchmark ainda */}
      {(() => {
        const semBench = finalizados.filter(c => !BENCHMARK_REDE.find(b => b.codigo === c.codigo));
        if (!semBench.length) return null;
        return (
          <div style={{ ...s.card, padding:"16px 20px", marginTop:16, border:`1px solid ${C.border}` }}>
            <div style={{ fontSize:11, color:C.muted, letterSpacing:"0.1em", marginBottom:10 }}>⏳ AGUARDANDO DADOS DA REDE</div>
            <div style={{ fontSize:12, color:C.muted, marginBottom:12 }}>Estes itens ainda não têm amostras suficientes de outras empresas (mínimo 5). Quanto mais clientes usarem o QuotaFlow, mais itens terão referência de mercado.</div>
            <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
              {semBench.map(c => (
                <span key={c.id} style={{ ...s.tag(C.muted) }}>{c.codigo} · {c.peca}</span>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Estrutura de dados — transparência para o desenvolvedor */}
      <div style={{ ...s.card, padding:"16px 20px", marginTop:16, border:`1px solid #7c3aed33`, background:"#0f0d1a" }}>
        <div style={{ fontSize:11, color:"#a78bfa", letterSpacing:"0.1em", marginBottom:10 }}>🏗 ESTRUTURA DE DADOS PARA BENCHMARK (REFERÊNCIA TÉCNICA)</div>
        <div style={{ fontSize:11, color:C.muted, lineHeight:1.8, fontFamily:"'IBM Plex Mono',monospace" }}>
          <div>Campos gravados em cada transação finalizada:</div>
          <div style={{ marginTop:8, paddingLeft:16, color:C.textSub }}>
            <div><span style={{ color:"#60a5fa" }}>codigo</span>          → chave de deduplicação entre empresas</div>
            <div><span style={{ color:"#60a5fa" }}>categoriaItem</span>   → agrupamento por família de produto</div>
            <div><span style={{ color:"#60a5fa" }}>tipoDisponib</span>    → prateleira | encomenda | importado</div>
            <div><span style={{ color:"#60a5fa" }}>custoTotalReal</span>  → valor pago + frete (custo verdadeiro)</div>
            <div><span style={{ color:"#60a5fa" }}>regiao</span>          → estado para benchmark geográfico</div>
            <div><span style={{ color:"#60a5fa" }}>participaBench</span>  → opt-in explícito do cliente</div>
          </div>
          <div style={{ marginTop:10, color:C.muted }}>Regras de privacidade: mínimo 5 empresas · sem identificação · apenas mediana/min/max expostos</div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// TELA: PLANO DE AÇÃO
// ─────────────────────────────────────────────
const statusTarefaCfg = {
  pendente:    { l:"Pendente",     c:"#64748b", bg:"#1e2535", icon:"○" },
  em_andamento:{ l:"Em andamento", c:"#3b82f6", bg:"#0f1e35", icon:"◑" },
  concluida:   { l:"Concluída",    c:"#22c55e", bg:"#0f2f1a", icon:"●" },
  cancelada:   { l:"Cancelada",    c:"#ef4444", bg:"#2d1515", icon:"✕" },
};
const prioridadeTarefaCfg = {
  alta:  { l:"Alta",  c:"#ef4444" },
  media: { l:"Média", c:"#f59e0b" },
  baixa: { l:"Baixa", c:"#22c55e" },
};

let tarefaIdCounter = 100;

function TelaPlanoAcao({ tarefas, setTarefas, onVoltar }) {
  const [modalTarefa, setModalTarefa] = useState(null); // null | "nova" | tarefa
  const [modalComent, setModalComent] = useState(null); // tarefaId | null
  const [novoComent, setNovoComent] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const [search, setSearch] = useState("");
  const [formTarefa, setFormTarefa] = useState({ titulo:"", detalhe:"", responsavel:"", prazo:"", prioridade:"media", status:"pendente" });

  const abrirNova = (base=null) => {
    setFormTarefa(base || { titulo:"", detalhe:"", responsavel:"", prazo:"", prioridade:"media", status:"pendente" });
    setModalTarefa("nova");
  };

  const salvarTarefa = () => {
    if (!formTarefa.titulo) return;
    if (modalTarefa === "nova") {
      tarefaIdCounter++;
      setTarefas(prev => [...prev, { id: tarefaIdCounter, ...formTarefa, criacao: new Date().toISOString(), comentarios:[] }]);
    } else {
      setTarefas(prev => prev.map(t => t.id===modalTarefa.id ? { ...t, ...formTarefa } : t));
    }
    setModalTarefa(null);
  };

  const excluirTarefa = async (id) => {
    if ((await confirmar("Excluir esta tarefa?"))) setTarefas(prev => prev.filter(t => t.id !== id));
  };

  const adicionarComentario = (tarefaId) => {
    if (!novoComent.trim()) return;
    setTarefas(prev => prev.map(t => t.id !== tarefaId ? t : {
      ...t,
      comentarios: [...(t.comentarios||[]), {
        id: Date.now(), texto: novoComent.trim(),
        autor: "Usuário", data: new Date().toISOString()
      }]
    }));
    setNovoComent("");
  };

  const setStatus = (id, status) => setTarefas(prev => prev.map(t => t.id===id ? {...t, status} : t));

  const filtradas = tarefas.dados.filter(t => {
    const matchF = filtro==="todos" || t.status===filtro || t.prioridade===filtro;
    const matchS = !search || t.titulo.toLowerCase().includes(search.toLowerCase()) || t.responsavel?.toLowerCase().includes(search.toLowerCase());
    return matchF && matchS;
  });

  // KPIs
  const total = tarefas.dados.length;
  const concluidas = tarefas.dados.filter(t=>t.status==="concluida").length;
  const emAndamento = tarefas.dados.filter(t=>t.status==="em_andamento").length;
  const atrasadas = tarefas.dados.filter(t=>t.status!=="concluida"&&t.status!=="cancelada"&&t.prazo&&String(t.prazo).slice(0,10)<new Date(Date.now()-3*3600000).toISOString().slice(0,10)).length; // 12h: compara só a data
  const pctConclusao = total ? Math.round(concluidas/total*100) : 0;

  const fmtDataPrazo = (d) => {
    if (!d) return "—";
    // 12h: "2026-11-05" (só data) virava 04/11 no fuso de Brasília (lido como UTC) — monta a data no horário local
    const dt = /^\d{4}-\d{2}-\d{2}$/.test(String(d)) ? new Date(Number(String(d).slice(0, 4)), Number(String(d).slice(5, 7)) - 1, Number(String(d).slice(8, 10))) : new Date(d);
    const hoje = new Date();
    hoje.setHours(0,0,0,0);
    const diff = Math.ceil((dt-hoje)/86400000);
    const str = dt.toLocaleDateString("pt-BR");
    if (diff < 0) return { str, cor:"#ef4444", label:`${Math.abs(diff)}d atrasado` };
    if (diff === 0) return { str, cor:"#f59e0b", label:"Hoje" };
    if (diff <= 3) return { str, cor:"#f59e0b", label:`${diff}d restantes` };
    return { str, cor:C.success, label:`${diff}d restantes` };
  };

  return (
    <div style={{padding:"22px 24px", overflowY:"auto", height:"100%"}}>
      {/* Header */}
      <div style={{display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:22, flexWrap:"wrap", gap:12}}>
        <div style={{display:"flex", alignItems:"center", gap:12}}>
          <button onClick={onVoltar} style={{background:"transparent", border:`1px solid ${C.border}`, borderRadius:7, padding:"7px 14px", color:C.muted, fontSize:12, cursor:"pointer", fontFamily:"inherit"}}>← Relatório</button>
          <div>
            <div style={{fontSize:11, color:C.muted, letterSpacing:"0.1em", marginBottom:4}}>GESTÃO DE AÇÕES</div>
            <div style={{fontSize:22, fontWeight:700, color:C.text}}>Plano de Ação</div>
          </div>
        </div>
        <button onClick={()=>abrirNova()} style={{...s.btn(true), padding:"9px 18px"}}>+ Nova tarefa</button>
      </div>

      {/* KPIs */}
      <div style={{display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10, marginBottom:20}}>
        {[
          {l:"Total de tarefas", v:total, c:C.accent},
          {l:"Em andamento", v:emAndamento, c:"#38bdf8"},
          {l:"Concluídas", v:`${concluidas} (${pctConclusao}%)`, c:C.success},
          {l:"Atrasadas", v:atrasadas, c:atrasadas>0?"#ef4444":C.muted},
        ].map(k=>(
          <div key={k.l} style={{...s.card, padding:"14px 18px", borderLeft:`3px solid ${k.c}`}}>
            <div style={{fontSize:10, color:C.muted, letterSpacing:"0.07em", marginBottom:6}}>{k.l.toUpperCase()}</div>
            <div style={{fontSize:24, fontWeight:700, color:k.c}}>{k.v}</div>
          </div>
        ))}
      </div>

      {/* Barra de progresso geral */}
      {total > 0 && (
        <div style={{...s.card, padding:"14px 18px", marginBottom:16, display:"flex", alignItems:"center", gap:16}}>
          <div style={{fontSize:12, color:C.muted, flexShrink:0}}>Progresso geral</div>
          <div style={{flex:1, height:8, background:C.border, borderRadius:4, overflow:"hidden"}}>
            <div style={{height:"100%", background:C.success, width:`${pctConclusao}%`, borderRadius:4, transition:"width .3s"}}/>
          </div>
          <div style={{fontSize:13, fontWeight:700, color:C.success, flexShrink:0}}>{pctConclusao}%</div>
        </div>
      )}

      {/* Filtros */}
      <div style={{display:"flex", gap:8, marginBottom:14, flexWrap:"wrap"}}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar tarefa ou responsável..."
          style={{...s.input, width:260, marginBottom:0}}/>
        {["todos","pendente","em_andamento","concluida","alta","media"].map(f=>(
          <button key={f} onClick={()=>setFiltro(f)}
            style={{background:filtro===f?"#1e2a3f":"transparent", border:`1px solid ${filtro===f?C.accent:C.border}`, borderRadius:6, padding:"6px 12px", color:filtro===f?C.accent:C.muted, fontSize:12, cursor:"pointer", fontFamily:"inherit"}}>
            {{todos:"Todos",pendente:"Pendente",em_andamento:"Em andamento",concluida:"Concluída",alta:"🔴 Alta",media:"🟡 Média"}[f]}
          </button>
        ))}
      </div>

      {/* Lista de tarefas */}
      {filtradas.length === 0 && (
        <div style={{...s.card, padding:40, textAlign:"center", color:C.muted, fontSize:13}}>
          {total === 0 ? "Nenhuma tarefa ainda — clique em \"+ Nova tarefa\" ou gere um plano pelo Relatório." : "Nenhuma tarefa encontrada com esse filtro."}
        </div>
      )}

      <div style={{display:"flex", flexDirection:"column", gap:10}}>
        {filtradas.map(t => {
          const stCfg = statusTarefaCfg[t.status];
          const prCfg = prioridadeTarefaCfg[t.prioridade];
          const prazoInfo = fmtDataPrazo(t.prazo);
          const coments = t.comentarios||[];
          const showComent = modalComent === t.id;

          return (
            <div key={t.id} style={{...s.card, overflow:"hidden", borderLeft:`3px solid ${prCfg.c}`}}>
              {/* Linha principal */}
              <div style={{padding:"14px 18px", display:"flex", gap:14, alignItems:"flex-start"}}>
                {/* Status toggle */}
                <div style={{flexShrink:0, marginTop:2}}>
                  <select value={t.status} onChange={e=>setStatus(t.id, e.target.value)}
                    style={{background:stCfg.bg, border:`1px solid ${stCfg.c}44`, borderRadius:6, padding:"4px 8px", color:stCfg.c, fontSize:11, cursor:"pointer", fontFamily:"inherit", fontWeight:600}}>
                    {Object.entries(statusTarefaCfg).map(([k,v])=><option key={k} value={k}>{v.icon} {v.l}</option>)}
                  </select>
                </div>

                {/* Conteúdo */}
                <div style={{flex:1, minWidth:0}}>
                  <div style={{display:"flex", gap:8, alignItems:"center", flexWrap:"wrap", marginBottom:4}}>
                    <span style={{fontSize:14, fontWeight:600, color: t.status==="concluida"?C.muted:C.text, textDecoration:t.status==="concluida"?"line-through":"none"}}>
                      {t.titulo}
                    </span>
                    <span style={s.tag(prCfg.c)}>{prCfg.l}</span>
                    {coments.length>0&&<span style={{...s.tag(C.muted), fontSize:9}}>💬 {coments.length}</span>}
                  </div>
                  {t.detalhe && <div style={{fontSize:12, color:C.muted, marginBottom:6, lineHeight:1.5}}>{t.detalhe}</div>}
                  <div style={{display:"flex", gap:16, flexWrap:"wrap", fontSize:11}}>
                    {t.responsavel&&<span style={{color:C.textSub}}>👤 {t.responsavel}</span>}
                    {prazoInfo&&typeof prazoInfo==="object"&&(
                      <span style={{color:prazoInfo.cor}}>📅 {prazoInfo.str} · {prazoInfo.label}</span>
                    )}
                    {t.criacao&&<span style={{color:C.muted}}>Criada {fmtD(t.criacao)}</span>}
                  </div>
                </div>

                {/* Ações */}
                <div style={{display:"flex", gap:6, flexShrink:0}}>
                  <button onClick={()=>setModalComent(showComent?null:t.id)}
                    style={{background:showComent?"#1e2a3f":"transparent", border:`1px solid ${C.border}`, borderRadius:5, padding:"5px 10px", color:showComent?C.accent:C.muted, fontSize:11, cursor:"pointer", fontFamily:"inherit"}}>
                    💬 {coments.length>0?coments.length:"Log"}
                  </button>
                  <button onClick={()=>{ setFormTarefa({titulo:t.titulo,detalhe:t.detalhe,responsavel:t.responsavel||"",prazo:t.prazo||"",prioridade:t.prioridade,status:t.status}); setModalTarefa(t); }}
                    style={{background:"transparent", border:`1px solid ${C.border}`, borderRadius:5, padding:"5px 9px", color:C.muted, fontSize:11, cursor:"pointer", fontFamily:"inherit"}}>✏</button>
                  <button onClick={()=>excluirTarefa(t.id)}
                    style={{background:"transparent", border:`1px solid #ef444433`, borderRadius:5, padding:"5px 9px", color:"#ef4444", fontSize:11, cursor:"pointer", fontFamily:"inherit"}}>✕</button>
                </div>
              </div>

              {/* Painel de comentários */}
              {showComent && (
                <div style={{borderTop:`1px solid ${C.border}`, background:C.bg, padding:"14px 18px"}}>
                  <div style={{fontSize:10, color:C.muted, letterSpacing:"0.08em", marginBottom:10}}>LOG DE ACOMPANHAMENTO</div>

                  {/* Histórico */}
                  {coments.length === 0 && <div style={{fontSize:12, color:C.muted, marginBottom:10}}>Nenhum comentário ainda.</div>}
                  <div style={{display:"flex", flexDirection:"column", gap:8, marginBottom:12}}>
                    {coments.map(c=>(
                      <div key={c.id} style={{background:C.surface, border:`1px solid ${C.border}`, borderRadius:7, padding:"10px 14px"}}>
                        <div style={{display:"flex", justifyContent:"space-between", marginBottom:5}}>
                          <span style={{fontSize:11, fontWeight:600, color:C.accent}}>👤 {c.autor}</span>
                          <span style={{fontSize:10, color:C.muted}}>{new Date(c.data).toLocaleDateString("pt-BR")} {new Date(c.data).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}</span>
                        </div>
                        <div style={{fontSize:13, color:C.text, lineHeight:1.6}}>{c.texto}</div>
                      </div>
                    ))}
                  </div>

                  {/* Novo comentário */}
                  <div style={{display:"flex", gap:8}}>
                    <textarea value={novoComent} onChange={e=>setNovoComent(e.target.value)}
                      placeholder="Registrar atualização, progresso ou observação..."
                      rows={2} style={{...s.input, flex:1, resize:"none", fontSize:13}}
                      onKeyDown={e=>e.ctrlKey&&e.key==="Enter"&&adicionarComentario(t.id)}/>
                    <button onClick={()=>adicionarComentario(t.id)} disabled={!novoComent.trim()}
                      style={{...s.btn(novoComent.trim(),"#238636"), padding:"0 16px", alignSelf:"stretch", fontSize:12}}>
                      Registrar
                    </button>
                  </div>
                  <div style={{fontSize:10, color:C.muted, marginTop:4}}>Ctrl+Enter para enviar</div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* MODAL: Nova / Editar tarefa */}
      {modalTarefa && (
        <Modal title={modalTarefa==="nova"?"Nova tarefa":"Editar tarefa"} onClose={()=>setModalTarefa(null)} width={500}>
          <Input label="Título *" value={formTarefa.titulo} onChange={e=>setFormTarefa(f=>({...f,titulo:e.target.value}))} placeholder="Ex: Prospectar fornecedores alternativos"/>
          <div style={{marginBottom:14}}>
            <label style={s.label}>DESCRIÇÃO / DETALHAMENTO</label>
            <textarea value={formTarefa.detalhe} onChange={e=>setFormTarefa(f=>({...f,detalhe:e.target.value}))} rows={3}
              placeholder="Descreva o que precisa ser feito e como medir conclusão..." style={{...s.input, resize:"none"}}/>
          </div>
          <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:12}}>
            <Input label="Responsável" value={formTarefa.responsavel} onChange={e=>setFormTarefa(f=>({...f,responsavel:e.target.value}))} placeholder="Nome do responsável"/>
            <div style={{marginBottom:14}}>
              <label style={s.label}>PRAZO</label>
              <input type="date" value={formTarefa.prazo} onChange={e=>setFormTarefa(f=>({...f,prazo:e.target.value}))} style={s.input}/>
            </div>
          </div>
          <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:12}}>
            <Select label="Prioridade" value={formTarefa.prioridade} onChange={e=>setFormTarefa(f=>({...f,prioridade:e.target.value}))}>
              <option value="alta">🔴 Alta</option>
              <option value="media">🟡 Média</option>
              <option value="baixa">🟢 Baixa</option>
            </Select>
            <Select label="Status" value={formTarefa.status} onChange={e=>setFormTarefa(f=>({...f,status:e.target.value}))}>
              {Object.entries(statusTarefaCfg).map(([k,v])=><option key={k} value={k}>{v.l}</option>)}
            </Select>
          </div>
          <div style={{display:"flex", gap:10, justifyContent:"flex-end", marginTop:8}}>
            <button onClick={()=>setModalTarefa(null)} style={{...s.btn(false), padding:"8px 18px"}}>Cancelar</button>
            <button onClick={salvarTarefa} disabled={!formTarefa.titulo} style={s.btn(!!formTarefa.titulo)}>Salvar tarefa</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// AUTH — USUÁRIOS E PERFIS
// ─────────────────────────────────────────────

// ⚠️ IMPORTANTE: sincronizar com os 6 perfis canônicos do banco
// (tabela `perfis`). Se adicionar/remover perfil lá, atualizar aqui
// também — senão o App quebra ao logar com usuário de perfil novo
// (lê `.c` de undefined). `tecnico` e `fornecedor` são legado (mantidos
// pra compat com dados antigos em teste).
const PERFIS = {
  admin:       { l:"Administrador", c:"#ef4444", icon:"⚙"  },
  gestor:      { l:"Gestor",        c:"#a78bfa", icon:"📊" },
  comprador:   { l:"Comprador",     c:"#3b82f6", icon:"📋" },
  operacao:    { l:"Operação",      c:"#f59e0b", icon:"🔧" },
  qualidade:   { l:"Qualidade",     c:"#10b981", icon:"✅" },
  financeiro:  { l:"Financeiro",    c:"#06b6d4", icon:"💰" },
  comercial:   { l:"Comercial",     c:"#ec4899", icon:"📈" }, // etapa 15a
  fiscal:      { l:"Fiscal",        c:"#14b8a6", icon:"🧾" }, // etapa 18g.1
  // legado (mantidos pra não quebrar dado antigo em teste)
  tecnico:     { l:"Técnico",       c:"#f59e0b", icon:"🔧" },
  fornecedor:  { l:"Fornecedor",    c:"#22c55e", icon:"🏢" },
};

// Permissões por tela.
// ⚠️ IMPORTANTE: sincronizar com `navItems` (mesma lista de perfis por
// tela) e com os 6 perfis canônicos do banco. `tecnico` e `fornecedor`
// são legado (mantidos pra compat com dados antigos em teste).
const PERMISSOES = {
  home:               ["admin","gestor","comprador","operacao","qualidade","financeiro","comercial","fiscal"],
  comercial:          ["admin","gestor","comercial"], // etapa 15a
  programacao:        ["admin","gestor","operacao"], // etapa 16a
  ordem_servico:      ["admin","gestor","operacao","qualidade"],
  calendario:         ["admin","gestor","comprador","operacao"], // etapa 12a
  recebimento:        ["admin","gestor","comprador","operacao"],
  tecnico:            ["admin","gestor","comprador","operacao"],   // Requisição de Compras
  compradora:         ["admin","gestor","comprador"],
  spot:               ["admin","gestor","comprador"],
  retirada:           ["admin","gestor","comprador","operacao"],
  estoque:            ["admin","gestor","comprador","operacao"],
  historico_estoque:  ["admin","gestor","comprador"],
  aprovacoes:         ["admin","gestor"],
  ordensvenda:        ["admin","gestor","comprador"],
  plano:              ["admin","gestor","comprador","fiscal"], // 18g.1: fiscal
  financeiro:         ["admin","gestor","financeiro"],
  relatorio:          ["admin","gestor"],
  historico:          ["admin","gestor"],
  inteligencia:       ["admin","gestor"],
  suprimentos:        ["admin","gestor","comprador"], // R1
  nps:                ["admin","gestor","comercial"], // N1
  auditorias:         ["admin","gestor","qualidade"], // A1
  analise_critica:    ["admin","gestor"], // R2
  benchmark:          ["admin","gestor"],
  valor_gerado:       ["admin","gestor"], // 5a
  metas:              ["admin","gestor","comprador","operacao","qualidade","financeiro","comercial","fiscal"], // SC2 · SC2.4: o dono da meta (qualquer perfil) abre pela Sala/🔔; menu só gestão
  equipamentos:       ["admin","gestor","comprador","operacao"],
  inspecoes:          ["admin","gestor","comprador","operacao","qualidade"], // etapa 14a
  foto_cartao:        ["admin","gestor","operacao","qualidade"], // E1
  turismo:            ["admin","gestor","comercial","operacao"], // T1
  contratos:          ["admin","gestor","comprador","operacao","qualidade"], // etapa 14b.3
  pessoas:            ["admin","gestor","qualidade","operacao"], // etapa 12c
  documentos:         ["admin","gestor","qualidade","operacao"], // 18zq
  minhas_viagens:     ["admin","gestor","comprador","operacao","qualidade","financeiro","comercial","colaborador"], // etapa 17a.1
  meus_treinamentos:  ["admin","gestor","comprador","operacao","qualidade","financeiro","comercial","colaborador"], // etapa 12e.2b
  fornecedores:       ["admin","gestor","comprador"],
  monitor_cnpj:       ["admin","gestor","comprador"], // etapa 14e
  portalfornecedor:   ["admin","fornecedor"],
  catalogo:           ["admin","gestor","comprador","qualidade"],
  usuarios:           ["admin"],
  nao_conformidades:  ["admin","gestor","operacao","qualidade"],
  configuracoes:      ["admin","gestor"],
  meu_plano:          ["admin","gestor"], // 18j
  // legado (compat com dados antigos em teste)
  tecnico_legado:     ["tecnico"],
  fornecedor_legado:  ["fornecedor"],
};