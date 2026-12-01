// TelaInicio.jsx — etapa Q42: 🌐 página inicial (landing) para quem chega sem login (raiz do site ou #inicio)
//   Abertura (IA sozinha × IA com experiência) · a estrada da evolução · o que o sistema faz · a experiência por trás ·
//   faixa de fundadores (só com campanha aberta) · contato (WhatsApp/e-mail do Console → 🌐 Página inicial) · rodapé.
//   Dados: GET /api/site (público). Sem dados → a página funciona igual, sem faixa e sem botões de contato.
import { useEffect, useState } from "react";
import { API_URL } from "./utils/constants";

const MARCA = "QuotaFlow"; // troca de nome: só aqui

const EVOLUCAO = [
  { t: "Manual", d: "Papel, planilha e WhatsApp. Lento, cheio de retrabalho, e ninguém acha nada." },
  { t: "Sistema convencional", d: "Guarda os dados, mas é burocrático e engessado. A equipe digita, ninguém usa." },
  { t: "Sistema com IA", d: "Responde rápido, mas é genérico e inventa quando não sabe. Não conhece o seu processo." },
  { t: "IA com experiência", d: "Seu braço direito na gestão: organiza, cobra prazos, avisa o que importa e decide junto com você." },
];

const AREAS = [
  { t: "Compras e suprimentos", d: "Requisições, cotações com vários fornecedores, pedidos, controle de recebimento e gestão de estoque." },
  { t: "Frota e manutenção", d: "Ordens de serviço, plano de manutenção preventiva, inspeções com foto no celular e histórico de cada equipamento." },
  { t: "Pessoas", d: "Gestão de treinamentos com prova online, EPI com assinatura na tela, documentos e CNH com aviso de vencimento." },
  { t: "Qualidade e ISO", d: "Não conformidades, auditorias, documentos controlados e análise crítica, do jeito que o auditor pede." },
  { t: "Comercial e contratos", d: "BID para o cliente aprovar pelo link, contratos de locação, medição e programação das viagens." },
  { t: "Sala de controle", d: "Metas, indicadores e a Beta, a assistente que lê os números e aponta onde agir primeiro." },
];

const ALERTAS = [
  { c: "#d14b3c", t: "CNH do motorista Paulo vence em 12 dias", s: "Aviso enviado ao gestor de frota" },
  { c: "#e0a100", t: "Preventiva do caminhão ABC-1D23 em 300 km", s: "OS aberta automaticamente" },
  { c: "#2f8f6b", t: "Cotação de pneus: 3 respostas", s: "Menor preço 11% abaixo da última compra" },
  { c: "#3b6fb6", t: "Treinamento NR-11: 4 pendentes", s: "Lembrete enviado pelo link da prova" },
];

