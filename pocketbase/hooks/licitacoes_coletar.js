// Coleta de licitações — PNCP nacional + Compras.gov.br federal.
// Varredura contínua com cursor em estado_coleta: cada execução continua de onde parou.
// Neste runtime nenhum identificador de topo é visível dentro dos callbacks.
routerAdd('POST', '/backend/v1/licitacoes/coletar', (e) => {
  function norm(s) {
    s = String(s || '').toLowerCase()
    s = s
      .replace(/[àáâãä]/g, 'a')
      .replace(/[èéêë]/g, 'e')
      .replace(/[ìíîï]/g, 'i')
    s = s
      .replace(/[òóôõö]/g, 'o')
      .replace(/[ùúûü]/g, 'u')
      .replace(/ç/g, 'c')
      .replace(/ñ/g, 'n')
    return s.replace(/\s+/g, ' ')
  }

  function listar(txt) {
    var out = []
    var parts = String(txt || '').split(',')
    for (var i = 0; i < parts.length; i++) {
      var p = norm(parts[i]).trim()
      if (p.length >= 4) out.push(p)
    }
    return out
  }

  var FORTES = [
    'fotovoltaic',
    'energia solar',
    'usina solar',
    'microgeracao solar',
    'minigeracao solar',
    'painel solar',
    'placa solar',
    'modulo fotovoltaic',
    'carregador veicular',
    'estacao de recarga',
    'eletroposto',
    'iluminacao publica',
    'luminaria led',
    'eficiencia energetica',
    'energia fotovoltaic',
  ]

  function listarUf(txt) {
    var out = []
    var parts = String(txt || '')
      .toUpperCase()
      .split(',')
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i].replace(/[^A-Z]/g, '')
      if (p.length === 2) out.push(p)
    }
    return out
  }

  function ehForte(p) {
    for (var i = 0; i < FORTES.length; i++) if (p.indexOf(FORTES[i]) >= 0) return true
    return false
  }

  function normData(v) {
    if (!v) return ''
    var s = String(v)
    return s.length >= 10 ? s.substring(0, 10) + 'T00:00:00.000Z' : ''
  }

  function urlOk(v) {
    var t = String(v || '').trim()
    return /^https?:\/\/[^\s]+$/.test(t) ? t : ''
  }

  function dois(n) {
    return n < 10 ? '0' + n : '' + n
  }
  function ymd(d) {
    return '' + d.getFullYear() + dois(d.getMonth() + 1) + dois(d.getDate())
  }

  function lerEstado(chave, padrao) {
    try {
      var r = $app.findFirstRecordByData('estado_coleta', 'chave', chave)
      return r.getString('valor') || padrao
    } catch (_) {
      return padrao
    }
  }

  function gravarEstado(chave, valor) {
    var r
    try {
      r = $app.findFirstRecordByData('estado_coleta', 'chave', chave)
    } catch (_) {
      r = new Record($app.findCollectionByNameOrId('estado_coleta'))
      r.set('chave', chave)
    }
    r.set('valor', String(valor))
    $app.save(r)
  }

  function pontuar(objeto, uf, esfera, perfis) {
    var txt = norm(objeto)
    var score = 0,
      casadas = [],
      hits = []
    for (var i = 0; i < perfis.length; i++) {
      var p = perfis[i]
      var ufs = listarUf(p.getString('ufs'))
      if (uf && ufs.length && ufs.indexOf(String(uf).toUpperCase()) < 0 && esfera !== 'F') continue
      var chaves = listar(p.getString('palavras_chave'))
      var excluir = listar(p.getString('palavras_excluir'))
      var bloq = false
      for (var x = 0; x < excluir.length; x++)
        if (txt.indexOf(excluir[x]) >= 0) {
          bloq = true
          break
        }
      if (bloq) continue
      var s = 0,
        achou = []
      for (var k = 0; k < chaves.length; k++) {
        if (txt.indexOf(chaves[k]) >= 0) {
          s += ehForte(chaves[k]) ? 3 : 1
          achou.push(chaves[k])
        }
      }
      if (s > 0) {
        score += s
        hits.push(p.getString('nome'))
        for (var a = 0; a < achou.length; a++)
          if (casadas.indexOf(achou[a]) < 0) casadas.push(achou[a])
      }
    }
    return { score: score, casadas: casadas, hits: hits }
  }

  function fetchJson(url) {
    for (var i = 0; i < 2; i++) {
      var res
      try {
        res = $http.send({
          url: url,
          method: 'GET',
          headers: { Accept: 'application/json' },
          timeout: 25,
        })
      } catch (err) {
        sleep(800)
        continue
      }
      if (res.statusCode === 200) return { ok: true, json: res.json }
      if (res.statusCode === 204) return { ok: true, json: null }
      if (res.statusCode === 429 || res.statusCode === 403 || res.statusCode >= 500) {
        sleep(1500)
        continue
      }
      return { ok: false, status: res.statusCode }
    }
    return { ok: false, status: 0 }
  }

  function salvar(it, perfis) {
    var numero = String(it.numero_controle || '')
    if (!numero) return { novo: false, aderente: false }
    var sc = pontuar(it.objeto, it.uf, it.esfera, perfis)
    if (sc.score <= 0) return { novo: false, aderente: false }
    var chave = 'pncp:' + numero
    var existente = null
    try {
      existente = $app.findFirstRecordByData('editais', 'chave_unica', chave)
    } catch (_) {}
    var r = existente || new Record($app.findCollectionByNameOrId('editais'))
    r.set('chave_unica', chave)
    r.set('fonte', it.fonte || 'pncp')
    r.set('numero_controle', numero)
    r.set('orgao', it.orgao)
    r.set('cnpj_orgao', it.cnpj || '')
    if (it.esfera === 'F' || it.esfera === 'E' || it.esfera === 'M' || it.esfera === 'N')
      r.set('esfera', it.esfera)
    r.set('uf', it.uf || '')
    r.set('municipio', it.municipio || '')
    r.set('objeto', it.objeto || '')
    if (it.valor) r.set('valor_estimado', Number(it.valor))
    r.set('modalidade', it.modalidade || '')
    r.set('modo_disputa', it.modo || '')
    r.set('data_publicacao', normData(it.publicado))
    r.set('data_abertura', normData(it.abertura))
    r.set('data_encerramento', normData(it.encerra))
    r.set('link_origem', urlOk(it.link_origem))
    r.set('link_processo', urlOk(it.link_processo))
    r.set('situacao', it.situacao || '')
    r.set('srp', it.srp === true)
    r.set('aderente', true)
    r.set('score', sc.score)
    r.set('palavras_casadas', sc.casadas)
    r.set('perfis', sc.hits)
    r.set('descricao_filtro', sc.casadas.join(', '))
    if (!existente) r.set('status', 'novo')
    $app.save(r)
    return { novo: !existente, aderente: true }
  }

  function doPncp(it, fonte) {
    var uni = it.unidadeOrgao || {}
    var org = it.orgaoEntidade || {}
    return {
      fonte: fonte || 'pncp',
      numero_controle: it.numeroControlePNCP,
      orgao: org.razaoSocial || uni.nomeUnidade || '',
      cnpj: org.cnpj || '',
      esfera: org.esferaId || '',
      uf: uni.ufSigla || '',
      municipio: uni.municipioNome || '',
      objeto: it.objetoCompra || '',
      valor: it.valorTotalEstimado || 0,
      modalidade: it.modalidadeNome || '',
      modo: it.modoDisputaNome || '',
      publicado: it.dataPublicacaoPncp,
      abertura: it.dataAberturaProposta,
      encerra: it.dataEncerramentoProposta,
      link_origem: it.linkSistemaOrigem || it.linkProcessoEletronico,
      link_processo: it.linkProcessoEletronico,
      situacao: it.situacaoCompraNome || '',
      srp: it.srp === true,
    }
  }

  function doComprasGov(it) {
    var n = String(it.numeroControlePNCP || '')
    return {
      fonte: 'comprasgov',
      numero_controle: n,
      orgao: it.orgaoEntidadeRazaoSocial || it.unidadeOrgaoNomeUnidade || '',
      cnpj: it.orgaoEntidadeCnpj || '',
      esfera: it.orgaoEntidadeEsferaId || 'F',
      uf: it.unidadeOrgaoUfSigla || '',
      municipio: it.unidadeOrgaoMunicipioNome || '',
      objeto: it.objetoCompra || '',
      valor: it.valorTotalEstimado || 0,
      modalidade: it.modalidadeNome || '',
      modo: '',
      publicado: it.dataPublicacaoPncp,
      abertura: it.dataAberturaPropostaPncp,
      encerra: it.dataEncerramentoPropostaPncp,
      link_origem: n ? 'https://pncp.gov.br/app/editais/' + n.replace('/', '-') : '',
      link_processo: '',
      situacao: it.situacaoCompraNome || '',
      srp: it.srp === true,
    }
  }

  function rodar(maxReq, prazoMs) {
    var inicio = new Date().getTime()
    var perfis = $app.findRecordsByFilter('perfis_busca', 'ativo = true', 'created', 0, 0)
    if (!perfis.length) return { erro: 'nenhum perfil ativo' }

    var modalidades = []
    for (var i = 0; i < perfis.length; i++) {
      var ms = String(perfis[i].getString('modalidades') || '').split(',')
      for (var b = 0; b < ms.length; b++) {
        var mm = String(ms[b]).trim()
        if (mm && modalidades.indexOf(mm) < 0) modalidades.push(mm)
      }
    }
    if (!modalidades.length) modalidades = ['4', '5', '6', '7', '8', '9']

    var dias = 3
    for (var d = 0; d < perfis.length; d++) {
      var dv = perfis[d].getInt('dias_retrospectiva')
      if (dv > dias) dias = dv
    }
    if (dias > 10) dias = 10

    var hoje = new Date()
    var janela = []
    for (var k = dias - 1; k >= 0; k--) {
      var dt = new Date(hoje.getTime() - k * 86400000)
      janela.push(ymd(dt))
    }

    var fontes = [
      { chave: 'pncp', mods: modalidades, base: 'https://pncp.gov.br/api/consulta/v1' },
      {
        chave: 'comprasgov',
        mods: ['4', '5', '6', '7', '8', '9'],
        base: 'https://dadosabertos.compras.gov.br',
      },
    ]

    var cursorRaw = lerEstado('cursor', '')
    var cur = { f: 0, d: 0, m: 0, p: 1 }
    if (cursorRaw) {
      try {
        var c = JSON.parse(cursorRaw)
        if (c && typeof c.f === 'number' && c.janela === janela.join(',')) {
          cur = { f: c.f || 0, d: c.d || 0, m: c.m || 0, p: c.p || 1 }
        }
      } catch (_) {}
    }

    var reqs = 0,
      lidos = 0,
      novos = 0,
      aderentes = 0,
      falhas = 0,
      paginas = 0
    var parou = false,
      voltaCompleta = false

    while (reqs < maxReq && !parou) {
      if (new Date().getTime() - inicio > prazoMs) {
        parou = true
        break
      }
      if (cur.f >= fontes.length) {
        voltaCompleta = true
        cur = { f: 0, d: 0, m: 0, p: 1 }
        continue
      }
      var fonte = fontes[cur.f]
      if (cur.m >= fonte.mods.length) {
        cur.m = 0
        cur.d++
      }
      if (cur.d >= janela.length) {
        cur.d = 0
        cur.f++
      }
      if (cur.f >= fontes.length) continue

      fonte = fontes[cur.f]
      var dia = janela[cur.d]
      var mod = fonte.mods[cur.m]

      var url,
        totalPag = 1
      if (fonte.chave === 'pncp') {
        url =
          fonte.base +
          '/contratacoes/publicacao?dataInicial=' +
          dia +
          '&dataFinal=' +
          dia +
          '&codigoModalidadeContratacao=' +
          mod +
          '&pagina=' +
          cur.p +
          '&tamanhoPagina=50'
      } else {
        var iso = dia.substring(0, 4) + '-' + dia.substring(4, 6) + '-' + dia.substring(6, 8)
        url =
          fonte.base +
          '/modulo-contratacoes/1_consultarContratacoes_PNCP_14133?dataPublicacaoPncpInicial=' +
          iso +
          '&dataPublicacaoPncpFinal=' +
          iso +
          '&codigoModalidade=' +
          mod +
          '&pagina=' +
          cur.p +
          '&tamanhoPagina=50'
      }

      var r = fetchJson(url)
      reqs++
      if (!r.ok) {
        falhas++
        cur.p = 1
        cur.m++
        continue
      }

      var lista = null
      if (r.json) lista = fonte.chave === 'pncp' ? r.json.data : r.json.resultado
      if (r.json)
        totalPag = parseInt(
          (fonte.chave === 'pncp' ? r.json.totalPaginas : r.json.totalPaginas) || 1,
          10,
        )
      if (!lista || !lista.length) {
        cur.p = 1
        cur.m++
        continue
      }

      paginas++
      for (var q = 0; q < lista.length; q++) {
        lidos++
        var item = fonte.chave === 'pncp' ? doPncp(lista[q]) : doComprasGov(lista[q])
        try {
          var s = salvar(item, perfis)
          if (s.novo) novos++
          if (s.aderente) aderentes++
        } catch (eItem) {
          falhas++
        }
      }

      if (cur.p < totalPag && cur.p < 80) {
        cur.p++
        sleep(150)
      } else {
        cur.p = 1
        cur.m++
      }
      gravarEstado(
        'cursor',
        JSON.stringify({ f: cur.f, d: cur.d, m: cur.m, p: cur.p, janela: janela.join(',') }),
      )
    }

    gravarEstado(
      'cursor',
      JSON.stringify({ f: cur.f, d: cur.d, m: cur.m, p: cur.p, janela: janela.join(',') }),
    )

    var totalAderentes = $app.countRecords('editais')
    try {
      var fp = $app.findFirstRecordByData('fontes', 'chave', 'pncp')
      fp.set('total_editais', totalAderentes)
      fp.set('ultima_coleta', new Date().toISOString())
      fp.set('status', falhas ? 'parcial' : 'ok')
      $app.save(fp)
      var fc = $app.findFirstRecordByData('fontes', 'chave', 'comprasgov')
      fc.set('ultima_coleta', new Date().toISOString())
      fc.set('status', falhas ? 'parcial' : 'ok')
      $app.save(fc)
    } catch (_) {}

    var ex = new Record($app.findCollectionByNameOrId('execucoes_coleta'))
    ex.set('inicio', new Date(inicio).toISOString())
    ex.set('fim', new Date().toISOString())
    ex.set('status', falhas && !lidos ? 'erro' : falhas ? 'parcial' : 'ok')
    ex.set('modo', 'varredura')
    ex.set('requisicoes', reqs)
    ex.set('encontrados', lidos)
    ex.set('novos', novos)
    ex.set('aderentes', aderentes)
    ex.set('atualizados', lidos - novos)
    ex.set(
      'detalhe',
      'paginas ' +
        paginas +
        ' | fonte ' +
        (fontes[cur.f] ? fontes[cur.f].chave : 'fim') +
        ' dia ' +
        (janela[cur.d] || '-') +
        ' mod ' +
        (fontes[cur.f] ? fontes[cur.f].mods[cur.m] : '-') +
        ' p' +
        cur.p +
        ' | total ' +
        totalAderentes,
    )
    if (falhas) ex.set('erro', falhas + ' falhas de rede')
    $app.save(ex)

    return {
      requisicoes: reqs,
      lidos: lidos,
      novos: novos,
      aderentes: aderentes,
      paginas: paginas,
      falhas: falhas,
      total: totalAderentes,
      cursor: cur,
      janela: janela,
      voltaCompleta: voltaCompleta,
    }
  }

  const secret = $secrets.get('LICITA_CRON_SECRET')
  const token = e.request.header.get('X-Cron-Secret') || ''
  if (!e.auth && !(secret && token === secret)) return e.json(401, { error: 'nao autorizado' })
  const info = e.requestInfo()
  const corpo = info.body || {}
  const pedido = parseInt(corpo.max_requisicoes || 15, 10) || 15
  const prazo = Math.min(parseInt(corpo.prazo_ms || 35000, 10) || 35000, 90000)
  try {
    return e.json(200, rodar(Math.min(pedido, 60), prazo))
  } catch (err) {
    return e.json(500, { error: String(err) })
  }
})
