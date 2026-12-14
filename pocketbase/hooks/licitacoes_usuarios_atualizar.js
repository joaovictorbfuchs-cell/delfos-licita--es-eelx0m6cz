// POST /backend/v1/licitacoes/usuarios/atualizar — administrador altera papel,
// ativo e alerta de um usuário, ou redefine a senha dele.
// O próprio usuário só pode mexer na própria senha (pelo perfil).
routerAdd('POST', '/backend/v1/licitacoes/usuarios/atualizar', (e) => {
  const auth = e.auth
  if (!auth || !auth.id) return e.json(401, { ok: false, erro: 'nao autorizado' })

  const corpo = e.requestInfo().body || {}
  const id = String(corpo.id || '')
  if (!id) return e.json(400, { ok: false, erro: 'Informe o usuario.' })

  const souAdmin = auth.getString('papel') === 'admin'
  const souEu = auth.id === id

  // ninguém além do admin mexe em outra conta
  if (!souAdmin && !souEu) {
    return e.json(403, { ok: false, erro: 'Sem permissao para alterar esta conta.' })
  }
  // só o admin muda papel e situação; ninguém rebaixa a si mesmo
  if (!souAdmin && (corpo.papel !== undefined || corpo.ativo !== undefined)) {
    return e.json(403, { ok: false, erro: 'Somente administradores alteram papel ou situacao.' })
  }
  // o admin não pode se rebaixar nem se desativar, para não travar o app
  if (souEu && souAdmin) {
    if (corpo.papel !== undefined && corpo.papel !== 'admin') {
      return e.json(400, { ok: false, erro: 'O administrador nao pode rebaixar a propria conta.' })
    }
    if (corpo.ativo === false) {
      return e.json(400, { ok: false, erro: 'O administrador nao pode desativar a propria conta.' })
    }
  }

  let u = null
  try {
    u = $app.findRecordById('users', id)
  } catch (err) {
    return e.json(404, { ok: false, erro: 'Usuario nao encontrado.' })
  }

  // Trocar a PRÓPRIA senha exige a senha atual: sem isso, alguém que pegasse a
  // sessão aberta trocaria a senha e tomaria a conta.
  if (souEu && corpo.senha !== undefined) {
    const atual = String(corpo.senha_atual || '')
    if (!atual) return e.json(400, { ok: false, erro: 'Informe a senha atual.' })
    let confere = false
    let motivo = ''
    try {
      // método do próprio registro (PocketBase v0.23+)
      confere = u.validatePassword(atual) === true
    } catch (err) {
      motivo = String(err).substring(0, 100)
      confere = false
    }
    if (!confere) {
      return e.json(403, { ok: false, erro: 'A senha atual nao confere.', detalhe: motivo })
    }
  }

  const senhaNova = corpo.senha !== undefined ? String(corpo.senha || '') : null
  if (senhaNova !== null) {
    if (senhaNova.length < 8) {
      return e.json(400, { ok: false, erro: 'A senha precisa de ao menos 8 caracteres.' })
    }
    // trocar a senha de OUTRA pessoa é ato de admin; a própria é livre
    if (!souEu && !souAdmin) {
      return e.json(403, { ok: false, erro: 'Sem permissao para trocar a senha desta conta.' })
    }
    u.setPassword(senhaNova)
  }
  if (corpo.nome !== undefined) u.set('name', String(corpo.nome || '').trim())
  if (corpo.alertar_email !== undefined) u.set('alertar_email', !!corpo.alertar_email)
  if (souAdmin && corpo.papel !== undefined)
    u.set('papel', corpo.papel === 'admin' ? 'admin' : 'operador')
  if (souAdmin && corpo.ativo !== undefined) u.set('ativo', !!corpo.ativo)

  try {
    $app.save(u)
  } catch (err) {
    return e.json(500, { ok: false, erro: String(err).substring(0, 200) })
  }

  // lê de volta: a resposta não é prova de que gravou
  let conferido = null
  try {
    const r = $app.findRecordById('users', id)
    conferido = {
      id: r.id,
      nome: r.getString('name'),
      email: r.getString('email'),
      papel: r.getString('papel'),
      ativo: r.getBool('ativo'),
      alertar_email: r.getBool('alertar_email'),
    }
  } catch (err) {}

  return e.json(200, { ok: true, senha_alterada: senhaNova !== null, usuario: conferido })
})
