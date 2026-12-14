// Situação do usuário: o campo "ativo" precisa existir para o app poder barrar
// quem foi desligado, e "papel" separa administrador de operador.
// O primeiro usuário (o João) vira administrador e ativo.
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('users')
    if (!col.fields.getByName('papel')) {
      col.fields.add(
        new SelectField({ name: 'papel', values: ['admin', 'operador'], maxSelect: 1 }),
      )
    }
    if (!col.fields.getByName('ativo')) {
      col.fields.add(new BoolField({ name: 'ativo' }))
    }
    app.save(col)

    // quem já existe: administrador e ativo
    const usuarios = app.findRecordsByFilter('users', '', 'created', 100, 0)
    for (let i = 0; i < usuarios.length; i++) {
      const u = usuarios[i]
      if (!u.getString('papel')) u.set('papel', i === 0 ? 'admin' : 'operador')
      u.set('ativo', true)
      u.set('alertar_email', true)
      app.save(u)
    }
  },
  (app) => {
    const col = app.findCollectionByNameOrId('users')
    col.fields.removeByName('papel')
    col.fields.removeByName('ativo')
    app.save(col)
  },
)
