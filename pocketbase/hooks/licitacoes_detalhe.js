// POST /backend/v1/licitacoes/{id}/detalhe — busca itens e arquivos do edital no PNCP.
routerAdd(
  'POST',
  '/backend/v1/licitacoes/{id}/detalhe',
  (e) => {
    const id = e.request.pathValue('id')
    let rec
    try {
      rec = $app.findRecordById('editais', id)
    } catch (_) {
      return e.json(404, { error: 'edital nao encontrado' })
    }
    const numero = rec.getString('numero_controle')
    const m = numero.match(/^(\d+)-(\d+)-(\d+)\/(\d+)$/)
    if (!m) return e.json(400, { error: 'numero de controle invalido: ' + numero })
    const cnpj = m[1]
    const sequencial = parseInt(m[3], 10)
    const ano = m[4]
    const base =
      'https://pncp.gov.br/api/pncp/v1/orgaos/' + cnpj + '/compras/' + ano + '/' + sequencial

    const pegar = (url) => {
      for (let i = 0; i < 3; i++) {
        try {
          const res = $http.send({
            url,
            method: 'GET',
            headers: { Accept: 'application/json' },
            timeout: 45,
          })
          if (res.statusCode === 200) return res.json
          if (res.statusCode === 204) return []
          if (res.statusCode === 429 || res.statusCode === 403 || res.statusCode >= 500) {
            sleep(2000)
            continue
          }
          return null
        } catch (_) {
          sleep(1500)
        }
      }
      return null
    }

    const itens = pegar(base + '/itens?pagina=1&tamanhoPagina=200') || []
    const arquivos = pegar(base + '/arquivos?pagina=1&tamanhoPagina=100') || []

    const itensLimpos = itens.map((i) => ({
      numero: i.numeroItem,
      descricao: i.descricao,
      quantidade: i.quantidade,
      unidade: i.unidadeMedida,
      valor_unitario: i.valorUnitarioEstimado,
      valor_total: i.valorTotal,
      criterio: i.criterioJulgamentoNome,
      beneficio: i.tipoBeneficioNome,
    }))
    const anexos = arquivos.map((a) => ({
      titulo: a.titulo,
      tipo: a.tipoDocumentoNome || a.tipoDocumentoDescricao || '',
      url: a.url,
      publicado: a.dataPublicacaoPncp,
    }))

    rec.set('itens', itensLimpos)
    rec.set('anexos', anexos)
    rec.set('detalhe_em', new Date().toISOString())
    try {
      $app.save(rec)
    } catch (_) {}

    return e.json(200, { itens: itensLimpos.length, anexos: anexos.length })
  },
  $apis.requireAuth(),
)
