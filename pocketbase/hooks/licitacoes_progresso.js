// GET /backend/v1/licitacoes/progresso — quanto falta para a varredura fechar a
// volta completa, para a tela poder mostrar em vez de esconder.
routerAdd('GET', '/backend/v1/licitacoes/progresso', (e) => {
  let estados = { fed: {}, prop: {}, ciclo: 0 }
  try {
    const r = $app.findFirstRecordByData('estado_coleta', 'chave', 'cursor_v3')
    estados = JSON.parse(r.getString('valor') || '{}')
  } catch (_) {}
  const prop = estados.prop || {}
  const fed = estados.fed || {}
  return e.json(200, {
    uf: prop.uf,
    pagina: prop.p || 1,
    total_paginas: prop.totais || 0,
    faltam_paginas: prop.faltam || 0,
    voltas: estados.ciclo || 0,
    federal_pagina: fed.p || 1,
    editais: $app.countRecords('editais'),
    hora_local: String(new Date()),
    fuso: new Date().getTimezoneOffset(),
  })
})
