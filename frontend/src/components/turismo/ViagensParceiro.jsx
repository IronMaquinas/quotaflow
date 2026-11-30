// components/turismo/ViagensParceiro.jsx — etapa T4: 🤝 a EMPRESA DE ÔNIBUS nas viagens em que é parceira
//   Lista: convites pendentes (aceitar / recusar) e viagens ativas. Viagem: só os ônibus dela —
//   👥 passageiros (com documento, para a ANTT) · 🚌 meu ônibus (placa, RENAVAM, motoristas, licença, registro ANTT, nota fiscal, CRLV/CNH)
//   · 🚦 Modo Embarque · 🪪 crachás · 📄 relação da ANTT. Sem valores, pagamentos ou reservas.
import { useEffect, useState } from "react";
import apiService from "../../services/apiService";
import { avisar, confirmar } from "../shared/dialogos";
import ModoEmbarque from "./ModoEmbarque";
import DocsOnibus from "./DocsOnibus";
import { imprimirRelacao } from "../../utils/relacaoAntt";
import { TAMANHOS, AGRUPAR, imprimirCrachas } from "../../utils/crachasTurismo";

const erroDe = (e) => e?.response?.data?.erro || e.message;
const dh = (v) => (v ? new Date(v).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—");

export default function ViagensParceiro({ C, s }) {
  const [d, setD] = useState(null); const [erro, setErro] = useState(""); const [aberta, setAberta] = useState(null);
  const carregar = () => apiService.get("/turismo-parceiro").then((r) => { setD(r); setErro(""); }).catch((e) => setErro(erroDe(e)));
  useEffect(() => { carregar(); }, []);
  const responder = async (c, aceitar) => {
    if (!aceitar && !(await confirmar(`Recusar o convite de ${c.agencia}?`, { confirmarTexto: "Recusar", perigo: true }))) return;
    try { await apiService.post(`/turismo-parceiro/convites/${c.id}/${aceitar ? "aceitar" : "recusar"}`, {}); carregar(); if (aceitar) setAberta(c.id); } catch (e) { avisar(`⚠ ${erroDe(e)}`); }
  };
  if (aberta) return <ViagemParceiro C={C} s={s} pid={aberta} onVoltar={() => { setAberta(null); carregar(); }} />;
  if (erro) return <div style={{ ...s.card, padding: 14, color: C.warn }}>⚠ {erro}</div>;
  if (!d) return <div style={{ color: C.textSub }}>Carregando…</div>;
  const card = (x, conv) => <div key={x.id} onClick={conv ? undefined : () => setAberta(x.id)} style={{ ...s.card, padding: "12px 14px", display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", cursor: conv ? "default" : "pointer" }}>
    <div style={{ flex: "1 1 240px" }}><div style={{ fontWeight: 700 }}>{x.viagem.nome} <span style={{ fontWeight: 400, color: C.textSub, fontSize: 12.5 }}>· {x.onibus}</span></div>
      <div style={{ fontSize: 12.5, color: C.textSub }}>{x.viagem.origem} → {x.viagem.destino} · saída {dh(x.viagem.saida_em)} · agência {x.agencia}</div></div>
    {conv ? <><button type="button" onClick={() => responder(x, false)} style={{ ...s.btn(false), cursor: "pointer" }}>Recusar</button><button type="button" onClick={() => responder(x, true)} style={{ ...s.btn(true), cursor: "pointer" }}>Aceitar</button></>
      : <span style={{ color: C.accent, fontSize: 13 }}>Abrir →</span>}
  </div>;
  return <div style={{ display: "grid", gap: 10 }}>
    <div style={{ fontSize: 13, color: C.textSub }}>🤝 Viagens em que a sua empresa opera o ônibus a convite de uma agência. Você vê só o seu ônibus — passageiros, embarque, crachás e a relação da ANTT.</div>
    {d.convites.length > 0 && <><b style={{ fontSize: 14 }}>Convites</b>{d.convites.map((x) => card(x, true))}</>}
    <b style={{ fontSize: 14 }}>Viagens</b>
    {d.viagens.length ? d.viagens.map((x) => card(x, false)) : <div style={{ color: C.textSub, fontSize: 13 }}>Nenhuma viagem ativa. Quando uma agência convidar a sua empresa (pelo CNPJ), o convite aparece aqui.</div>}
  </div>;
}

function ViagemParceiro({ C, s, pid, onVoltar }) {
  const [d, setD] = useState(null); const [erro, setErro] = useState(""); const [aba, setAba] = useState("passageiros"); const [cr, setCr] = useState(null);
  const base = `/turismo-parceiro/viagens/${pid}`;
  const carregar = () => apiService.get(base).then((r) => { setD(r); setErro(""); }).catch((e) => setErro(erroDe(e)));
  useEffect(() => { carregar(); }, [pid]); // eslint-disable-line react-hooks/exhaustive-deps
  const relacao = async () => { try { const r = await apiService.get(`${base}/relacao`); const ok = imprimirRelacao(r); if (ok === "vazio") avisar("⚠ A viagem ainda não tem ônibus. Cadastre o ônibus na aba Veículos — a relação sai uma folha A4 por ônibus."); else if (!ok) avisar("⚠ Libere pop-ups para imprimir."); } catch (e) { avisar(`⚠ ${erroDe(e)}`); } };
  const crachas = async () => { try { const r = await apiService.get(`${base}/crachas`); if (!imprimirCrachas(r, { tamanho: cr.tam, agrupar: cr.agr })) avisar("⚠ Libere pop-ups para imprimir."); setCr(null); } catch (e) { avisar(`⚠ ${erroDe(e)}`); } };
  if (erro) return <div style={{ display: "grid", gap: 10 }}><button type="button" onClick={onVoltar} style={{ ...s.btn(false), cursor: "pointer", justifySelf: "start" }}>← Voltar</button><div style={{ ...s.card, padding: 14, color: C.warn }}>⚠ {erro}</div></div>;
  if (!d) return <div style={{ color: C.textSub }}>Carregando…</div>;
  const v = d.viagem; const pend = d.onibus.reduce((t, o) => t + (o.docs?.vencidos || 0) + (o.docs?.faltando?.length || 0) + (!o.placa ? 1 : 0) + (!o.motoristas.length ? 1 : 0) + (!o.antt_licenca ? 1 : 0), 0);
  return <div style={{ display: "grid", gap: 12 }}>
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <button type="button" onClick={onVoltar} style={{ ...s.btn(false), cursor: "pointer" }}>← Viagens</button>
      <span style={{ flex: 1 }} />
      <button type="button" onClick={() => setCr({ tam: 8, agr: "embarque" })} style={{ ...s.btn(false), cursor: "pointer" }}>🪪 Crachás</button>
      <button type="button" onClick={relacao} style={{ ...s.btn(false), cursor: "pointer" }}>📄 Relação ANTT</button>
    </div>
    <div style={{ ...s.card, padding: "12px 14px", display: "grid", gap: 4 }}>
      <b style={{ fontSize: 16 }}>🚌 {v.nome}</b>
      <div style={{ fontSize: 13, color: C.textSub }}>{v.origem} → {v.destino} · saída {dh(v.saida_em)}{v.retorno_em ? ` · retorno ${dh(v.retorno_em)}` : ""}{v.local_saida ? ` · local: ${v.local_saida}` : ""}</div>
      <div style={{ fontSize: 13, color: C.textSub }}>Agência: <b style={{ color: C.text }}>{d.agencia.nome}</b>{d.agencia.cnpj ? ` · CNPJ ${d.agencia.cnpj}` : ""}{d.agencia.telefone ? ` · ${d.agencia.telefone}` : ""}</div>
      {v.paradas.length > 0 && <div style={{ fontSize: 12.5, color: C.textSub }}>Roteiro: {v.paradas.map((p) => `${p.embarque ? "🚏 " : ""}${p.nome}${p.chegada ? ` (${dh(p.chegada)})` : ""}`).join(" → ")}</div>}
      {v.obs && <div style={{ fontSize: 12.5 }}>📝 {v.obs}</div>}
    </div>
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{[["passageiros", `👥 Passageiros (${d.passageiros.length})`], ["onibus", "🚌 Meu ônibus"], ["embarque", "🚦 Embarque"]].map(([k, l]) => <button key={k} type="button" onClick={() => setAba(k)} style={{ ...s.btn(aba === k), cursor: "pointer" }}>{l}{k === "onibus" && pend > 0 && <span style={{ marginLeft: 6, background: "#b7791f", color: "#fff", borderRadius: 9, padding: "0 6px", fontSize: 11 }}>{pend}</span>}</button>)}</div>
    {aba === "passageiros" && <div style={{ ...s.card, padding: 0, overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}><thead><tr style={{ color: C.textSub, textAlign: "left" }}>{["Poltrona", "Nome", "Documento", "Embarque", "Desce na volta", "Contato / emergência"].map((h) => <th key={h} style={{ padding: "8px 10px", borderBottom: `1px solid ${C.border}`, fontWeight: 600, fontSize: 12 }}>{h}</th>)}</tr></thead>
        <tbody>{d.passageiros.map((p) => <tr key={p.id} style={{ borderBottom: `1px solid ${C.border}` }}>
          <td style={{ padding: "7px 10px", fontWeight: 700 }}>{p.poltrona || "—"}{d.onibus.length > 1 ? <div style={{ fontSize: 11, color: C.textSub, fontWeight: 400 }}>{d.onibus.find((o) => String(o.id) === String(p.onibus_id))?.nome}</div> : null}</td>
          <td style={{ padding: "7px 10px" }}>{p.nome}{p.assistencia ? " ♿" : ""}{p.menor ? ` 🧒${p.idade != null ? ` ${p.idade}a` : ""}` : ""}</td>
          <td style={{ padding: "7px 10px", color: p.documento ? C.text : C.warn }}>{p.documento ? `${p.documento}${p.documento_orgao ? ` · ${p.documento_orgao}` : ""}` : "falta"}</td>
          <td style={{ padding: "7px 10px" }}>{p.embarque}</td><td style={{ padding: "7px 10px" }}>{p.desembarque}</td>
          <td style={{ padding: "7px 10px", fontSize: 12 }}>{p.telefone || ""}{p.emergencia_telefone ? <div style={{ color: C.textSub }}>🆘 {p.emergencia_nome || ""} {p.emergencia_telefone}</div> : null}</td></tr>)}</tbody></table>
      {!d.passageiros.length && <div style={{ padding: 14, color: C.textSub, fontSize: 13 }}>A agência ainda não colocou passageiros no seu ônibus.</div>}
    </div>}
    {aba === "onibus" && d.onibus.map((o) => <MeuOnibus key={o.id} C={C} s={s} base={base} o={o} onMudou={carregar} />)}
    {aba === "embarque" && <ModoEmbarque C={C} s={s} base={base} />}
    {cr && <div onClick={() => setCr(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.6)", zIndex: 600, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ ...s.card, padding: "16px 18px", width: "min(420px, 100%)", display: "grid", gap: 10, color: C.text }}>
        <b>🪪 Crachás do seu ônibus</b>
        <select value={cr.tam} onChange={(e) => setCr({ ...cr, tam: Number(e.target.value) })} style={s.input}>{TAMANHOS.map((t) => <option key={t.n} value={t.n}>{t.rotulo}</option>)}</select>
        <select value={cr.agr} onChange={(e) => setCr({ ...cr, agr: e.target.value })} style={s.input}>{AGRUPAR.filter((a) => a.id !== "reserva").map((a) => <option key={a.id} value={a.id}>{a.rotulo}</option>)}</select>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}><button type="button" onClick={() => setCr(null)} style={{ ...s.btn(false), cursor: "pointer" }}>Voltar</button><button type="button" onClick={crachas} style={{ ...s.btn(true), cursor: "pointer" }}>🖨 Imprimir</button></div>
      </div></div>}
  </div>;
}

function MeuOnibus({ C, s, base, o, onMudou }) {
  const [d, setD] = useState({ placa: o.placa || "", renavam: o.renavam || "", antt_licenca: o.antt_licenca || "", antt_registro: o.antt_registro || "", nota_fiscal: o.nota_fiscal || "", motoristas: o.motoristas.length ? o.motoristas : [{ nome: "", telefone: "" }] });
  const [env, setEnv] = useState(false);
  const lab = { fontSize: 11.5, color: C.textSub, display: "block", marginBottom: 3 };
  const campo = (k, l, flex = "1 1 150px") => <div style={{ flex }}><span style={lab}>{l}</span><input value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} style={{ ...s.input, width: "100%" }} /></div>;
  const setM = (i, m) => setD({ ...d, motoristas: d.motoristas.map((x, j) => (j === i ? m : x)) });
  const salvar = async () => { setEnv(true); try { await apiService.put(`${base}/onibus/${o.id}`, d); avisar("✔ Ônibus salvo — a agência já vê."); onMudou(); } catch (e) { avisar(`⚠ ${erroDe(e)}`); } finally { setEnv(false); } };
  return <div style={{ ...s.card, padding: "12px 14px", display: "grid", gap: 10 }}>
    <b style={{ fontSize: 14.5 }}>🚌 {o.nome} <span style={{ fontWeight: 400, fontSize: 12, color: C.textSub }}>· {o.lugares} passageiro(s)</span></b>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{campo("placa", "PLACA")}{campo("renavam", "RENAVAM")}</div>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{campo("antt_licenca", "Nº DA LICENÇA DE VIAGEM")}{campo("antt_registro", "REGISTRO ANTT DA EMPRESA")}{campo("nota_fiscal", "NOTA FISCAL DO FRETAMENTO")}</div>
    <span style={{ ...lab, marginBottom: -4 }}>MOTORISTA(S)</span>
    {d.motoristas.map((m, i) => <div key={i} style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      <input value={m.nome} onChange={(e) => setM(i, { ...m, nome: e.target.value })} placeholder={i ? "Motorista de revezamento" : "Nome do motorista"} style={{ ...s.input, flex: "2 1 200px" }} />
      <input value={m.telefone || ""} onChange={(e) => setM(i, { ...m, telefone: e.target.value })} placeholder="Telefone" style={{ ...s.input, flex: "1 1 130px" }} />
      {d.motoristas.length > 1 && <button type="button" onClick={() => setD({ ...d, motoristas: d.motoristas.filter((_, j) => j !== i) })} style={{ ...s.btn(false), cursor: "pointer", padding: "4px 9px" }}>✕</button>}</div>)}
    {d.motoristas.length < 4 && <button type="button" onClick={() => setD({ ...d, motoristas: [...d.motoristas, { nome: "", telefone: "" }] })} style={{ ...s.btn(false), cursor: "pointer", justifySelf: "start", fontSize: 12 }}>＋ Motorista</button>}
    <div style={{ display: "flex", justifyContent: "flex-end" }}><button type="button" disabled={env} onClick={salvar} style={{ ...s.btn(true), cursor: "pointer" }}>{env ? "Salvando…" : "Salvar"}</button></div>
    <DocsOnibus C={C} s={s} o={{ ...o, motoristas: d.motoristas }} rota={`${base}/onibus/${o.id}/documentos`} onMudou={onMudou} />
  </div>;
}
