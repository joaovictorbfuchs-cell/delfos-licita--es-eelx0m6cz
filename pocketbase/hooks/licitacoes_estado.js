// GET /backend/v1/licitacoes/estado — diz se o app ainda está no primeiro acesso
// (nenhum usuário criado). Público de propósito: é o que a tela de login precisa
// saber antes de qualquer sessão existir.
routerAdd('GET', '/backend/v1/licitacoes/estado', (e) => {
  let usuarios = 0
  try {
    usuarios = $app.countRecords('_pb_users_auth_')
  } catch (_) {}
  return e.json(200, {
    primeiroAcesso: usuarios === 0,
    usuarios: usuarios,
  })
})
