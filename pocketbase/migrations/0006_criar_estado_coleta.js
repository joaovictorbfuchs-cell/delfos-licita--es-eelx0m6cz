migrate(
  (app) => {
    app.save(
      new Collection({
        name: 'estado_coleta',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: null,
        fields: [
          { name: 'chave', type: 'text', required: true },
          { name: 'valor', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_estado_chave ON estado_coleta (chave)'],
      }),
    )
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId('estado_coleta'))
  },
)
