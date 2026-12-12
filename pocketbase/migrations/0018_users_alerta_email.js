// Marca no cadastro quem quer receber o aviso por e-mail de editais novos.
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('users')
    if (!col.fields.getByName('alertar_email')) {
      col.fields.add(new BoolField({ name: 'alertar_email' }))
    }
    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('users')
    col.fields.removeByName('alertar_email')
    app.save(col)
  },
)
