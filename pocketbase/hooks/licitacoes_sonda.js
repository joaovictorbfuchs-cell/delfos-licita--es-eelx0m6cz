// Sonda: existe só para provar se um arquivo de hook novo é carregado no pod.
routerAdd('GET', '/backend/v1/licitacoes/sonda', (e) => {
  return e.json(200, { ok: true, sonda: 'viva', hora: new Date().toISOString() })
})
