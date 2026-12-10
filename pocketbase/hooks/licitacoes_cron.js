// Cron da coleta: chama a própria rota do coletor por HTTP, com o secret.
// Um worker em cada execução; o cursor da fila fica em estado_coleta.
cronAdd('licitacoes_pncp', '*/25 * * * *', () => {
  const base = ($secrets.get('SELF_URL') || '').replace(/\/+$/, '')
  const secret = $secrets.get('LICITA_CRON_SECRET') || ''
  if (!base || !secret) {
    $app.logger().error('coleta licitacoes sem SELF_URL/LICITA_CRON_SECRET')
    return
  }
  try {
    const res = $http.send({
      url: base + '/backend/v1/licitacoes/coletar',
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Cron-Secret': secret },
      body: JSON.stringify({ max_requisicoes: 10 }),
      timeout: 120,
    })
    $app
      .logger()
      .info(
        'coleta licitacoes',
        'status',
        res.statusCode,
        'corpo',
        String(res.body || '').substring(0, 400),
      )
  } catch (err) {
    $app.logger().error('coleta licitacoes falhou', 'erro', String(err))
  }
})
