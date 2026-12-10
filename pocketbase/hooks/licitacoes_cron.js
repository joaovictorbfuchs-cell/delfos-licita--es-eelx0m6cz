// Cron da varredura: chama a rota do coletor com prazo curto para não estourar o gateway.
cronAdd('licitacoes_coleta', '*/5 * * * *', () => {
  const base = ($secrets.get('SELF_URL') || '').replace(/\/+$/, '')
  const secret = $secrets.get('LICITA_CRON_SECRET') || ''
  if (!base || !secret) {
    $app.logger().error('coleta licitacoes: SELF_URL ou LICITA_CRON_SECRET ausente')
    return
  }
  try {
    const res = $http.send({
      url: base + '/backend/v1/licitacoes/coletar',
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Cron-Secret': secret },
      body: JSON.stringify({ max_requisicoes: 12, prazo_ms: 30000 }),
      timeout: 90,
    })
    $app
      .logger()
      .info(
        'coleta licitacoes',
        'status',
        res.statusCode,
        'corpo',
        String(res.body || '').substring(0, 300),
      )
  } catch (err) {
    $app.logger().error('coleta licitacoes falhou', 'erro', String(err))
  }
})
