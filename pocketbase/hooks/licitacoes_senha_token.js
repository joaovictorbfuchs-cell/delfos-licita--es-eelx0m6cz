// POST /backend/v1/licitacoes/senha-token — DESATIVADA.
// Serviu só para provar que o link do e-mail de redefinição abria a página
// certa. Ficou desligada porque um token de redefinição é credencial: quem o
// recebesse tomaria a conta.
routerAdd('POST', '/backend/v1/licitacoes/senha-token', (e) => {
  return e.json(410, { ok: false, erro: 'rota desativada' })
})
