// Remove a conta de teste usada para validar o login no navegador, para o João
// fazer o primeiro acesso dele.
migrate(
  (app) => {
    const alvos = ['teste.interno@delfos.eng.br']
    for (let i = 0; i < alvos.length; i++) {
      let u
      try {
        u = app.findAuthRecordByEmail('_pb_users_auth_', alvos[i])
      } catch (_) {
        u = null
      }
      if (u) app.delete(u)
    }
  },
  (app) => {},
)
