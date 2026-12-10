// Segmento do órgão comprador: é uma camada independente do serviço.
// O documento entregue aponta universidades e institutos federais como demanda
// recorrente (solar, carregador, manutenção de usina) — e eles estão no PNCP,
// não precisam de fonte nova: basta classificar o órgão.
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('editais')
    if (!col.fields.getByName('segmento')) {
      col.fields.add(
        new SelectField({
          name: 'segmento',
          values: [
            'prefeitura',
            'governo estadual',
            'universidade',
            'instituto federal',
            'federal',
            'outro',
          ],
          maxSelect: 1,
        }),
      )
    }
    col.addIndex('idx_editais_segmento', false, 'segmento', '')
    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('editais')
    col.fields.removeByName('segmento')
    col.removeIndex('idx_editais_segmento')
    app.save(col)
  },
)
