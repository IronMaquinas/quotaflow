// src/TelaLogin.jsx

import { useState } from "react";
import { API_URL } from "./utils/constants";

const C = {
  bg: "#0a0e14",
  surface: "#111722",
  border: "#1e2535",
  text: "#ffffff",
  muted: "#64748b",
  accent: "#3b82f6",
  success: "#22c55e",
};

const s = {
  input: {
    background: C.bg,
    border: `1px solid ${C.border}`,
    borderRadius: 6,
    padding: "10px 12px",
    color: C.text,
    fontFamily: "inherit",
    fontSize: 14,
  },
  label: {
    fontSize: 11,
    color: C.muted,
    letterSpacing: "0.08em",
    display: "block",
    marginBottom: 5,
  },
  btn: (enabled = true) => ({
    background: enabled ? C.accent : C.border,
    border: "none",
    borderRadius: 6,
    padding: "12px 18px",
    color: enabled ? "#fff" : C.muted,
    fontWeight: 600,
    cursor: enabled ? "pointer" : "not-allowed",
    fontFamily: "inherit",
    fontSize: 14,
    transition: "all .2s",
    opacity: enabled ? 1 : 0.5,
  }),
  card: {
    background: C.surface,
    border: `1px solid ${C.border}`,
    borderRadius: 10,
  },
};

