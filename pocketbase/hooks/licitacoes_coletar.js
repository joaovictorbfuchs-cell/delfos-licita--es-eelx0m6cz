// Coleta de licitações — duas frentes, medidas contra a API real:
//  1) Compras.gov.br (federal): publicação de ontem e hoje, por modalidade.
//     Atenção: esta API usa o código da modalidade do PNCP MENOS 1
//     (3=Concorrência Eletrônica, 5=Pregão Eletrônico, 6=Dispensa, 7=Inexigibilidade).
//  2) PNCP /contratacoes/proposta por UF: tudo que ainda aceita proposta, que é
//     onde estão os editais de município e de estado (inclusive de portais como
//     Banrisul, Portal de Compras Públicas, BLL, BNC e Comprasnet).
// Cursor em estado_coleta.cursor_v3: cada execução continua de onde parou.
// Neste runtime nenhum identificador de topo é visível dentro do callback.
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

  function ehForte(p) {
    for (var i = 0; i < FORTES.length; i++) if (p.indexOf(FORTES[i]) >= 0) return true
    return false
  }

  function dataIso(v) {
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
  function isoDia(dia) {
    return dia.substring(0, 4) + '-' + dia.substring(4, 6) + '-' + dia.substring(6, 8)
  }

  function lerEstado(chave, padrao) {
    try {
      return (
        $app.findFirstRecordByData('estado_coleta', 'chave', chave).getString('valor') || padrao
      )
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

  // Regra do perfil: grupos separados por ';' precisam casar TODOS (E lógico);
  // dentro do grupo, termos separados por '|' — basta um (OU lógico).
  function pontuar(objeto, uf, esfera, perfis) {
    var txt = norm(objeto)
    var score = 0,
      casadas = [],
      hits = []
    for (var i = 0; i < perfis.length; i++) {
      var p = perfis[i]
      var ufs = listarUf(p.getString('ufs'))
      if (uf && ufs.length && ufs.indexOf(String(uf).toUpperCase()) < 0 && esfera !== 'F') continue
      var excluir = listar(p.getString('palavras_excluir'))
      var bloq = false
      for (var x = 0; x < excluir.length; x++) {
        if (txt.indexOf(excluir[x]) >= 0) {
          bloq = true
          break
        }
      }
      if (bloq) continue
      var grupos = String(p.getString('palavras_chave') || '').split(';')
      var tudoOk = true,
        s = 0,
        achou = []
      for (var g = 0; g < grupos.length; g++) {
        var termos = String(grupos[g]).split('|')
        var umAchou = null
        for (var k = 0; k < termos.length; k++) {
          var t = norm(termos[k]).trim()
          if (t.length >= 4 && txt.indexOf(t) >= 0) {
            umAchou = t
            break
          }
        }
        if (!umAchou) {
          tudoOk = false
          break
        }
        s += ehForte(umAchou) ? 3 : 1
        achou.push(umAchou)
      }
      if (tudoOk && achou.length) {
        score += s
        hits.push(p.getString('nome'))
        for (var a = 0; a < achou.length; a++)
          if (casadas.indexOf(achou[a]) < 0) casadas.push(achou[a])
      }
    }
    return { score: score, casadas: casadas, hits: hits }
  }

  function fetchJson(url, seg) {
    var res
    try {
      res = $http.send({
        url: url,
        method: 'GET',
        headers: { Accept: 'application/json' },
        timeout: seg || 30,
      })
    } catch (err) {
      return { ok: false, status: 0 }
    }
    if (res.statusCode === 200) return { ok: true, json: res.json, headers: res.headers || {} }
    if (res.statusCode === 204) return { ok: true, json: null, headers: res.headers || {} }
    // 429/503: o servidor diz quanto esperar; sem isso a espera é chute
    var esperar = 0
    try {
      var h = res.headers || {}
      var ra = h['Retry-After'] || h['retry-after']
      if (ra && String(ra).length) esperar = parseInt(String(ra), 10) || 0
    } catch (_) {}
    return { ok: false, status: res.statusCode, esperar: esperar }
  }

  // Classifica o órgão comprador. Universidade e instituto federal têm demanda
  // recorrente (solar, carregador, manutenção de usina) e estão no PNCP.
  function segmentoDe(orgao, esfera) {
    var o = norm(orgao)
    if (o.indexOf('universidade') >= 0 || o.indexOf('ufr') === 0 || o.indexOf(' univ') > 0)
      return 'universidade'
    if (
      o.indexOf('instituto federal') >= 0 ||
      o.indexOf('ifrs') >= 0 ||
      o.indexOf('ifsc') >= 0 ||
      o.indexOf('ifpr') >= 0 ||
      o.indexOf('cefet') >= 0 ||
      o.indexOf('instituto federal') >= 0
    ) {
      return 'instituto federal'
    }
    if (
      o.indexOf('prefeitura') >= 0 ||
      o.indexOf('municipio de') >= 0 ||
      o.indexOf('municipal') >= 0
    ) {
      return 'prefeitura'
    }
    if (
      o.indexOf('estado de') >= 0 ||
      o.indexOf('governo do estado') >= 0 ||
      o.indexOf('secretaria de estado') >= 0
    ) {
      return 'governo estadual'
    }
    if (esfera === 'F') {
      if (o.indexOf('universidade') >= 0) return 'universidade'
      return 'federal'
    }
    return 'outro'
  }

  function salvar(item, perfis) {
    if (!item.numero_controle) return { novo: false }
    var sc = pontuar(item.objeto, item.uf, item.esfera, perfis)
    if (sc.score <= 0) return { novo: false }
    var chave = 'pncp:' + item.numero_controle
    var existente = null
    try {
      existente = $app.findFirstRecordByData('editais', 'chave_unica', chave)
    } catch (_) {}
    var r = existente || new Record($app.findCollectionByNameOrId('editais'))
    r.set('chave_unica', chave)
    r.set('fonte', item.fonte)
    r.set('numero_controle', item.numero_controle)
    r.set('orgao', item.orgao)
    r.set('cnpj_orgao', item.cnpj || '')
    if (item.esfera === 'F' || item.esfera === 'E' || item.esfera === 'M' || item.esfera === 'N')
      r.set('esfera', item.esfera)
    r.set('uf', item.uf || '')
    r.set('municipio', item.municipio || '')
    var seg = segmentoDe(item.orgao, item.esfera)
    if (seg) r.set('segmento', seg)
    r.set('objeto', item.objeto || '')
    if (item.valor) r.set('valor_estimado', Number(item.valor))
    r.set('modalidade', item.modalidade || '')
    r.set('modo_disputa', item.modo || '')
    r.set('data_publicacao', dataIso(item.publicado))
    r.set('data_abertura', dataIso(item.abertura))
    r.set('data_encerramento', dataIso(item.encerra))
    r.set('link_origem', urlOk(item.link_origem))
    r.set('link_processo', urlOk(item.link_processo))
    r.set('situacao', item.situacao || '')
    r.set('srp', item.srp === true)
    r.set('aderente', true)
    r.set('score', sc.score)
    r.set('palavras_casadas', sc.casadas)
    r.set('perfis', sc.hits)
    r.set('descricao_filtro', sc.casadas.join(', '))
    if (!existente) r.set('status', 'novo')
    $app.save(r)
    return { novo: !existente }
  }

  function doPncp(it) {
    var uni = it.unidadeOrgao || {}
    var org = it.orgaoEntidade || {}
    return {
      fonte: 'pncp',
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
      modo: it.modoDisputaNomePncp || '',
      publicado: it.dataPublicacaoPncp,
      abertura: it.dataAberturaPropostaPncp,
      encerra: it.dataEncerramentoPropostaPncp,
      link_origem: n ? 'https://pncp.gov.br/app/editais/' + n.replace('/', '-') : '',
      link_processo: '',
      situacao: it.situacaoCompraNomePncp || '',
      srp: it.srp === true,
    }
  }

  function rodar(maxReq, prazoMs) {
    var viradas = 0
    var abandonadas = 0
    var ufAtual = -1
    var t0 = new Date().getTime()
    var perfis = $app.findRecordsByFilter('perfis_busca', 'ativo = true', 'created', 0, 0)
    if (!perfis.length) return { erro: 'nenhum perfil ativo' }

    var estados = []
    for (var i = 0; i < perfis.length; i++) {
      var us = listarUf(perfis[i].getString('ufs'))
      for (var a = 0; a < us.length; a++) if (estados.indexOf(us[a]) < 0) estados.push(us[a])
    }
    var CURINGA = ['RS', 'SC', 'PR']
    if (!estados.length) estados = CURINGA.slice(0)
    else {
      for (var c = 0; c < CURINGA.length; c++)
        if (estados.indexOf(CURINGA[c]) < 0) estados.push(CURINGA[c])
    }

    var hoje = new Date()
    var janelaPub = [ymd(new Date(hoje.getTime() - 86400000)), ymd(hoje)]
    var limiteProposta = ymd(new Date(hoje.getTime() + 60 * 86400000))

    // Compras.gov.br usa o código da modalidade do PNCP MENOS 1:
    //   3 = Concorrência Eletrônica, 5 = Pregão Eletrônico,
    //   6 = Dispensa, 7 = Inexigibilidade
    var modsFederal = ['5', '3', '6', '7']

    var st = { fed: { dia: 0, mod: 0, p: 1 }, prop: { uf: 0, p: 1 }, ciclo: 0 }
    try {
      var salvo = JSON.parse(lerEstado('cursor_v3', '{}'))
      if (salvo && salvo.fed && salvo.prop) st = salvo
    } catch (_) {}

    var reqs = 0,
      lidos = 0,
      novos = 0,
      paginas = 0,
      falhas = 0
    var log = []

    while (reqs < maxReq) {
      if (new Date().getTime() - t0 > prazoMs) break
      // 1 em cada 4 requisições vai para o federal; o resto para propostas abertas,
      // que é onde estão os editais de município e de estado.
      var alvo = reqs % 4 === 0 ? 'fed' : 'prop'

      if (alvo === 'fed') {
        if (st.fed.mod >= modsFederal.length) {
          st.fed.mod = 0
          st.fed.dia++
        }
        if (st.fed.dia >= janelaPub.length) {
          st.fed.dia = 0
          st.fed.p = 1
          st.ciclo++
        }
        var dia = janelaPub[st.fed.dia]
        var urlF =
          'https://dadosabertos.compras.gov.br/modulo-contratacoes/1_consultarContratacoes_PNCP_14133' +
          '?dataPublicacaoPncpInicial=' +
          isoDia(dia) +
          '&dataPublicacaoPncpFinal=' +
          isoDia(dia) +
          '&codigoModalidade=' +
          modsFederal[st.fed.mod] +
          '&pagina=' +
          st.fed.p +
          '&tamanhoPagina=50'
        var rf = fetchJson(urlF, 40)
        reqs++
        if (!rf.ok) {
          falhas++
          log.push('federal m' + modsFederal[st.fed.mod] + ' p' + st.fed.p + ' HTTP ' + rf.status)
          st.fed.tent = (st.fed.tent || 0) + 1
          if (st.fed.tent >= 2) {
            st.fed.tent = 0
            st.fed.p = 1
            st.fed.mod++
          }
        } else {
          st.fed.tent = 0
          var listaF = (rf.json && rf.json.resultado) || []
          var totF = parseInt((rf.json && rf.json.totalPaginas) || 1, 10)
          paginas++
          for (var q = 0; q < listaF.length; q++) {
            lidos++
            try {
              if (salvar(doComprasGov(listaF[q]), perfis).novo) novos++
            } catch (_) {
              falhas++
            }
          }
          st.fed.p = st.fed.p < totF ? st.fed.p + 1 : 1
          st.fed.totais = totF
          if (st.fed.p === 1) st.fed.mod++
        }
      } else {
        if (st.prop.uf >= estados.length) {
          // volta completa so quando todas as UFs foram realmente percorridas
          if (abandonadas === 0) viradas++
          abandonadas = 0
          st.prop = { uf: 0, p: 1 }
          st.ciclo++
        }
        if (st.prop.uf < 0) st.prop.uf = 0
        var uf = estados[st.prop.uf]
        var urlP =
          'https://pncp.gov.br/api/consulta/v1/contratacoes/proposta?dataFinal=' +
          limiteProposta +
          '&uf=' +
          uf +
          '&pagina=' +
          st.prop.p +
          '&tamanhoPagina=50'
        var rp = fetchJson(urlP, 55)
        reqs++
        if (!rp.ok) {
          falhas++
          log.push('propostas ' + uf + ' p' + st.prop.p + ' HTTP ' + rp.status)
          st.prop.tent = (st.prop.tent || 0) + 1
          st.espera = st.espera || 0

          // 429 e 503 são ritmo, não defeito: esperar é a correção. Insistir na
          // mesma página é o que fazia o PNCP bloquear por mais tempo.
          if (rp.status === 429 || rp.status === 503) {
            var seg = rp.esperar > 0 ? rp.esperar : 15 * st.prop.tent
            if (seg > 60) seg = 60
            st.espera += seg
            // se o bloqueio passar de 3 minutos, encerra o bloco e devolve o que
            // já foi lido: a próxima execução continua de onde parou
            if (st.espera > 180) {
              falhas--
              log.push('PNCP pediu pausa longa; encerrando este bloco e retomando depois')
              break
            }
            sleep(seg * 1000)
            reqs--
            continue
          }

          // erro de verdade: depois de 3 tentativas segue para a próxima UF
          if (st.prop.tent >= 3) {
            st.prop.tent = 0
            st.prop.p = 1
            abandonadas++
            st.prop.uf++
            if (st.prop.uf >= estados.length) {
              st.prop.uf = 0
              st.ciclo++
            }
          }
        } else {
          st.prop.tent = 0
          var listaP = (rp.json && rp.json.data) || []
          var totP = parseInt((rp.json && rp.json.totalPaginas) || 1, 10)
          paginas++
          for (var w = 0; w < listaP.length; w++) {
            lidos++
            try {
              if (salvar(doPncp(listaP[w]), perfis).novo) novos++
            } catch (_) {
              falhas++
            }
          }
          st.prop.p = st.prop.p < totP ? st.prop.p + 1 : 1
          st.prop.totais = totP
          if (st.prop.p === 1) st.prop.uf++
        }
      }

      gravarEstado('cursor_v3', JSON.stringify(st))
      // Ritmo medido no PNCP em 15/12/2026: com 50 por pagina, 3 segundos entre
      // chamadas passa sem 429; abaixo disso o servidor bloqueia por um tempo.
      sleep(3000)
    }
    gravarEstado('cursor_v3', JSON.stringify(st))

    var total = $app.countRecords('editais')
    try {
      var fp = $app.findFirstRecordByData('fontes', 'chave', 'pncp')
      fp.set('total_editais', total)
      fp.set('ultima_coleta', new Date().toISOString())
      fp.set('status', falhas ? 'parcial' : 'ok')
      $app.save(fp)
      var fc = $app.findFirstRecordByData('fontes', 'chave', 'comprasgov')
      fc.set('ultima_coleta', new Date().toISOString())
      fc.set('status', falhas ? 'parcial' : 'ok')
      $app.save(fc)
    } catch (_) {}

    var ex = new Record($app.findCollectionByNameOrId('execucoes_coleta'))
    ex.set('inicio', new Date(t0).toISOString())
    ex.set('fim', new Date().toISOString())
    ex.set('status', falhas && !lidos ? 'erro' : falhas ? 'parcial' : 'ok')
    ex.set('modo', 'varredura')
    ex.set('requisicoes', reqs)
    ex.set('encontrados', lidos)
    ex.set('novos', novos)
    ex.set('aderentes', total)
    ex.set('atualizados', lidos - novos)
    ex.set(
      'detalhe',
      'paginas ' +
        paginas +
        ' | federal ' +
        janelaPub[Math.min(st.fed.dia, janelaPub.length - 1)] +
        ' m' +
        (modsFederal[Math.min(st.fed.mod, modsFederal.length - 1)] || '-') +
        ' p' +
        st.fed.p +
        ' | propostas ' +
        (estados[st.prop.uf] || '-') +
        ' p' +
        st.prop.p +
        ' | voltas ' +
        (st.ciclo || 0),
    )
    if (log.length) ex.set('erro', log.slice(0, 3).join(' ; '))
    $app.save(ex)

    return {
      requisicoes: reqs,
      lidos: lidos,
      novos: novos,
      total: total,
      paginas: paginas,
      falhas: falhas,
      cursor: st,
      erros: log.slice(0, 5),
      progresso: {
        uf: estados[st.prop.uf] || '',
        pagina: st.prop.p,
        total_paginas: st.prop.totais || 0,
        voltas: st.ciclo || 0,
        federal_pagina: st.fed.p,
      },
      viradas: viradas,
      esgotado: viradas > 0,
    }
  }

  const secret = $secrets.get('LICITA_CRON_SECRET')
  const token = e.request.header.get('X-Cron-Secret') || ''
  const doCron = secret && token === secret
  if (!doCron && !e.auth) {
    return e.json(401, { error: 'nao autorizado' })
  }
  if (!doCron) {
    const ultimo = parseInt(lerEstado('ultimo_botao', '0'), 10) || 0
    if (new Date().getTime() - ultimo < 40000) {
      return e.json(200, {
        requisicoes: 0,
        lidos: 0,
        novos: 0,
        total: $app.countRecords('editais'),
        aguarde: true,
        falhas: 0,
        erros: ['aguarde alguns segundos para buscar de novo'],
      })
    }
    gravarEstado('ultimo_botao', String(new Date().getTime()))
  }
  const corpo = e.requestInfo().body || {}
  const pedido = parseInt(corpo.max_requisicoes || 20, 10) || 20
  const prazo = Math.min(parseInt(corpo.prazo_ms || 50000, 10) || 50000, 90000)
  try {
    return e.json(200, rodar(Math.min(pedido, 60), prazo))
  } catch (err) {
    return e.json(500, { error: String(err) })
  }
})
