// Tira da base o usuário de teste criado para validar o primeiro acesso.
migrate(
  (app) => {
    app
      .db()
      .newQuery("DELETE FROM _pb_users_auth_ WHERE email = 'teste.login@delfos.eng.br'")
      .execute()
  },
  (app) => {},
)
