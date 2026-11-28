// plataforma/ItensMestre.jsx — etapa Q13: 🧩 item padrão mestre (só o admin da plataforma) · Q14: 🔎 conferência (aprovar | corrigir | ignorar)
//   1. Importar catálogo (planilha com preço) de um fornecedor GLOBAL — mesma regra do upload do portal
//   2. Fila "possíveis iguais": nome só parecido nunca liga sozinho — aqui você junta ou mantém separado
//   3. Ligar o que já estava cadastrado antes (em lotes) · 4. Consultar um item (nome ou PN)
import { useEffect, useState } from "react";
import { processarCSVFornecedor } from "../components/portal/csvFornecedorUtils";

const brl = (v) => (v == null ? "—" : Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }));
const TEXTO = { // Q14
  variacao: (m) => `Preço mudou ${m.pct > 0 ? "+" : ""}${m.pct}% (de ${brl(m.de)} para ${brl(m.para)})`,
  fora_padrao: (m) => `Preço ${m.direcao === "acima" ? "acima do dobro" : "abaixo da metade"} da mediana dos outros fornecedores deste item`,
  parecido: () => "Nome parecido com um item já cadastrado (fornecedor não respondeu)",
  pn_diferente: () => "Fornecedor disse que é o mesmo item, mas o PN dele é diferente",
};

function CartaoMestre({ m, titulo, C, tag }) {
  if (!m) return <div style={{ flex: "1 1 280px", color: C.sub, fontSize: 12 }}>—</div>;
  return (
    <div style={{ flex: "1 1 280px", minWidth: 0, border: `1px solid ${C.border}`, borderRadius: 8, padding: 10 }}>
      <div style={{ fontSize: 10.5, color: C.sub, fontWeight: 600, marginBottom: 4 }}>{titulo}</div>
      <div style={{ fontSize: 14, fontWeight: 600, overflowWrap: "anywhere" }}>{m.nome}</div>
      <div style={{ fontSize: 11, color: C.sub, margin: "3px 0 6px" }}>chave: {m.chave}{m.pns?.length ? ` · PN: ${m.pns.join(", ")}` : " · sem PN"}</div>
      {(m.produtos || []).map((p, i) => (
        <div key={i} style={{ fontSize: 11.5, color: C.text, overflowWrap: "anywhere" }}>• <span style={tag(C.accent)}>{p.fornecedor}</span> {p.nome}{p.pn ? ` (${p.pn})` : ""} · {brl(p.preco)}</div>
      ))}
      {m.total_produtos > (m.produtos || []).length && <div style={{ fontSize: 11, color: C.sub }}>… e mais {m.total_produtos - m.produtos.length}</div>}
    </div>
  );
}

