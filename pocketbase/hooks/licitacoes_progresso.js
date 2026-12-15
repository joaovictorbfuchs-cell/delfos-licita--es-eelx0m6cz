// GET /backend/v1/licitacoes/progresso — quanto falta para a varredura fechar a
// volta completa, para a tela poder mostrar em vez de esconder.
// Também devolve a contagem por UF e o resumo das últimas execuções, para a
// conferência da janela poder ser feita sem sessão de usuário.
routerAdd('GET', '/backend/v1/licitacoes/progresso', (e) => {
  let estados = { fed: {}, prop: {}, ciclo: 0 }
  try {
    const r = $app.findFirstRecordByData('estado_coleta', 'chave', 'cursor_v3')
    estados = JSON.parse(r.getString('valor') || '{}')
  } catch (_) {}
  const prop = estados.prop || {}
  const fed = estados.fed || {}

  // contagem por UF (o radar inteiro, como o usuário vê)
  const por_uf = {}
  try {
    const todos = $app.findRecordsByFilter('editais', '', '', 0, 0)
    for (let i = 0; i < todos.length; i++) {
      const u = todos[i].getString('uf') || '—'
      por_uf[u] = (por_uf[u] || 0) + 1
    }
  } catch (_) {}

  // últimas execuções: o que cada bloco leu e quais erros apareceram
  const ultimas = []
  try {
    const ex = $app.findRecordsByFilter('execucoes_coleta', '', '-inicio', 15, 0)
    for (let i = 0; i < ex.length; i++) {
      ultimas.push({
        inicio: ex[i].getString('inicio'),
        fim: ex[i].getString('fim'),
        status: ex[i].getString('status'),
        requisicoes: ex[i].getInt('requisicoes'),
        lidos: ex[i].getInt('encontrados'),
        novos: ex[i].getInt('novos'),
        detalhe: ex[i].getString('detalhe'),
        erro: ex[i].getString('erro'),
      })
    }
  } catch (_) {}

  return e.json(200, {
    uf: prop.uf,
    pagina: prop.p || 1,
    total_paginas: prop.totais || 0,
    faltam_paginas: prop.faltam || 0,
    voltas: estados.ciclo || 0,
    federal_pagina: fed.p || 1,
    editais: $app.countRecords('editais'),
    por_uf: por_uf,
    ultimas: ultimas,
  })
})
