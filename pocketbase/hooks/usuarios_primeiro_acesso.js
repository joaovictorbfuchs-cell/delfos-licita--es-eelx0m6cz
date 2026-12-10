// Primeiro acesso: só existe enquanto o app não tem nenhum usuário.
// Depois disso o cadastro público fica fechado e só um usuário logado entra.
onRecordCreateRequest((e) => {
  const existentes = $app.countRecords('_pb_users_auth_')
  const liberado = e.request.header.get('X-Primeiro-Acesso') || ''
  if (existentes > 0 && liberado !== ($secrets.get('LICITA_CRON_SECRET') || '-')) {
    return e.forbiddenError('O cadastro está fechado. Peça acesso ao administrador.')
  }
  return e.next()
}, 'users')