export default function ItensMestre({ token, chamar, C, input, card, btn, tag, onAviso }) {
  const [res, setRes] = useState(null);
  const [conf, setConf] = useState(null); // Q14
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState({});
  const [forn, setForn] = useState("");
  const [arquivo, setArquivo] = useState(null);
  const [importando, setImportando] = useState("");
  const [resultado, setResultado] = useState(null);
  const [ligando, setLigando] = useState(false);
  const [busca, setBusca] = useState("");
  const [achados, setAchados] = useState(null);

  const erro = (e) => onAviso({ tipo: "erro", texto: e.message });
  const carregarResumo = () => chamar(token, "GET", "/itens-mestre/resumo").then(setRes).catch(erro);
  const carregarRevs = () => chamar(token, "GET", "/itens-mestre/conferencia").then(setConf).catch(erro);
  useEffect(() => { carregarResumo(); carregarRevs(); }, []); // eslint-disable-line

  const lerArquivo = (f) => {
    setResultado(null);
    if (!f) { setArquivo(null); return; }
    const r = new FileReader();
    r.onload = () => { const p = processarCSVFornecedor(String(r.result || "")); setArquivo({ nome: f.name, ...p }); };
    r.readAsText(f, "UTF-8");
  };

  const importar = async () => {
    if (!forn || !arquivo?.itens?.length) return;
    const total = arquivo.itens.length; const soma = { criados: 0, atualizados: 0, erros: 0, item_mestre: { pn: 0, chave: 0, novo: 0, revisao: 0, falhou: 0 } };
    try {
      for (let i = 0; i < total; i += 2000) {
        setImportando(`Enviando ${Math.min(i + 2000, total)} de ${total}…`);
        const r = await chamar(token, "POST", `/fornecedores/${forn}/catalogo`, { produtos: arquivo.itens.slice(i, i + 2000) });
        soma.criados += r.criados; soma.atualizados += r.atualizados; soma.erros += r.erros;
        for (const k of Object.keys(soma.item_mestre)) soma.item_mestre[k] += r.item_mestre?.[k] || 0;
      }
      setResultado(soma); onAviso({ tipo: "ok", texto: "Catálogo importado." });
      carregarResumo(); carregarRevs();
    } catch (e) { erro(e); } finally { setImportando(""); }
  };

  const decidir = async (it, corpo) => {
    try { const r = await chamar(token, "POST", `/itens-mestre/conferencia/${it.id}`, corpo); onAviso({ tipo: "ok", texto: `${it.nome}: ${r.mensagem}` }); setEditando(null); carregarRevs(); carregarResumo(); } catch (e) { erro(e); }
  };

  const ligarExistentes = async () => {
    setLigando(true);
    try {
      const r = await chamar(token, "POST", "/itens-mestre/vincular-existentes", { lote: 500 });
      const p = r.produtos, c = r.catalogos_empresas;
      onAviso({ tipo: "ok", texto: `Lote: ${p.processados} produto(s) de fornecedor (PN ${p.pn} · nome ${p.chave} · novos ${p.novo} · revisão ${p.revisao}) e ${c.processados} item(ns) de empresa (ligados ${c.pn + c.chave}). Faltam ${p.restantes + c.restantes}.` });
      carregarResumo(); carregarRevs();
    } catch (e) { erro(e); } finally { setLigando(false); }
  };

  const procurar = () => chamar(token, "GET", `/itens-mestre?busca=${encodeURIComponent(busca)}`).then(setAchados).catch(erro);

  return (
    <div>
      <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>🧩 Item padrão mestre</div>
      <div style={{ fontSize: 13, color: C.sub, marginBottom: 14, lineHeight: 1.5 }}>
        O mesmo item em todos os fornecedores, mesmo escrito diferente. <b>PN igual</b> ou <b>nome igual pela chave padrão</b> (sem acento, sem "de/da/do", ordem indiferente — "ABC DA SILVA" = "abc silva") liga sozinho.
        Nome só <b>parecido</b> nunca liga sozinho. Depois do upload, o próprio fornecedor confere preço que mudou muito, preço fora do padrão e nome parecido; só o que ele não resolver chega até você. Na cotação, a empresa vê o preço de todos os fornecedores ligados ao mesmo mestre (os locais dela e os globais).
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
        {[["Itens mestre", res?.mestres], ["Produtos ligados", res?.produtos_ligados], ["Sem ligação", res?.produtos_sem_ligacao], ["Conferência com você", res?.conferencia_plataforma], ["Com os fornecedores", res?.conferencia_fornecedores]].map(([t, v]) => (
          <div key={t} style={{ ...card, padding: "10px 14px", minWidth: 140 }}><div style={{ fontSize: 11, color: C.sub }}>{t}</div><div style={{ fontSize: 20, fontWeight: 700 }}>{v ?? "…"}</div></div>
        ))}
      </div>

      <div style={{ ...card, padding: 14, marginBottom: 14 }}>
        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>📥 Importar catálogo de fornecedor global (planilha CSV com preço)</div>
        <div style={{ fontSize: 12, color: C.sub, marginBottom: 8 }}>Mesmas colunas do portal do fornecedor: PN, nome/produto, descrição, categoria, marca, preço, unidade (o cabeçalho é reconhecido por sinônimo). PN já cadastrado neste fornecedor → atualiza o preço.</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <select value={forn} onChange={(e) => setForn(e.target.value)} style={{ ...input, flex: "1 1 220px", maxWidth: 360 }}>
            <option value="">Escolha o fornecedor global…</option>
            {(res?.globais || []).map((f) => <option key={f.id} value={f.id}>{f.nome || f.nome_fantasia}{f.ativo === false ? " (inativo)" : ""}</option>)}
          </select>
          <input type="file" accept=".csv,text/csv,text/plain" onChange={(e) => lerArquivo(e.target.files?.[0])} style={{ fontSize: 12, color: C.text }} />
          <button type="button" disabled={!forn || !arquivo?.itens?.length || !!importando} onClick={importar} style={{ ...btn(C.accent), cursor: forn && arquivo?.itens?.length ? "pointer" : "default", opacity: forn && arquivo?.itens?.length ? 1 : 0.5 }}>{importando || "Importar"}</button>
        </div>
        {arquivo && <div style={{ fontSize: 12, marginTop: 8, color: arquivo.erro ? C.danger || "#ef4444" : C.sub }}>
          {arquivo.erro ? `⚠ ${arquivo.erro}` : `${arquivo.nome}: ${arquivo.itens.length} linha(s) válida(s)${arquivo.erros?.length ? ` · ${arquivo.erros.length} com erro (ex.: linha ${arquivo.erros[0].linha}: ${arquivo.erros[0].mensagens.join(", ")})` : ""}`}
        </div>}
        {resultado && <div style={{ fontSize: 12.5, marginTop: 8 }}>
          ✓ {resultado.criados} novo(s) · {resultado.atualizados} atualizado(s){resultado.erros ? ` · ${resultado.erros} com erro` : ""}<br />
          🧩 ligados pelo PN: {resultado.item_mestre.pn} · pelo nome: {resultado.item_mestre.chave} · mestres novos: {resultado.item_mestre.novo} · para revisar: {resultado.item_mestre.revisao} · em conferência: {resultado.em_conferencia || 0}{resultado.item_mestre.falhou ? ` · falhou: ${resultado.item_mestre.falhou} (migration 136 rodou?)` : ""}
        </div>}
      </div>

      <div style={{ ...card, padding: 14, marginBottom: 14 }}>
        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>🔎 Conferência — com você</div>
        <div style={{ fontSize: 12, color: C.sub, marginBottom: 10 }}>Só chega aqui o que o fornecedor não resolveu em 7 dias, o "é o mesmo" com PN diferente e o que você importou. Enquanto está aqui, o item não aparece nas cotações. <b>Ignorar</b> = não carrega; se vier igual de novo, continua ignorado.</div>
        {!conf ? <div style={{ color: C.sub, fontSize: 12 }}>Carregando…</div> : !conf.itens.length ? <div style={{ color: C.sub, fontSize: 12 }}>Nada por aqui. 🎉</div> : conf.itens.map((it) => {
          const par = it.motivos.find((m) => m.tipo === "parecido" || m.tipo === "pn_diferente");
          return (
            <div key={it.id} style={{ borderTop: `1px solid ${C.border}`, padding: "10px 0" }}>
              <div style={{ fontSize: 14, fontWeight: 600, overflowWrap: "anywhere" }}>{it.nome} <span style={{ fontSize: 12, color: C.sub, fontWeight: 400 }}>· {it.pn ? `PN ${it.pn}` : "sem PN"} · {brl(it.preco)} · <span style={tag(C.accent)}>{it.fornecedor}</span></span></div>
              {it.motivos.map((m, k) => <div key={k} style={{ fontSize: 12, color: C.warn, marginTop: 3 }}>• {TEXTO[m.tipo]?.(m) || m.tipo}</div>)}
              {par?.mestre && <div style={{ display: "flex", marginTop: 6 }}><CartaoMestre m={par.mestre} titulo="ITEM JÁ CADASTRADO" C={C} tag={tag} /></div>}
              {editando === it.id ? (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                  <input value={form.nome} onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))} placeholder="Nome" style={{ ...input, flex: "2 1 200px" }} />
                  <input value={form.pn} onChange={(e) => setForm((f) => ({ ...f, pn: e.target.value }))} placeholder="PN" style={{ ...input, flex: "1 1 110px" }} />
                  <input value={form.preco} onChange={(e) => setForm((f) => ({ ...f, preco: e.target.value.replace(/[^\d,.]/g, "") }))} placeholder="Preço" style={{ ...input, flex: "1 1 90px" }} />
                  <button type="button" onClick={() => decidir(it, { acao: "corrigir", ...form })} style={{ ...btn(C.accent), cursor: "pointer", fontSize: 12 }}>Salvar e liberar</button>
                  <button type="button" onClick={() => setEditando(null)} style={{ ...btn(C.muted, false), cursor: "pointer", fontSize: 12 }}>Voltar</button>
                </div>
              ) : (
                <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                  {par ? <>
                    <button type="button" onClick={() => decidir(it, { acao: "aprovar", mesmo: true })} style={{ ...btn(C.success), cursor: "pointer", fontSize: 12 }}>✓ Aprovar — é o mesmo</button>
                    <button type="button" onClick={() => decidir(it, { acao: "aprovar", mesmo: false })} style={{ ...btn(C.success, false), cursor: "pointer", fontSize: 12 }}>✓ Aprovar — é outro item</button>
                  </> : <button type="button" onClick={() => decidir(it, { acao: "aprovar" })} style={{ ...btn(C.success), cursor: "pointer", fontSize: 12 }}>✓ Aprovar</button>}
                  <button type="button" onClick={() => { setEditando(it.id); setForm({ nome: it.nome || "", pn: it.pn || "", preco: String(it.preco ?? "").replace(".", ",") }); }} style={{ ...btn(C.accent, false), cursor: "pointer", fontSize: 12 }}>✎ Corrigir</button>
                  <button type="button" onClick={() => decidir(it, { acao: "ignorar" })} style={{ ...btn(C.danger || "#ef4444", false), cursor: "pointer", fontSize: 12 }}>⛔ Ignorar</button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div style={{ ...card, padding: 14, marginBottom: 14 }}>
        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>🔗 Ligar o que já estava cadastrado</div>
        <div style={{ fontSize: 12, color: C.sub, marginBottom: 8 }}>Produtos de fornecedor e itens do catálogo das empresas cadastrados antes do item mestre. Roda em lotes de 500 — repita até "faltam 0". Item de empresa só se liga (PN ou nome igual); não cria mestre.</div>
        <button type="button" disabled={ligando} onClick={ligarExistentes} style={{ ...btn(C.accent), cursor: "pointer" }}>{ligando ? "Ligando…" : "Ligar próximo lote"}</button>
      </div>

      <div style={{ ...card, padding: 14 }}>
        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>📖 Consultar item mestre</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
          <input value={busca} onChange={(e) => setBusca(e.target.value)} onKeyDown={(e) => e.key === "Enter" && procurar()} placeholder="nome ou PN" style={{ ...input, flex: "1 1 240px", maxWidth: 420 }} />
          <button type="button" onClick={procurar} style={{ ...btn(C.accent), cursor: "pointer" }}>Procurar</button>
        </div>
        {achados && (!achados.itens.length ? <div style={{ fontSize: 12, color: C.sub }}>Nenhum item mestre encontrado.</div> : (
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>{achados.itens.map((m) => <CartaoMestre key={m.id} m={m} titulo={`MESTRE #${m.id}`} C={C} tag={tag} />)}</div>
        ))}
      </div>
    </div>
  );
}
