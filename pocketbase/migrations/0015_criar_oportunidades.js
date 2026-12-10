// Chamadas públicas e programas de fomento: não são licitação e não estão no PNCP.
// Precisam de cadastro próprio, com prazo, porque é onde está o recurso que
// financia o projeto do cliente (PEE/ANEEL das distribuidoras).
migrate(
  (app) => {
    app.save(
      new Collection({
        name: 'oportunidades',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          { name: 'titulo', type: 'text', required: true },
          {
            name: 'tipo',
            type: 'select',
            values: ['pee', 'universidade', 'ppp', 'fomento', 'outro'],
            maxSelect: 1,
          },
          { name: 'promotor', type: 'text' },
          { name: 'abrangencia', type: 'text' },
          { name: 'ufs', type: 'text' },
          { name: 'valor_disponivel', type: 'number' },
          { name: 'o_que_financia', type: 'text' },
          { name: 'data_abertura', type: 'date' },
          { name: 'data_encerramento', type: 'date' },
          {
            name: 'status',
            type: 'select',
            values: ['aberta', 'encerrada', 'prevista', 'analisar'],
            maxSelect: 1,
          },
          { name: 'link', type: 'url' },
          { name: 'link_edital', type: 'url' },
          { name: 'observacao', type: 'text' },
          { name: 'verificado_em', type: 'date' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_oportunidades_titulo ON oportunidades (titulo)',
          'CREATE INDEX idx_oportunidades_status ON oportunidades (status, data_encerramento)',
        ],
      }),
    )
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId('oportunidades'))
  },
)
