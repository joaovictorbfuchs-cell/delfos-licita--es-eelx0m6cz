// versao 2
// GET /backend/v1/licitacoes/avisos — o que merece atenção agora.
// A varredura roda a cada 5 minutos; sem isto o João só descobre abrindo a tela.
routerAdd('GET', '/backend/v1/licitacoes/avisos', (e) => {
  const auth = e.auth
  if (!auth || !auth.id) return e.json(401, { ok: false, erro: 'nao autorizado' })

  const agora = new Date()
  const iso = (d) => d.toISOString().replace('T', ' ').replace('Z', 'Z')
  const mais = (dias) => iso(new Date(agora.getTime() + dias * 86400000))
  const menos = (horas) => iso(new Date(agora.getTime() - horas * 3600000))

  function buscar(filtro, sort, limite) {
    try {
      return $app.findRecordsByFilter('editais', filtro, sort, limite || 10, 0)
    } catch (err) {
      return []
    }
  }

  function resumir(r) {
    return {
      id: r.id,
      orgao: r.getString('orgao'),
      objeto: (r.getString('objeto') || '').substring(0, 160),
      uf: r.getString('uf'),
      municipio: r.getString('municipio'),
      valor: r.getFloat('valor_estimado') || 0,
      data_abertura: r.getString('data_abertura'),
      link: r.getString('link_origem') || r.getString('link_processo'),
      descricao_filtro: r.getString('descricao_filtro'),
    }
  }

  // 1. Chegaram nas últimas 24h e ainda não foram vistos.
  const novos = buscar("status = 'novo' && created >= '" + menos(24) + "'", '-created', 20).map(
    resumir,
  )

  // 2. Vencem em até 3 dias: é agora ou nunca.
  const vencendo = buscar(
    "status != 'descartado' && status != 'encerrado' && data_abertura >= '" +
      iso(agora) +
      "' && data_abertura <= '" +
      mais(3) +
      "'",
    'data_abertura',
    20,
  ).map(resumir)

  // 3. Chamadas públicas (PEE) encerrando em até 21 dias.
  let chamadas = []
  try {
    chamadas = $app
      .findRecordsByFilter(
        'oportunidades',
        "status = 'aberta' && data_encerramento >= '" +
          iso(agora) +
          "' && data_encerramento <= '" +
          mais(21) +
          "'",
        'data_encerramento',
        10,
        0,
      )
      .map((r) => ({
        id: r.id,
        titulo: r.getString('titulo'),
        ufs: r.getString('ufs'),
        valor: r.getFloat('valor_disponivel') || 0,
        data_encerramento: r.getString('data_encerramento'),
        link: r.getString('link_edital') || r.getString('link'),
      }))
  } catch (err) {}

  const total = novos.length + vencendo.length + chamadas.length
  return e.json(200, {
    ok: true,
    total: total,
    novos: novos,
    vencendo: vencendo,
    chamadas: chamadas,
    verificado_em: iso(agora),
  })
})
