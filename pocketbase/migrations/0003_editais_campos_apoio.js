migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('editais')
    if (!col.fields.getByName('descricao_filtro')) {
      col.fields.add(new TextField({ name: 'descricao_filtro' }))
    }
    if (!col.fields.getByName('itens_resumo')) {
      col.fields.add(new TextField({ name: 'itens_resumo' }))
    }
    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('editais')
    col.fields.removeByName('descricao_filtro')
    col.fields.removeByName('itens_resumo')
    app.save(col)
  },
)
