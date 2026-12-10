// Perfis iniciais de busca — a "régua" que separa ruído de oportunidade.
migrate(
  (app) => {
    const perfis = [
      {
        nome: 'Energia solar fotovoltaica',
        palavras_chave:
          'energia solar, solar fotovoltaica, fotovoltaico, usina solar, microgeracao solar, microgeração solar, minigeracao solar, minigeração solar, painel solar, placa solar, modulo fotovoltaico, módulo fotovoltaico, sistema solar, geracao distribuida, geração distribuída, energia renovavel, energia renovável, kitsolar, kit solar',
        palavras_excluir:
          'seguro, lavagem, sonorizacao, sonorização, placa de sinalizacao, placa de sinalização, placa de identificacao, placa de identificação, luminaria, luminária, aquecedor solar, termossolar, manutencao de veiculo',
        ufs: 'RS',
        modalidades: '4,5,6,7,8,9,12',
        dias_retrospectiva: 5,
        ativo: true,
      },
      {
        nome: 'Carregador veicular e mobilidade elétrica',
        palavras_chave:
          'carregador veicular, estacao de recarga, estação de recarga, eletroposto, recarga de veiculo eletrico, recarga de veículo elétrico, veiculo eletrico, veículo elétrico, onibus eletrico, ônibus elétrico, mobilidade eletrica, mobilidade elétrica, wallbox',
        palavras_excluir: 'seguro, sonorizacao, sonorização, placa',
        ufs: 'RS',
        modalidades: '4,5,6,7,8,9,12',
        dias_retrospectiva: 5,
        ativo: true,
      },
      {
        nome: 'Iluminação pública e eficiência energética',
        palavras_chave:
          'iluminacao publica, iluminação pública, luminaria led, luminária led, eficiencia energetica, eficiência energética, retrofit de iluminacao, retrofit de iluminação, led publico',
        palavras_excluir:
          'sonorizacao, sonorização, evento, locacao de iluminacao, locação de iluminação',
        ufs: 'RS',
        modalidades: '4,5,6,7,8,9,12',
        dias_retrospectiva: 5,
        ativo: true,
      },
    ]
    const col = app.findCollectionByNameOrId('perfis_busca')
    for (let i = 0; i < perfis.length; i++) {
      const p = perfis[i]
      let existe = false
      try {
        app.findFirstRecordByData('perfis_busca', 'nome', p.nome)
        existe = true
      } catch (_) {}
      if (existe) continue
      const r = new Record(col)
      r.set('nome', p.nome)
      r.set('palavras_chave', p.palavras_chave)
      r.set('palavras_excluir', p.palavras_excluir)
      r.set('ufs', p.ufs)
      r.set('modalidades', p.modalidades)
      r.set('dias_retrospectiva', p.dias_retrospectiva)
      r.set('ativo', p.ativo)
      r.set('valor_min', 0)
      r.set('valor_max', 0)
      app.save(r)
    }
  },
  (app) => {
    app.db().newQuery('DELETE FROM perfis_busca').execute()
  },
)
