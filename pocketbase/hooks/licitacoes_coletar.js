// Coleta do PNCP — roda no cron e na rota manual /backend/v1/licitacoes/coletar.
// Neste runtime nenhum identificador de topo é visível dentro dos callbacks,
// por isso todo o código vive inline em cada um deles.
routerAdd('POST', '/backend/v1/licitacoes/coletar', (e) => {
  function norm(s) {
    s = String(s || '').toLowerCase()
    var map = {
      a: /[àáâãä]/g,
      e: /[èéêë]/g,
      i: /[ìíîï]/g,
      o: /[òóôõö]/g,
      u: /[ùúûü]/g,
      c: /[ç]/g,
      n: /[ñ]/g,
    }
    for (var k in map) s = s.replace(map[k], k)
    return s.replace(/\s+/g, ' ')
  }

  function listar(txt) {
    var out = []
    var parts = String(txt || '').split(',')
    for (var i = 0; i < parts.length; i++) {
      var p = norm(parts[i]).trim()
      if (p) out.push(p)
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
  ]

  function pontoForte(p) {
    for (var i = 0; i < FORTES.length; i++) {
      if (p.indexOf(FORTES[i]) >= 0) return true
    }
    return false
  }

  function carregarPerfis() {
    return $app.findRecordsByFilter('perfis_busca', 'ativo = true', 'created', 0, 0)
  }

  function pontuar(objeto, perfis) {
    var txt = norm(objeto)
    var score = 0
    var casadas = []
    var perfisHit = []
    for (var i = 0; i < perfis.length; i++) {
      var p = perfis[i]
      var chaves = listar(p.getString('palavras_chave'))
      var excluir = listar(p.getString('palavras_excluir'))
      var bloqueado = false
      for (var x = 0; x < excluir.length; x++) {
        if (excluir[x].length >= 4 && txt.indexOf(excluir[x]) >= 0) {
          bloqueado = true
          break
        }
      }
      if (bloqueado) continue
      var s = 0
      var achou = []
      for (var k = 0; k < chaves.length; k++) {
        if (chaves[k].length >= 4 && txt.indexOf(chaves[k]) >= 0) {
          s += pontoForte(chaves[k]) ? 3 : 1
          if (achou.indexOf(chaves[k]) < 0) achou.push(chaves[k])
        }
      }
      if (s > 0) {
        score += s
        perfisHit.push(p.getString('nome'))
        for (var a = 0; a < achou.length; a++) {
          if (casadas.indexOf(achou[a]) < 0) casadas.push(achou[a])
        }
      }
    }
    return { score: score, casadas: casadas, perfis: perfisHit }
  }

  function estado(chave, padrao) {
    try {
      return $app.findFirstRecordByData('estado_coleta', 'chave', chave).getString('valor')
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

  function dois(n) {
    return n < 10 ? '0' + n : '' + n
  }

  function ymd(d) {
    return '' + d.getFullYear() + dois(d.getMonth() + 1) + dois(d.getDate())
  }

  function dataSegura(v) {
    if (!v) return ''
    var s = String(v)
    return s.length >= 10 ? s.substring(0, 10) + 'T00:00:00.000Z' : ''
  }

  function pncpGet(path) {
    var url = 'https://pncp.gov.br/api/consulta/v1' + path
    for (var i = 0; i < 3; i++) {
      var res
      try {
        res = $http.send({
          url: url,
          method: 'GET',
          headers: { Accept: 'application/json' },
          timeout: 45,
        })
      } catch (err) {
        sleep(1500)
        continue
      }
      if (res.statusCode === 200) return { ok: true, json: res.json }
      if (res.statusCode === 204) return { ok: true, json: null }
      if (res.statusCode === 429 || res.statusCode === 403 || res.statusCode >= 500) {
        sleep(2500)
        continue
      }
      return { ok: false, status: res.statusCode }
    }
    return { ok: false, status: 'sem-resposta' }
  }

  function salvarEdital(it, perfis) {
    var numero = String(it.numeroControlePNCP || '')
    if (!numero) return { novo: false, aderente: false }
    var chave = 'pncp:' + numero
    var existente = null
    try {
      existente = $app.findFirstRecordByData('editais', 'chave_unica', chave)
    } catch (_) {}

    var score = pontuar(it.objetoCompra, perfis)
    var r = existente || new Record($app.findCollectionByNameOrId('editais'))
    var uni = it.unidadeOrgao || {}
    var org = it.orgaoEntidade || {}

    r.set('chave_unica', chave)
    r.set('fonte', 'pncp')
    r.set('numero_controle', numero)
    r.set('orgao', org.razaoSocial || uni.nomeUnidade || '')
    r.set('cnpj_orgao', org.cnpj || '')
    var esf = org.esferaId || ''
    r.set('esfera', esf === 'F' || esf === 'E' || esf === 'M' || esf === 'N' ? esf : '')
    r.set('uf', uni.ufSigla || '')
    r.set('municipio', uni.municipioNome || '')
    r.set('objeto', it.objetoCompra || '')
    if (it.valorTotalEstimado) r.set('valor_estimado', Number(it.valorTotalEstimado))
    r.set('modalidade', it.modalidadeNome || '')
    r.set('modo_disputa', it.modoDisputaNome || '')
    r.set('data_publicacao', dataSegura(it.dataPublicacaoPncp))
    r.set('data_abertura', dataSegura(it.dataAberturaProposta))
    r.set('data_encerramento', dataSegura(it.dataEncerramentoProposta))
    var urlOk = function (v) {
      var t = String(v || '').trim()
      return /^https?:\/\/\S+$/.test(t) ? t : ''
    }
    r.set('link_origem', urlOk(it.linkSistemaOrigem) || urlOk(it.linkProcessoEletronico))
    r.set('link_processo', urlOk(it.linkProcessoEletronico))
    r.set('situacao', it.situacaoCompraNome || '')
    r.set('srp', it.srp === true)
    r.set('aderente', score.score > 0)
    r.set('score', score.score)
    r.set('palavras_casadas', score.casadas)
    r.set('perfis', score.perfis)
    r.set('descricao_filtro', score.casadas.join(', '))
    if (!existente) r.set('status', 'novo')
    $app.save(r)
    return { novo: !existente, aderente: score.score > 0 }
  }

  function rodar(maxReq) {
    var inicio = new Date()
    var perfis = carregarPerfis()
    if (!perfis.length) return { erro: 'nenhum perfil ativo' }

    var ufs = []
    var mods = []
    var dias = 1
    for (var i = 0; i < perfis.length; i++) {
      var us = listar(perfis[i].getString('ufs'))
      for (var a = 0; a < us.length; a++) {
        if (ufs.indexOf(us[a]) < 0) ufs.push(us[a])
      }
      var ms = String(perfis[i].getString('modalidades') || '').split(',')
      for (var b = 0; b < ms.length; b++) {
        var mm = String(ms[b]).trim()
        if (mm && mods.indexOf(mm) < 0) mods.push(mm)
      }
      var d = perfis[i].getInt('dias_retrospectiva')
      if (d > dias) dias = d
    }
    if (!mods.length) mods = ['6']
    if (!ufs.length) ufs = ['RS']

    var fila = []
    for (var u = 0; u < ufs.length; u++) {
      for (var m = 0; m < mods.length; m++) fila.push({ uf: ufs[u], mod: mods[m] })
    }

    var hoje = new Date()
    var janelaFim = ymd(hoje)
    var janelaIni = ymd(new Date(hoje.getTime() - (dias - 1) * 86400000))
    var janelaChave = janelaIni + '-' + janelaFim

    var idx = parseInt(estado('fila_indice', '0'), 10) || 0
    if (estado('fila_janela', '') !== janelaChave) {
      idx = 0
      gravarEstado('fila_janela', janelaChave)
    }

    var totalReq = 0
    var encontrados = 0
    var novos = 0
    var aderentes = 0
    var erros = 0
    var processados = 0

    while (idx < fila.length && totalReq < maxReq) {
      var job = fila[idx]
      var pagina = 1
      var totalPaginas = 1
      var jobOk = true
      while (pagina <= totalPaginas && totalReq < maxReq) {
        var r = pncpGet(
          '/contratacoes/publicacao?dataInicial=' +
            janelaIni +
            '&dataFinal=' +
            janelaFim +
            '&codigoModalidadeContratacao=' +
            job.mod +
            '&uf=' +
            job.uf +
            '&pagina=' +
            pagina +
            '&tamanhoPagina=50',
        )
        totalReq++
        if (!r.ok) {
          jobOk = false
          erros++
          break
        }
        var d2 = r.json
        if (!d2 || !d2.data || !d2.data.length) break
        totalPaginas = parseInt(d2.totalPaginas || 1, 10)
        for (var q = 0; q < d2.data.length; q++) {
          encontrados++
          try {
            var s = salvarEdital(d2.data[q], perfis)
            if (s.novo) novos++
            if (s.aderente) aderentes++
          } catch (eItem) {
            erros++
            $app.logger().warn('edital ignorado', 'motivo', String(eItem))
          }
        }
        pagina++
        sleep(350)
      }
      if (!jobOk) break
      idx++
      processados++
      gravarEstado('fila_indice', idx)
    }

    var terminou = idx >= fila.length
    if (terminou) {
      gravarEstado('fila_indice', 0)
      gravarEstado('fila_janela', '')
    }

    try {
      var f = $app.findFirstRecordByData('fontes', 'chave', 'pncp')
      f.set('total_editais', $app.countRecords('editais'))
      f.set('ultima_coleta', new Date().toISOString())
      f.set('status', terminou ? 'ok' : 'parcial')
      $app.save(f)
    } catch (_) {}

    var exec = new Record($app.findCollectionByNameOrId('execucoes_coleta'))
    exec.set('inicio', inicio.toISOString())
    exec.set('fim', new Date().toISOString())
    exec.set('status', erros === 0 ? (terminou ? 'ok' : 'parcial') : 'parcial')
    exec.set('modo', 'cron')
    exec.set('requisicoes', totalReq)
    exec.set('encontrados', encontrados)
    exec.set('novos', novos)
    exec.set('aderentes', aderentes)
    exec.set('atualizados', encontrados - novos)
    exec.set('detalhe', 'janela ' + janelaChave + ' | trabalhos ' + processados + '/' + fila.length)
    if (erros) exec.set('erro', 'falhas de rede/WAF: ' + erros)
    $app.save(exec)

    return {
      janela: janelaChave,
      requisicoes: totalReq,
      encontrados: encontrados,
      novos: novos,
      aderentes: aderentes,
      trabalhos: processados + '/' + fila.length,
      terminou: terminou,
      erros: erros,
    }
  }

  const secret = $secrets.get('LICITA_CRON_SECRET')
  const token = e.request.header.get('X-Cron-Secret') || ''
  if (!e.auth && !(secret && token === secret)) {
    return e.json(401, { error: 'nao autorizado' })
  }
  const info = e.requestInfo()
  const pedido = parseInt((info.body || {}).max_requisicoes || 12, 10) || 12
  try {
    return e.json(200, rodar(Math.min(pedido, 40)))
  } catch (err) {
    return e.json(500, { error: String(err) })
  }
})
