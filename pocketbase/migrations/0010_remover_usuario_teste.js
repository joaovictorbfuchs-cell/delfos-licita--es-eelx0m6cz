// Tira da base o usuário de teste criado para validar o primeiro acesso.
migrate(
  (app) => {
    let usuario
    try {
      usuario = app.findAuthRecordByEmail('_pb_users_auth_', 'teste.login@delfos.eng.br')
    } catch (_) {
      return
    }
    if (usuario) app.delete(usuario)
  },
  (app) => {},
)
