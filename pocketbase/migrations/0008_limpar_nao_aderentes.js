// Limpeza única: a primeira varredura gravou todo edital lido; o radar só
// precisa guardar o que passou pelo filtro de interesse.
migrate(
  (app) => {
    app.db().newQuery('DELETE FROM editais WHERE aderente = false').execute()
  },
  (app) => {},
)