const CSS = `
.ini{--fundo:#eef2f1;--tinta:#10223a;--aco:#56677a;--linha:#cdd6d4;--noite:#0e1b2e;--sinal:#f4b400;--branco:#fbfcfc;
  background:var(--fundo);color:var(--tinta);font-family:'Archivo',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;font-size:17px;line-height:1.55;min-height:100vh;-webkit-font-smoothing:antialiased}
.ini *{box-sizing:border-box}
.ini a{color:inherit}
.ini :focus-visible{outline:3px solid var(--sinal);outline-offset:3px;border-radius:4px}
.ini-larg{max-width:1160px;margin:0 auto;padding:0 24px}
.ini-topo{display:flex;align-items:center;gap:16px;padding:20px 0}
.ini-marca{font-weight:800;font-stretch:112%;font-size:21px;letter-spacing:-.01em;display:flex;align-items:center;gap:10px;text-decoration:none}
.ini-marca i{width:12px;height:26px;background:var(--sinal);border-radius:2px;display:inline-block;transform:skewX(-14deg)}
.ini-topo nav{margin-left:auto;display:flex;gap:6px;align-items:center}
.ini-lnk{font-size:15px;font-weight:600;text-decoration:none;padding:9px 14px;border-radius:8px}
.ini-lnk:hover{background:#dfe6e4}
.ini-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;font:inherit;font-weight:700;font-size:16px;border-radius:10px;padding:14px 22px;text-decoration:none;cursor:pointer;border:2px solid var(--tinta);transition:transform .12s}
.ini-btn:active{transform:translateY(1px)}
.ini-btn.cheio{background:var(--tinta);color:#fff}
.ini-btn.cheio:hover{background:#1b3354}
.ini-btn.vazio{background:transparent;color:var(--tinta)}
.ini-btn.vazio:hover{background:#dfe6e4}
.ini-btn.sinal{background:var(--sinal);border-color:var(--sinal);color:var(--noite)}
.ini-btn.sinal:hover{background:#ffc61a}

.ini-hero{display:grid;grid-template-columns:1.15fr .85fr;gap:56px;align-items:center;padding:56px 0 72px}
.ini-h1{font-weight:800;font-stretch:115%;font-size:clamp(38px,5.4vw,66px);line-height:1.02;letter-spacing:-.025em;margin:0}
.ini-h1 span{display:block;color:var(--aco);font-weight:700}
.ini-sub{font-size:19px;color:#2f4258;max-width:34em;margin:26px 0 30px}
.ini-acoes{display:flex;gap:12px;flex-wrap:wrap}
.ini-nota{font-size:14px;color:var(--aco);margin-top:16px}

.ini-painel{background:var(--branco);border:1px solid var(--linha);border-radius:16px;padding:20px;box-shadow:0 18px 40px -24px #10223a55}
.ini-painel h3{font-size:15px;margin:0 0 4px;font-weight:700}
.ini-painel p.lead{font-size:13.5px;color:var(--aco);margin:0 0 14px}
.ini-alerta{display:grid;grid-template-columns:10px 1fr;gap:12px;padding:12px 0;border-top:1px solid #e4eae8}
.ini-alerta b{display:block;font-size:14.5px;line-height:1.35}
.ini-alerta small{font-size:13px;color:var(--aco)}
.ini-alerta i{width:10px;height:10px;border-radius:50%;margin-top:6px}
.ini-alerta{opacity:0;animation:ini-chega .5s ease-out forwards}
@keyframes ini-chega{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}

.ini-estrada{background:var(--noite);color:#e8eef3;padding:80px 0 88px}
.ini-h2{font-weight:800;font-stretch:112%;font-size:clamp(28px,3.6vw,42px);line-height:1.1;letter-spacing:-.02em;margin:0 0 14px}
.ini-estrada .ini-intro{color:#a9b7c6;max-width:36em;margin:0 0 52px}
.ini-via{list-style:none;margin:0;padding:0;position:relative;display:grid;grid-template-columns:repeat(4,1fr);gap:20px}
.ini-via:before{content:"";position:absolute;left:0;right:0;top:15px;border-top:3px dashed #3a4d66}
.ini-via:after{content:"";position:absolute;right:0;top:14px;width:25%;border-top:5px solid var(--sinal)}
.ini-etapa{position:relative;padding-top:48px}
.ini-etapa .pino{position:absolute;top:4px;left:0;width:26px;height:26px;border-radius:50%;background:var(--noite);border:3px solid #3a4d66}
.ini-etapa h3{font-size:19px;font-weight:700;margin:0 0 8px;font-stretch:108%}
.ini-etapa p{font-size:15px;color:#a9b7c6;margin:0}
.ini-etapa.fim{background:#16273f;border:2px solid var(--sinal);border-radius:14px;padding:48px 18px 20px;margin-top:-18px}
.ini-etapa.fim .pino{left:18px;top:6px;background:var(--sinal);border-color:var(--sinal);box-shadow:0 0 0 7px #f4b40033}
.ini-etapa.fim h3{color:var(--sinal);font-size:21px}
.ini-etapa.fim p{color:#e8eef3}

.ini-sec{padding:88px 0}
.ini-sec .ini-intro{color:#3b4e63;max-width:38em;margin:0 0 44px}
.ini-areas{display:grid;grid-template-columns:repeat(2,1fr);gap:0 56px}
.ini-area{padding:22px 0;border-top:2px solid var(--tinta)}
.ini-area h3{font-size:20px;margin:0 0 6px;font-weight:700;font-stretch:108%}
.ini-area p{margin:0;color:#3b4e63;font-size:16px}
.ini-mais{margin-top:30px;font-size:17px;color:var(--aco)}

.ini-quem{background:var(--branco);border-top:1px solid var(--linha);border-bottom:1px solid var(--linha)}
.ini-quem-grade{display:grid;grid-template-columns:.8fr 1.2fr;gap:64px;align-items:center}
.ini-foto{width:100%;aspect-ratio:3/4;object-fit:cover;object-position:50% 25%;border-radius:18px;display:block;background:#dfe6e4}
.ini-quem blockquote{margin:0 0 24px;font-size:clamp(21px,2.3vw,27px);line-height:1.35;font-weight:600;font-stretch:104%}
.ini-quem p{color:#3b4e63;margin:0 0 14px;max-width:36em}
.ini-assina{margin-top:22px;font-weight:700}
.ini-assina small{display:block;font-weight:400;color:var(--aco);font-size:15px}
.ini-fatos{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 0;padding:0;list-style:none}
.ini-fatos li{font-size:14px;border:1px solid var(--linha);border-radius:999px;padding:5px 12px;background:#f3f6f5}

.ini-fund{background:var(--sinal);color:var(--noite);padding:56px 0}
.ini-fund-grade{display:flex;gap:28px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.ini-fund h2{font-weight:800;font-stretch:112%;font-size:clamp(26px,3vw,36px);line-height:1.12;margin:0 0 8px;letter-spacing:-.015em}
.ini-fund p{margin:0;max-width:40em;font-size:17px}
.ini-fund .vagas{font-weight:800;font-size:17px;margin-top:10px}
.ini-fund .ini-btn.cheio{background:var(--noite);border-color:var(--noite)}

.ini-contato{padding:80px 0}
.ini-contato-grade{display:flex;gap:28px;justify-content:space-between;align-items:flex-end;flex-wrap:wrap}
.ini-rodape{border-top:1px solid var(--linha);padding:26px 0 34px;font-size:14px;color:var(--aco)}
.ini-rodape .ini-larg{display:flex;gap:18px;flex-wrap:wrap;align-items:center}
.ini-rodape a{text-decoration:none}
.ini-rodape a:hover{text-decoration:underline}

@media (max-width:900px){
  .ini-hero{grid-template-columns:1fr;gap:36px;padding:28px 0 56px}
  .ini-quem-grade{grid-template-columns:1fr;gap:32px}
  .ini-foto{max-width:420px;aspect-ratio:4/5}
}
@media (max-width:760px){
  .ini{font-size:16px}
  .ini-larg{padding:0 18px}
  .ini-topo{padding:14px 0}
  .ini-topo .so-larga{display:none}
  .ini-sub{font-size:17px}
  .ini-acoes .ini-btn{flex:1 1 100%}
  .ini-via{grid-template-columns:1fr;gap:28px;padding-left:34px}
  .ini-via:before{left:12px;right:auto;top:0;bottom:0;border-top:none;border-left:3px dashed #3a4d66}
  .ini-via:after{left:11px;right:auto;top:auto;bottom:0;width:0;height:26%;border-top:none;border-left:5px solid var(--sinal)}
  .ini-etapa{padding-top:0}
  .ini-etapa .pino{left:-34px;top:0}
  .ini-etapa.fim{margin-top:0;padding:18px}
  .ini-etapa.fim .pino{left:-34px;top:18px}
  .ini-areas{grid-template-columns:1fr}
  .ini-estrada,.ini-sec,.ini-contato{padding:60px 0}
  .ini-fund .ini-btn,.ini-contato .ini-btn{flex:1 1 100%}
}
@media (prefers-reduced-motion:reduce){.ini-alerta{animation:none;opacity:1}.ini-btn{transition:none}}
`;

