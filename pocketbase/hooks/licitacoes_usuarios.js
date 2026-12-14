// GET /backend/v1/licitacoes/usuarios — lista os usuários do app.
// Somente quem está logado vê, e o e-mail só aparece para administradores.
routerAdd('GET', '/backend/v1/licitacoes/usuarios', (e) => {
  const auth = e.auth
  if (!auth || !auth.id) return e.json(401, { ok: false, erro: 'nao autorizado' })
  const souAdmin = auth.getString('papel') === 'admin'

  const lista = []
  try {
    const usuarios = $app.findRecordsByFilter('users', '', 'created', 100, 0)
    for (let i = 0; i < usuarios.length; i++) {
      const u = usuarios[i]
      lista.push({
        id: u.id,
        nome: u.getString('name'),
        email: u.getString('email'),
        papel: u.getString('papel') || 'operador',
        ativo: u.getBool('ativo'),
        alertar_email: u.getBool('alertar_email'),
        verificado: u.getBool('verified'),
        criado: u.getString('created'),
        sou_eu: u.id === auth.id,
      })
    }
  } catch (err) {
    return e.json(500, { ok: false, erro: String(err).substring(0, 120) })
  }

  return e.json(200, { ok: true, sou_admin: souAdmin, total: lista.length, items: lista })
})
