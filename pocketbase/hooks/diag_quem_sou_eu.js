// Rota de diagnóstico removida em 16/12/2026. Mantida apenas como tombstone
// para que o backend substitua a versão antiga que ficou em memória.
routerAdd('GET', '/backend/v1/diag/quem-sou-eu', (e) =>
  e.notFoundError('Rota de diagnóstico removida.'),
)
