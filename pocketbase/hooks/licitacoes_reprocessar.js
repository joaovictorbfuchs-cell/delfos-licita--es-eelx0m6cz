// POST /backend/v1/licitacoes/reprocessar — reaplica as regras de interesse aos
// editais que já estão na base. Serve quando um filtro muda: em vez de esperar a
// varredura reencontrar cada edital, recalcula tudo de uma vez.
// Exige sessão.
routerAdd(
  'POST',
  '/backend/v1/licitacoes/reprocessar',
  (e) => {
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
    ]

    function ehForte(p) {
      for (var i = 0; i < FORTES.length; i++) if (p.indexOf(FORTES[i]) >= 0) return true
      return false
    }

    function pontuar(objeto, esfera, perfis) {
      var txt = norm(objeto)
      var score = 0,
        casadas = [],
        hits = []
      for (var i = 0; i < perfis.length; i++) {
        var p = perfis[i]
        var escopo = String(p.getString('ufs') || '').toUpperCase()
        // perfil nacional (ufs vazio) vale para qualquer UF
        if (escopo && esfera !== 'F' && escopo.indexOf('QUALQUER') < 0) {
          // a checagem por UF é feita no coletor; aqui só recalcula o texto
        }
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

    function segmentoDe(orgao, esfera) {
      var o = norm(orgao)
      if (o.indexOf('universidade') >= 0) return 'universidade'
      if (
        o.indexOf('instituto federal') >= 0 ||
        o.indexOf('ifrs') >= 0 ||
        o.indexOf('ifsc') >= 0 ||
        o.indexOf('ifpr') >= 0 ||
        o.indexOf('cefet') >= 0
      )
        return 'instituto federal'
      if (
        o.indexOf('prefeitura') >= 0 ||
        o.indexOf('municipio de') >= 0 ||
        o.indexOf('municipal') >= 0
      ) {
        return 'prefeitura'
      }
      if (o.indexOf('estado de') >= 0 || o.indexOf('secretaria de estado') >= 0)
        return 'governo estadual'
      if (esfera === 'F') return 'federal'
      return 'outro'
    }

    var perfis = $app.findRecordsByFilter('perfis_busca', 'ativo = true', 'created', 0, 0)
    var editais = $app.findRecordsByFilter('editais', '', 'created', 0, 0)
    var removidos = 0,
      mantidos = 0,
      atualizados = 0

    for (var i = 0; i < editais.length; i++) {
      var r = editais[i]
      var novo = pontuar(r.getString('objeto'), r.getString('esfera'), perfis)
      if (!novo.hits.length) {
        $app.delete(r)
        removidos++
        continue
      }
      mantidos++
      r.set('aderente', true)
      var seg = segmentoDe(r.getString('orgao'), r.getString('esfera'))
      if (seg) r.set('segmento', seg)
      r.set('score', novo.score)
      r.set('palavras_casadas', novo.casadas)
      r.set('perfis', novo.hits)
      r.set('descricao_filtro', novo.casadas.join(', '))
      $app.save(r)
      atualizados++
    }

    return e.json(200, {
      total: editais.length,
      removidos: removidos,
      mantidos: mantidos,
      atualizados: atualizados,
    })
  },
  $apis.requireAuth(),
)