export default function TelaLogin({ onLogin, onNavegarPara }) {
  // Etapa 11a: depois do "Criar conta", o e-mail chega preenchido
  const [prefill] = useState(() => {
    try {
      const p = JSON.parse(sessionStorage.getItem("qf_login_prefill") || "null");
      sessionStorage.removeItem("qf_login_prefill");
      return p || {};
    } catch { return {}; }
  });
  const [email, setEmail] = useState(prefill.email || "");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSenha, setShowSenha] = useState(false);

  const [isFornecedor, setIsFornecedor] = useState(!!prefill.fornecedor);

  const irParaCriarConta = () => {
    try { sessionStorage.setItem("qf_signup_tipo", isFornecedor ? "fornecedor" : "transportadora"); } catch { /* ok */ }
    window.location.hash = "#signup";
  };

  // ─────────────────────────────────────────────────────────────────────
  // FAZER LOGIN VIA API REAL
  // ─────────────────────────────────────────────────────────────────────
  const entrar = async (e) => {
    if (e) e.preventDefault();

    if (!email || !senha) {
      setErro("Preencha email e senha");
      return;
    }

    setErro("");
    setLoading(true);

    try {
      const endpoint = isFornecedor ? '/auth/login-fornecedor' : '/auth/login';
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, senha }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErro(data.erro || data.message || "Erro ao fazer login");
        setLoading(false);
        return;
      }

      // ✅ LOGIN BEM-SUCEDIDO
      localStorage.setItem("access_token", data.tokens?.accessToken || data.token);
      localStorage.setItem("refresh_token", data.tokens?.refreshToken || '');
      localStorage.setItem("user_type", isFornecedor ? 'fornecedor' : 'comprador');

      const usuario = {
        id: data.usuario.id,
        nome: data.usuario.nome,
        email: data.usuario.email,
        telefone: data.usuario.telefone || null, // 18g.5: o "Meu perfil" reabria sem o telefone depois de entrar de novo
        perfil: data.usuario.perfil || data.usuario.papel || (isFornecedor ? 'fornecedor' : 'comprador'),
        perfis: Array.isArray(data.usuario.perfis) ? data.usuario.perfis : undefined,
        barra_mobile: Array.isArray(data.usuario.barra_mobile) ? data.usuario.barra_mobile : null, // M1: 📱 favoritos da barra do celular
        ativo: true,
        access_token: data.tokens?.accessToken || data.token,
        fornecedor_id: data.usuario.fornecedor_id || null,
      };

      onLogin(usuario);

    } catch (e) {
      console.error("Erro de conexão:", e);
      setErro("Erro de conexão com o servidor.");
      setLoading(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────
  // PREENCHIMENTO RÁPIDO (credenciais de teste)
  // ─────────────────────────────────────────────────────────────────────
  const preencherDemo = (email, senha) => {
    setEmail(email);
    setSenha(senha);
    setErro("");
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: C.bg,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "'DM Sans','Segoe UI',sans-serif",
        padding: 20,
      }}
    >
      <link
        href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&display=swap"
        rel="stylesheet"
      />

      <div style={{ width: "100%", maxWidth: 420 }}>
        {/* LOGO */}
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 12,
            }}
          >
            <div
              style={{
                width: 5,
                height: 32,
                background: "#f87171",
                borderRadius: 2,
              }}
            />
            <span
              style={{
                fontSize: 24,
                fontWeight: 700,
                color: C.text,
                letterSpacing: "0.02em",
              }}
            >
              QuotaFlow
            </span>
          </div>
          <div style={{ fontSize: 13, color: C.muted }}>
            Gestão inteligente de suprimentos
          </div>
        </div>

        {/* CARD DE LOGIN */}
        <div style={{ ...s.card, padding: "32px 28px", marginBottom: 16 }}>
          <div
            style={{
              fontSize: 16,
              fontWeight: 700,
              color: C.text,
              marginBottom: 24,
            }}
          >
            Entrar na sua conta
          </div>

          {/* 🔥 TOGGLE COMPRADOR / FORNECEDOR */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
            <button
              type="button"
              onClick={() => setIsFornecedor(false)}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: 6,
                background: !isFornecedor ? C.accent : 'transparent',
                border: `1px solid ${!isFornecedor ? C.accent : C.border}`,
                color: !isFornecedor ? '#fff' : C.muted,
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 600,
                fontFamily: 'inherit',
                transition: 'all .2s',
              }}
            >
              🏢 Sou Comprador
            </button>
            <button
              type="button"
              onClick={() => setIsFornecedor(true)}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: 6,
                background: isFornecedor ? C.accent : 'transparent',
                border: `1px solid ${isFornecedor ? C.accent : C.border}`,
                color: isFornecedor ? '#fff' : C.muted,
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 600,
                fontFamily: 'inherit',
                transition: 'all .2s',
              }}
            >
              🔗 Sou Fornecedor
            </button>
          </div>

          <form onSubmit={entrar}>
            {/* CAMPO EMAIL */}
            <div style={{ marginBottom: 14 }}>
              <label style={s.label}>E-MAIL</label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErro("");
                }}
                onKeyDown={(e) => e.key === "Enter" && entrar()}
                placeholder="seu@email.com"
                style={s.input}
                disabled={loading}
              />
            </div>

            {/* CAMPO SENHA */}
            <div style={{ marginBottom: 20 }}>
              <label style={s.label}>SENHA</label>
              <div style={{ position: "relative" }}>
                <input
                  type={showSenha ? "text" : "password"}
                  value={senha}
                  onChange={(e) => {
                    setSenha(e.target.value);
                    setErro("");
                  }}
                  onKeyDown={(e) => e.key === "Enter" && entrar()}
                  placeholder="••••••••"
                  style={{ ...s.input, paddingRight: 44 }}
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowSenha((v) => !v)}
                  style={{
                    position: "absolute",
                    right: 10,
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "transparent",
                    border: "none",
                    color: C.muted,
                    cursor: "pointer",
                    fontSize: 16,
                    padding: 0,
                  }}
                >
                  {showSenha ? "🙈" : "👁"}
                </button>
              </div>
            </div>

            {/* MENSAGEM DE ERRO */}
            {erro && (
              <div
                style={{
                  background: "#ef444422",
                  border: `1px solid #ef444444`,
                  borderRadius: 7,
                  padding: "10px 14px",
                  marginBottom: 16,
                  fontSize: 12,
                  color: "#ef4444",
                }}
              >
                ⚠️ {erro}
              </div>
            )}

            {/* BOTÃO ENTRAR */}
            <button
              type="submit"
              disabled={!email || !senha || loading}
              style={{
                ...s.btn(email && senha && !loading),
                width: "100%",
                padding: 13,
                fontSize: 15,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
              }}
            >
              {loading ? (
                <>
                  <span
                    style={{
                      animation: "spin 0.8s linear infinite",
                      display: "inline-block",
                    }}
                  >
                    ⟳
                  </span>
                  Verificando...
                </>
              ) : (
                <>
                  {isFornecedor ? '🔗 Entrar como Fornecedor' : '→ Entrar'}
                </>
              )}
            </button>

            {/* M4.6: link "esqueci minha senha" */}
            <div style={{ marginTop: 14, textAlign: 'center' }}>
              <button
                type="button"
                onClick={() => onNavegarPara && onNavegarPara('esqueci-senha')}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: C.accent,
                  fontSize: 12,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  textDecoration: 'underline',
                  padding: 0,
                }}
              >
                Esqueci minha senha
              </button>
            </div>

            {/* Etapa 11a: criar conta (transportadora ou fornecedor) */}
            <div style={{ marginTop: 18, paddingTop: 16, borderTop: `1px solid ${C.border}`, textAlign: 'center', fontSize: 13, color: C.muted }}>
              {isFornecedor ? 'Sua empresa ainda não está no portal?' : 'Ainda não tem conta?'}{' '}
              <button
                type="button"
                onClick={irParaCriarConta}
                style={{ background: 'transparent', border: 'none', color: C.accent, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', padding: 0 }}
              >
                {isFornecedor ? 'Cadastrar minha empresa' : 'Criar conta — 15 dias grátis'}
              </button>
            </div>

            {/* L1: ⚖ termos e privacidade sempre à mão */}
            <div style={{ marginTop: 12, textAlign: 'center', fontSize: 11.5, color: C.muted }}>
              <a href="#termos" style={{ color: C.muted }}>Termos de Uso</a> · <a href="#privacidade" style={{ color: C.muted }}>Política de Privacidade</a>
            </div>
            <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
          </form>
        </div>

        {/* CREDENCIAIS DE DEMONSTRAÇÃO — só no ambiente local (npm run dev).
            No build de produção o bloco inteiro some (import.meta.env.DEV = false). */}
        {import.meta.env.DEV && (
        <div style={{ ...s.card, padding: "16px 18px" }}>
          <div
            style={{
              fontSize: 10,
              color: C.muted,
              letterSpacing: "0.1em",
              marginBottom: 10,
            }}
          >
            🔐 CREDENCIAIS DE TESTE
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 6,
            }}
          >
            <button
              type="button"
              onClick={() =>
                preencherDemo("marcony@3fase.com.br", "sua_senha_aqui")
              }
              style={{
                background: C.bg,
                border: `1px solid ${C.border}`,
                borderRadius: 6,
                padding: "8px 10px",
                cursor: "pointer",
                textAlign: "left",
                fontFamily: "inherit",
                transition: "all .1s",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.borderColor = C.accent)
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.borderColor = C.border)
              }
            >
              <div style={{ fontSize: 12, fontWeight: 600, color: C.text }}>
                ⚙️ Admin
              </div>
              <div
                style={{
                  fontSize: 10,
                  color: C.muted,
                  marginTop: 2,
                  fontFamily: "'IBM Plex Mono',monospace",
                }}
              >
                marcony@3fase...
              </div>
            </button>

            <button
              type="button"
              onClick={() => preencherDemo("marconymonteiro@uol.com.br", "123456")}
              style={{
                background: C.bg,
                border: `1px solid ${C.border}`,
                borderRadius: 6,
                padding: "8px 10px",
                cursor: "pointer",
                textAlign: "left",
                fontFamily: "inherit",
                transition: "all .1s",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.borderColor = C.accent)
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.borderColor = C.border)
              }
            >
              <div style={{ fontSize: 12, fontWeight: 600, color: C.text }}>
                📋 Teste
              </div>
              <div
                style={{
                  fontSize: 10,
                  color: C.muted,
                  marginTop: 2,
                  fontFamily: "'IBM Plex Mono',monospace",
                }}
              >
                marconymonteiro@uol.com.br
              </div>
            </button>
          </div>
          <div
            style={{
              fontSize: 10,
              color: C.muted,
              marginTop: 8,
              textAlign: "center",
            }}
          >
            Clique para preencher automaticamente
          </div>
        </div>
        )}
      </div>
    </div>
  );
}