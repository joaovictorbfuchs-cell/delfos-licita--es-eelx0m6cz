migrate(
  (app) => {
    app.save(
      new Collection({
        name: 'fontes',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: null,
        fields: [
          { name: 'nome', type: 'text', required: true },
          { name: 'chave', type: 'text', required: true },
          {
            name: 'tipo',
            type: 'select',
            values: ['pncp', 'comprasgov', 'portal', 'diario', 'tribunal'],
            maxSelect: 1,
          },
          { name: 'url', type: 'url' },
          { name: 'cobertura', type: 'text' },
          { name: 'ativa', type: 'bool' },
          {
            name: 'status',
            type: 'select',
            values: ['ok', 'parcial', 'bloqueado', 'pendente'],
            maxSelect: 1,
          },
          { name: 'observacao', type: 'text' },
          { name: 'ultima_coleta', type: 'date' },
          { name: 'total_editais', type: 'number', onlyInt: true },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_fontes_chave ON fontes (chave)'],
      }),
    )

    app.save(
      new Collection({
        name: 'perfis_busca',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          { name: 'nome', type: 'text', required: true },
          { name: 'palavras_chave', type: 'text', required: true },
          { name: 'palavras_excluir', type: 'text' },
          { name: 'ufs', type: 'text' },
          { name: 'modalidades', type: 'text' },
          { name: 'valor_min', type: 'number' },
          { name: 'valor_max', type: 'number' },
          { name: 'dias_retrospectiva', type: 'number', onlyInt: true },
          { name: 'ativo', type: 'bool' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      }),
    )

    app.save(
      new Collection({
        name: 'execucoes_coleta',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: null,
        updateRule: null,
        deleteRule: null,
        fields: [
          { name: 'inicio', type: 'date' },
          { name: 'fim', type: 'date' },
          {
            name: 'status',
            type: 'select',
            values: ['rodando', 'ok', 'parcial', 'erro'],
            maxSelect: 1,
          },
          { name: 'modo', type: 'text' },
          { name: 'requisicoes', type: 'number', onlyInt: true },
          { name: 'encontrados', type: 'number', onlyInt: true },
          { name: 'novos', type: 'number', onlyInt: true },
          { name: 'aderentes', type: 'number', onlyInt: true },
          { name: 'atualizados', type: 'number', onlyInt: true },
          { name: 'erro', type: 'text' },
          { name: 'detalhe', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE INDEX idx_exec_inicio ON execucoes_coleta (inicio DESC)'],
      }),
    )
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId('execucoes_coleta'))
    app.delete(app.findCollectionByNameOrId('perfis_busca'))
    app.delete(app.findCollectionByNameOrId('fontes'))
  },
)
