// Fase 2: com login, as coleções fecham para quem não está autenticado.
// O cadastro de usuário é liberado na API (createRule vazio) porque a rota de
// primeiro acesso é quem decide se pode criar — e só deixa enquanto não houver
// nenhum usuário.
migrate(
  (app) => {
    const fecha = (nome, escrita) => {
      const col = app.findCollectionByNameOrId(nome)
      col.listRule = "@request.auth.id != ''"
      col.viewRule = "@request.auth.id != ''"
      col.createRule = escrita ? "@request.auth.id != ''" : null
      col.updateRule = escrita ? "@request.auth.id != ''" : null
      col.deleteRule = null
      app.save(col)
    }
    fecha('editais', true)
    fecha('perfis_busca', true)
    fecha('fontes', false)
    fecha('execucoes_coleta', false)
    fecha('estado_coleta', false)

    const users = app.findCollectionByNameOrId('_pb_users_auth_')
    users.createRule = ''
    users.listRule = "@request.auth.id != ''"
    users.viewRule = "@request.auth.id != ''"
    users.updateRule = "@request.auth.id != ''"
    users.deleteRule = null
    app.save(users)
  },
  (app) => {
    const abre = (nome) => {
      const col = app.findCollectionByNameOrId(nome)
      col.listRule = ''
      col.viewRule = ''
      col.createRule = ''
      col.updateRule = ''
      app.save(col)
    }
    abre('editais')
    abre('perfis_busca')
    abre('fontes')
    abre('execucoes_coleta')
    abre('estado_coleta')
  },
)
