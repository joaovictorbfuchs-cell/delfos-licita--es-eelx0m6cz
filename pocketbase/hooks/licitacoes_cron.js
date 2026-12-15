// Duas janelas por dia, de segunda a sexta: 7h e 15h.
// Antes rodava a cada 5 minutos e o PNCP respondia 429 (excesso de requisições),
// derrubando páginas inteiras. Duas janelas com vários blocos seguidos cobrem
// mais páginas com muito menos pressão sobre a API.
try {
  cronRemove('licitacoes_coleta')
} catch (err) {}

// O servidor roda em UTC (medido: new Date() devolve GMT+0000). Brasília é UTC-3,
// então 7h e 15h aqui são 10h e 18h no cron. O dia da semana é o mesmo.
cronAdd('licitacoes_coleta', '0 10,18 * * 1-5', () => {
  const base = ($secrets.get('SELF_URL') || '').replace(/\/+$/, '')
  const secret = $secrets.get('LICITA_CRON_SECRET') || ''
  if (!base || !secret) {
    $app.logger().error('coleta licitacoes: SELF_URL ou LICITA_CRON_SECRET ausente')
    return
  }

  // Cada bloco pega até 20 requisições. Até 10 blocos por janela, com pausa de
  // 40 s entre eles: mais páginas por dia e muito menos pressão que o de 5 min.
  let totalLidos = 0
  let totalNovos = 0
  let blocos = 0
  let virada = false
  // teto de 12 minutos: um cron que roda meia hora ocupa o pod e não termina
  const inicio = new Date().getTime()
  const TETO_MS = 12 * 60 * 1000
  for (let i = 0; i < 8; i++) {
    if (new Date().getTime() - inicio > TETO_MS) {
      $app.logger().info('coleta licitacoes: teto de tempo da janela atingido')
      break
    }
    try {
      const res = $http.send({
        url: base + '/backend/v1/licitacoes/coletar',
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Cron-Secret': secret },
        // 12 páginas a 3 s por chamada cabem em ~45 s; o prazo de 75 s dá folga
        // para a leitura e para uma espera curta de 429.
        body: JSON.stringify({ max_requisicoes: 12, prazo_ms: 75000 }),
        timeout: 150,
      })
      blocos++
      let corpo = res.json || {}
      if (typeof corpo === 'string') {
        try {
          corpo = JSON.parse(corpo)
        } catch (_) {
          corpo = {}
        }
      }
      const lidos = corpo.lidos || 0
      const novos = corpo.novos || 0
      totalLidos += lidos
      totalNovos += novos
      if (corpo.esgotado) virada = true
      $app
        .logger()
        .info(
          'coleta licitacoes bloco ' + (i + 1),
          'status',
          res.statusCode,
          'lidos',
          lidos,
          'novos',
          novos,
          'prog',
          JSON.stringify(corpo.progresso || {}).substring(0, 160),
        )
      // esgotou o dia? encerra a janela mais cedo
      if (corpo.esgotado) break
    } catch (err) {
      $app.logger().error('coleta licitacoes bloco ' + (i + 1) + ' falhou', 'erro', String(err))
    }
    // uma volta completa em RS/SC/PR já foi lida nesta janela: para
    if (totalLidos > 0 && i > 0 && virada) break
    sleep(5000)
  }
  $app
    .logger()
    .info(
      'coleta licitacoes janela encerrada',
      'blocos',
      blocos,
      'lidos',
      totalLidos,
      'novos',
      totalNovos,
    )

  // Depois de coletar, confere se há algo que mereça aviso por e-mail.
  try {
    const av = $http.send({
      url: base + '/backend/v1/licitacoes/alertar',
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Cron-Secret': secret },
      body: '{}',
      timeout: 60,
    })
    const txt = String(av.body || '')
    if (txt.indexOf('"enviado":true') >= 0) {
      $app.logger().info('alerta licitacoes enviado', 'corpo', txt.substring(0, 200))
    }
  } catch (err) {
    $app.logger().error('alerta licitacoes falhou', 'erro', String(err))
  }
})