function usarFonte() {
  useEffect(() => {
    if (document.getElementById("fonte-archivo")) return;
    const l = document.createElement("link"); l.id = "fonte-archivo"; l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..800&display=swap";
    document.head.appendChild(l);
  }, []);
}

export default function TelaInicio() {
  usarFonte();
  const [site, setSite] = useState({ whatsapp: null, email: null, campanha: null });
  useEffect(() => {
    document.title = `${MARCA} — gestão com IA e experiência`;
    fetch(`${API_URL}/site`).then((r) => (r.ok ? r.json() : null)).then((j) => j && setSite(j)).catch(() => {});
  }, []);
  const c = site.campanha;
  const linkCadastro = c ? `#signup?promo=${encodeURIComponent(c.codigo)}` : "#signup";
  const zap = site.whatsapp ? `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(`Olá! Vim pela página do ${MARCA} e quero saber mais.`)}` : null;

  return <div className="ini">
    <style>{CSS}</style>
    <div className="ini-larg">
      <header className="ini-topo">
        <a className="ini-marca" href="#inicio" aria-label={`${MARCA} — início`}><i aria-hidden="true" />{MARCA}</a>
        <nav aria-label="Principal">
          <a className="ini-lnk so-larga" href="#o-que-faz" onClick={(e) => { e.preventDefault(); document.getElementById("o-que-faz")?.scrollIntoView({ behavior: "smooth" }); }}>O que faz</a>
          <a className="ini-lnk so-larga" href="#quem" onClick={(e) => { e.preventDefault(); document.getElementById("quem")?.scrollIntoView({ behavior: "smooth" }); }}>Quem está por trás</a>
          <a className="ini-btn vazio" style={{ padding: "9px 18px", fontSize: 15 }} href="#login">Entrar</a>
        </nav>
      </header>

      <section className="ini-hero">
        <div>
          <h1 className="ini-h1">A IA sozinha sabe muito.<span>Mas não conhece gestão de verdade.</span></h1>
          <p className="ini-sub">Aqui, a inteligência artificial trabalha com experiência comprovada em qualidade, operações e supply chain, para organizar a sua empresa e decidir junto com você. Sem burocracia, com preço de pequena empresa.</p>
          <div className="ini-acoes">
            <a className="ini-btn cheio" href={linkCadastro}>{c ? "Quero ser fundador" : "Começar o teste grátis"}</a>
            {zap ? <a className="ini-btn vazio" href={zap} target="_blank" rel="noopener">Conversar no WhatsApp</a>
              : <a className="ini-btn vazio" href="#login">Já tenho conta</a>}
          </div>
          <div className="ini-nota">15 dias grátis, com todos os módulos. Sem cartão.</div>
        </div>
        <aside className="ini-painel" aria-label="Exemplo do que o sistema avisa sozinho">
          <h3>Bom dia! Hoje o sistema já cuidou disto:</h3>
          <p className="lead">A parte chata da gestão, rodando sozinha.</p>
          {ALERTAS.map((a, i) => <div key={a.t} className="ini-alerta" style={{ animationDelay: `${0.25 + i * 0.35}s` }}>
            <i style={{ background: a.c }} aria-hidden="true" /><div><b>{a.t}</b><small>{a.s}</small></div></div>)}
        </aside>
      </section>
    </div>

    <section className="ini-estrada" aria-labelledby="t-evolucao">
      <div className="ini-larg">
        <h2 className="ini-h2" id="t-evolucao">A gestão evoluiu. A próxima etapa é a experiência.</h2>
        <p className="ini-intro">Sistema só com IA responde rápido, mas não sabe o que um auditor vai pedir, nem quando uma preventiva atrasada vira prejuízo. Experiência sabe.</p>
        <ol className="ini-via">
          {EVOLUCAO.map((e, i) => <li key={e.t} className={`ini-etapa${i === EVOLUCAO.length - 1 ? " fim" : ""}`}>
            <span className="pino" aria-hidden="true" /><h3>{e.t}</h3><p>{e.d}</p></li>)}
        </ol>
      </div>
    </section>

    <section className="ini-sec" id="o-que-faz" aria-labelledby="t-faz">
      <div className="ini-larg">
        <h2 className="ini-h2" id="t-faz">Tudo da sua operação em um lugar só</h2>
        <p className="ini-intro">Feito para transportadoras e locadoras de equipamentos. Funciona no computador e no celular, inclusive para quem está no pátio ou na estrada.</p>
        <div className="ini-areas">{AREAS.map((a) => <div key={a.t} className="ini-area"><h3>{a.t}</h3><p>{a.d}</p></div>)}</div>
        <p className="ini-mais">E muito mais: chamados, multas, férias, NPS dos clientes, pátio, documentos fiscais e turismo.</p>
      </div>
    </section>

    <section className="ini-sec ini-quem" id="quem" aria-labelledby="t-quem">
      <div className="ini-larg ini-quem-grade">
        <img className="ini-foto" src="/site/marcony.jpg" alt="Marcony, criador do sistema, falando em um evento" loading="lazy" width="717" height="960" />
        <div>
          <h2 className="ini-h2" id="t-quem">A experiência por trás da IA</h2>
          <blockquote>“É como contratar alguém para deixar tudo organizado, coordenado e com visão sênior sobre os processos.”</blockquote>
          <p>Passei 26 anos em engenharia, qualidade, operações e supply chain internacional, em empresas como General Electric, Vale e Aeris Energy, no Brasil e no exterior. Usei os grandes sistemas, SAP e Oracle, e vi de perto onde eles ajudam e onde só atrapalham.</p>
          <p>Decidi construir o meu próprio sistema, com o que aprendi e com o que aprendi com as equipes com quem trabalhei, embutido em cada tela: o que cobrar, quando avisar e o que um auditor vai pedir.</p>
          <ul className="ini-fatos">
            <li>Engenheiro de materiais</li><li>Mestre em materiais</li><li>MBA em negócios</li><li>Auditor líder da qualidade</li><li>Green Belt (2×)</li><li>Black Belt em conclusão</li>
          </ul>
          <div className="ini-assina">Marcony<small>Fundador da Beta Eyes e criador do {MARCA}</small></div>
        </div>
      </div>
    </section>

    {c && <section className="ini-fund" aria-labelledby="t-fund">
      <div className="ini-larg ini-fund-grade">
        <div>
          <h2 id="t-fund">{c.nome}</h2>
          <p>{c.desconto_inicial}% de desconto nos primeiros {c.meses_inicial} meses e {c.desconto_depois}% para sempre depois, enquanto a assinatura estiver ativa. Em troca, você testa com a gente e ajuda a construir o sistema.</p>
          <div className="vagas">Restam {c.vagas_restantes} de {c.vagas} vagas{c.ate ? `, até ${new Date(`${c.ate}T12:00:00`).toLocaleDateString("pt-BR")}` : ""}.</div>
        </div>
        <a className="ini-btn cheio" href={linkCadastro}>Garantir minha vaga</a>
      </div>
    </section>}

    <section className="ini-contato" aria-labelledby="t-contato">
      <div className="ini-larg ini-contato-grade">
        <div>
          <h2 className="ini-h2" id="t-contato">Vamos conversar sobre a sua operação?</h2>
          <p style={{ margin: 0, color: "#3b4e63", maxWidth: "34em" }}>Conte como funciona hoje e eu mostro, na prática, o que dá para deixar rodando sozinho.</p>
        </div>
        <div className="ini-acoes">
          {zap && <a className="ini-btn sinal" href={zap} target="_blank" rel="noopener">WhatsApp</a>}
          {site.email && <a className="ini-btn vazio" href={`mailto:${site.email}`}>{site.email}</a>}
          {!zap && !site.email && <a className="ini-btn cheio" href={linkCadastro}>Criar minha conta</a>}
        </div>
      </div>
    </section>

    <footer className="ini-rodape">
      <div className="ini-larg">
        <span>© {new Date().getFullYear()} {MARCA}, uma empresa Beta Eyes</span>
        <a href="#termos">Termos de Uso</a><a href="#privacidade">Política de Privacidade</a><a href="#login">Entrar</a>
      </div>
    </footer>
  </div>;
}
