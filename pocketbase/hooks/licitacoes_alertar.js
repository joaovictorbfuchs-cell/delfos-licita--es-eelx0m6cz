// versao 2
// Alerta por e-mail: o app não descobre edital sozinho para o João saber.
// Roda junto com a coleta (a cada 5 min) mas só manda e-mail quando há algo
// novo e com prazo curto, no máximo 1 vez por dia.
routerAdd('POST', '/backend/v1/licitacoes/alertar', (e) => {
  const secret = (e.requestInfo().headers['x-cron-secret'] || []).join('')
  const esperado = $secrets.get('LICITA_CRON_SECRET')
  if (!esperado || secret !== esperado) {
    return e.json(401, { ok: false, erro: 'segredo invalido' })
  }

  const agora = new Date()
  const iso = (d) =>
    d.getUTCFullYear() +
    '-' +
    String(d.getUTCMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getUTCDate()).padStart(2, '0') +
    ' ' +
    String(d.getUTCHours()).padStart(2, '0') +
    ':' +
    String(d.getUTCMinutes()).padStart(2, '0') +
    ':' +
    String(d.getUTCSeconds()).padStart(2, '0') +
    '.000Z'
  const mais = (d) => iso(new Date(agora.getTime() + d * 86400000))
  const menos = (h) => iso(new Date(agora.getTime() - h * 3600000))

  // um e-mail por dia, no máximo
  let ultimo = ''
  try {
    const r = $app.findFirstRecordByData('estado_coleta', 'chave', 'ultimo_alerta')
    ultimo = r.getString('valor') || ''
  } catch (err) {}
  if (ultimo && new Date(ultimo).getTime() > agora.getTime() - 20 * 3600000) {
    return e.json(200, { ok: true, enviado: false, motivo: 'ja avisou hoje' })
  }

  function buscar(filtro, sort, limite) {
    try {
      return $app.findRecordsByFilter('editais', filtro, sort, limite || 10, 0)
    } catch (err) {
      return []
    }
  }

  const novos = buscar("status = 'novo' && created >= '" + menos(24) + "'", '-created', 15)
  const vencendo = buscar(
    "status != 'descartado' && status != 'encerrado' && data_abertura >= '" +
      iso(agora) +
      "' && data_abertura <= '" +
      mais(3) +
      "'",
    'data_abertura',
    15,
  )

  if (novos.length === 0 && vencendo.length === 0) {
    return e.json(200, { ok: true, enviado: false, motivo: 'nada novo' })
  }

  function linha(r) {
    const dt = r.getString('data_abertura')
    const quando = dt ? dt.substring(8, 10) + '/' + dt.substring(5, 7) : 'sem data'
    const valor = r.getFloat('valor_estimado')
    let v = 'valor nao informado'
    if (valor) {
      v = 'R$ ' + String(Math.round(valor)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
    }
    const loc =
      r.getString('uf') + (r.getString('municipio') ? ' · ' + r.getString('municipio') : '')
    return (
      '<tr><td style="padding:8px 10px;border-bottom:1px solid #e5e7eb">' +
      '<div style="font-weight:600;color:#0f172a">' +
      (r.getString('orgao') || '') +
      '</div>' +
      '<div style="color:#475569;font-size:13px">' +
      (r.getString('objeto') || '').substring(0, 170) +
      '</div>' +
      '<div style="color:#64748b;font-size:12px;margin-top:4px">' +
      loc +
      ' · abertura ' +
      quando +
      ' · ' +
      v +
      '</div></td></tr>'
    )
  }

  let html =
    '<div style="font-family:system-ui,-apple-system,sans-serif;max-width:640px">' +
    '<h2 style="color:#0f172a;font-size:18px;margin:0 0 4px">Delfos Licitações — o que merece atenção</h2>' +
    '<p style="color:#64748b;font-size:13px;margin:0 0 16px">' +
    agora.getUTCDate() +
    '/' +
    (agora.getUTCMonth() + 1) +
    ' · varredura automática (RS, SC e PR)</p>'

  if (vencendo.length) {
    html +=
      '<h3 style="color:#b91c1c;font-size:14px;margin:16px 0 6px">Vencem em até 3 dias (' +
      vencendo.length +
      ')</h3><table style="width:100%;border-collapse:collapse">' +
      vencendo.map(linha).join('') +
      '</table>'
  }
  if (novos.length) {
    html +=
      '<h3 style="color:#065f46;font-size:14px;margin:16px 0 6px">Chegaram nas últimas 24h (' +
      novos.length +
      ')</h3><table style="width:100%;border-collapse:collapse">' +
      novos.map(linha).join('') +
      '</table>'
  }

  html +=
    '<p style="margin:20px 0 0"><a href="' +
    ($secrets.get('SELF_URL') || '') +
    '" style="background:#0f172a;color:#fff;padding:9px 16px;border-radius:6px;text-decoration:none;font-size:13px">Abrir a triagem</a></p>' +
    '<p style="color:#94a3b8;font-size:11px;margin-top:18px">Aviso automático do Delfos Licitações. Um por dia, no máximo.</p></div>'

  const assunto = 'Licitações: ' + vencendo.length + ' vencendo e ' + novos.length + ' novos'

  const meta = $app.settings().meta
  let enviados = 0
  let falhas = 0
  let ultimoErro = ''
  let semUsuario = false
  try {
    const usuarios = $app.findRecordsByFilter('users', 'alertar_email = true', '', 20, 0)
    if (usuarios.length === 0) semUsuario = true
    for (let i = 0; i < usuarios.length; i++) {
      const email = usuarios[i].getString('email')
      if (!email) continue
      try {
        const msg = new MailerMessage({
          from: { address: meta.senderAddress, name: meta.senderName },
          to: [{ address: email }],
          subject: assunto,
          html: html,
        })
        $app.newMailClient().send(msg)
        enviados++
      } catch (err) {
        falhas++
        ultimoErro = String(err).substring(0, 160)
      }
    }
  } catch (err) {
    falhas++
    ultimoErro = String(err).substring(0, 160)
  }

  if (enviados > 0) {
    try {
      const col = $app.findCollectionByNameOrId('estado_coleta')
      let r
      try {
        r = $app.findFirstRecordByData('estado_coleta', 'chave', 'ultimo_alerta')
      } catch (err) {
        r = new Record(col)
        r.set('chave', 'ultimo_alerta')
      }
      r.set('valor', iso(agora))
      $app.save(r)
    } catch (err) {}
  }

  return e.json(200, {
    ok: true,
    enviado: enviados > 0,
    enviados: enviados,
    falhas: falhas,
    erro: ultimoErro,
    sem_usuario_ativado: semUsuario,
    novos: novos.length,
    vencendo: vencendo.length,
  })
})
