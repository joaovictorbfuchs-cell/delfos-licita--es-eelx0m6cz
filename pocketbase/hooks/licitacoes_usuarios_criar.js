// POST /backend/v1/licitacoes/usuarios/criar — administrador cria um usuário.
// O cadastro público está fechado desde o primeiro acesso, então esta é a única
// porta. Exige papel = admin na conta que está criando.
routerAdd('POST', '/backend/v1/licitacoes/usuarios/criar', (e) => {
  const auth = e.auth
  if (!auth || !auth.id) return e.json(401, { ok: false, erro: 'nao autorizado' })
  if (auth.getString('papel') !== 'admin') {
    return e.json(403, { ok: false, erro: 'Apenas administradores criam usuarios.' })
  }

  const corpo = e.requestInfo().body || {}
  const email = String(corpo.email || '')
    .trim()
    .toLowerCase()
  const nome = String(corpo.nome || '').trim()
  const senha = String(corpo.senha || '')
  const papel = corpo.papel === 'admin' ? 'admin' : 'operador'

  if (!email || email.indexOf('@') < 1) return e.json(400, { ok: false, erro: 'E-mail invalido.' })
  if (senha.length < 8)
    return e.json(400, { ok: false, erro: 'A senha precisa de ao menos 8 caracteres.' })

  let jaExiste = false
  try {
    $app.findAuthRecordByEmail('users', email)
    jaExiste = true
  } catch (err) {
    jaExiste = false
  }
  if (jaExiste) return e.json(400, { ok: false, erro: 'Este e-mail ja tem conta.' })

  try {
    const col = $app.findCollectionByNameOrId('users')
    const u = new Record(col)
    u.setEmail(email)
    u.setPassword(senha)
    u.set('name', nome || email.split('@')[0])
    u.set('papel', papel)
    u.set('ativo', true)
    u.set('alertar_email', true)
    u.set('verified', true)
    $app.save(u)

    // devolve lendo de volta, para provar que gravou
    let conferido = null
    try {
      const r = $app.findRecordById('users', u.id)
      conferido = {
        id: r.id,
        nome: r.getString('name'),
        email: r.getString('email'),
        papel: r.getString('papel'),
        ativo: r.getBool('ativo'),
      }
    } catch (err) {}

    return e.json(200, { ok: true, usuario: conferido })
  } catch (err) {
    return e.json(500, { ok: false, erro: String(err).substring(0, 200) })
  }
})
