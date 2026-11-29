# Entrega Q26 — ⭐ NPS automático como opção da empresa

**DEPLOY:** rodar a migration **139_nps_envio_automatico.sql** no Supabase → deploy do backend (Render) e do frontend.

- Em ⭐ NPS → ⚙ Configurações há um toggle "Enviar a pesquisa sozinha quando o pedido fica Concluído". Vem desligado e só admin ou gestor muda.
- Desligado, a pesquisa só sai quando alguém envia manualmente.
- O roteiro de Bem-vindo pede para decidir sobre o envio automático quando o pacote NPS está ligado.
- ⚠️ Depois da migration, nenhuma empresa envia pesquisa sozinha até ligar o toggle. Quem usava o envio automático precisa ligá-lo.
- Conferência: `node verificar-entrega.js` → ✓ 507 arquivos.
