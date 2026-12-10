// Primeiro acesso: o cadastro público pela API só existe enquanto o app não tem
// nenhum usuário. Depois disso, qualquer nova conta precisa ser criada por quem
// já está logado (ou pelo painel do Skip).
onRecordCreateRequest((e) => {
  const existentes = $app.countRecords('_pb_users_auth_')
  if (existentes > 0) {
    return e.forbiddenError('O cadastro está fechado. Peça acesso ao administrador.')
  }
  return e.next()
}, 'users')
