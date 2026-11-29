// Q26: ⭐ NPS → ⚙ Configurações — envio automático ao concluir o pedido (desligado por padrão; só admin/gestor muda)
import { useEffect, useState } from "react";
import apiService from "../../services/apiService";
import { Toggle } from "../../plataforma/ModulosPlataforma";

export default function ConfigNps({ C, s, onMsg }) {
  const [cfg, setCfg] = useState(null); const [salvando, setSalvando] = useState(false); const [erro, setErro] = useState("");
  useEffect(() => { apiService.get("/nps/config").then(setCfg).catch((e) => setErro(e.message)); }, []);
  const mudar = async (v) => {
    setSalvando(true); setErro("");
    try { const r = await apiService.put("/nps/config", { envio_automatico: v }); setCfg({ envio_automatico: r.envio_automatico }); onMsg && onMsg(r.mensagem); }
    catch (e) { setErro(e.message); } finally { setSalvando(false); }
  };
  return (
    <div style={{ ...s.card, padding: 16, maxWidth: 640 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, justifyContent: "space-between", flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 320px" }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.text }}>Enviar a pesquisa sozinha quando o pedido fica Concluído</div>
          <div style={{ fontSize: 12, color: C.textSub || C.muted, marginTop: 4, lineHeight: 1.5 }}>
            Ligado: ao concluir o pedido, o cliente recebe o e-mail da pesquisa (para o contato do pedido). Desligado: a pesquisa só sai quando alguém clicar em ＋ Nova pesquisa —
            útil quando o serviço teve algum problema e você prefere conversar com o cliente antes.
          </div>
        </div>
        {cfg ? <Toggle ligado={cfg.envio_automatico} desabilitado={salvando} onChange={mudar} C={C} rotulo={cfg.envio_automatico ? "Ligado" : "Desligado"} /> : <span style={{ fontSize: 12, color: C.muted }}>Carregando…</span>}
      </div>
      {erro && <div style={{ fontSize: 12, color: C.danger, marginTop: 8 }}>⚠ {erro}</div>}
    </div>
  );
}
