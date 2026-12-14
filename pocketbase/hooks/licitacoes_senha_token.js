// POST /backend/v1/licitacoes/senha-token — gera um token de redefinição e
// devolve o link montado, para conferir que o endereço abre a página certa.
// Só administrador: um token é credencial, não pode sair para qualquer sessão.
routerAdd('POST', '/backend/v1/licitacoes/senha-token', (e) => {
  const auth = e.auth
  if (!auth || !auth.id) return e.json(401, { ok: false, erro: 'nao autorizado' })
  if (auth.getString('papel') !== 'admin') {
    return e.json(403, { ok: false, erro: 'Apenas administradores.' })
  }

  const corpo = e.requestInfo().body || {}
  const email = String(corpo.email || '')
    .trim()
    .toLowerCase()
  if (!email) return e.json(400, { ok: false, erro: 'Informe o e-mail.' })

  let u = null
  try {
    u = $app.findAuthRecordByEmail('users', email)
  } catch (err) {
    return e.json(404, { ok: false, erro: 'E-mail sem conta.' })
  }

  try {
    const token = u.newPasswordResetToken()
    const site = ($secrets.get('SITE_URL') || '').replace(/\/+$/, '')
    return e.json(200, {
      ok: true,
      token: token,
      email: email,
      site: site,
      link_plataforma: site + '/reset-password?token=' + token,
    })
  } catch (err) {
    return e.json(500, { ok: false, erro: String(err).substring(0, 160) })
  }
})
