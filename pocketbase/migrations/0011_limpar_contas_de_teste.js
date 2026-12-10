// Limpa as contas criadas em teste (eu mesmo criei por curl/browser) para o
// João fazer o primeiro acesso dele.
migrate(
  (app) => {
    const alvos = [
      'joao@delfosengenharia.com.br',
      'teste.login@delfos.eng.br',
      'teste2@delfos.eng.br',
    ]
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
