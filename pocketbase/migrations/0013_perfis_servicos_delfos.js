// Substitui os 3 filtros iniciais pelos 9 que cobrem os serviços da Delfos.
// Formato da regra em `palavras_chave`:
//   grupos separados por ';' — TODOS os grupos precisam casar (E lógico);
//   termos dentro do grupo separados por '|' — basta um casar (OU lógico).
// `palavras_excluir`: se qualquer termo aparecer no objeto, o edital sai.
migrate(
  (app) => {
    const regras = [
      {
        nome: 'Energia solar — projeto e instalação',
        palavras_chave:
          'energia solar|solar fotovoltaica|fotovoltaic|usina solar|microgeracao solar|minigeracao solar|geracao distribuida|painel solar|placa solar|modulo fotovoltaic|sistema fotovoltaic',
        palavras_excluir:
          'seguro, lavagem veicular, sonorizacao, placa de sinalizacao, placa de identificacao, aquecedor solar, termossolar',
        ordem: 1,
      },
      {
        nome: 'Manutenção de sistema de energia solar',
        palavras_chave:
          'energia solar|fotovoltaic|usina solar|painel solar|placa solar|modulo fotovoltaic|sistema fotovoltaic|geracao distribuida;manutencao|limpeza|lavagem|higienizacao|conservacao|operacao e manutencao|o&m|reparo|corretiva|preventiva|inspecao',
        palavras_excluir: 'seguro, sonorizacao, aquecedor solar, termossolar',
        ordem: 2,
      },
      {
        nome: 'Limpeza de placas solares',
        palavras_chave:
          'placa solar|placas solares|painel solar|paineis solares|modulo fotovoltaic|modulos fotovoltaicos|usina solar|usina fotovoltaica|energia solar|sistema fotovoltaic;limpeza|lavagem|higienizacao|remocao de sujeira|limpeza tecnica',
        palavras_excluir: 'seguro, lavagem veicular, lavagem de veiculo',
        ordem: 3,
      },
      {
        nome: 'Baterias, sistema híbrido e off-grid',
        palavras_chave:
          'bateria|baterias|banco de baterias|armazenamento de energia|bess|sistema hibrido|hibrido solar|off-grid|off grid|offgrid|grid zero|backup de energia|independencia energetica',
        palavras_excluir: 'material de limpeza, materiais de higiene, material escolar, pilhas',
        ordem: 4,
      },
      {
        nome: 'Laudo de SPDA',
        palavras_chave:
          'spda|para-raios|para raios|descargas atmosfericas|aterramento|malha de terra|nbr 5419|protecao contra descargas|potencial de terra',
        palavras_excluir: '',
        ordem: 5,
      },
      {
        nome: 'Manutenção de subestação',
        palavras_chave:
          'subestacao|cabine primaria|transformador|ramal de entrada|entrada de energia|posto de transformacao|protecao eletrica;manutencao|inspecao|ensaio|laudo|comissionamento|preventiva|corretiva|limpeza|substituicao|reforma|adequacao|ampliacao',
        palavras_excluir: 'pavimentacao, recapeamento',
        ordem: 6,
      },
      {
        nome: 'Inspeção aérea com drone e termovisor',
        palavras_chave:
          'drone|drones|aeronave remotamente pilotada|termografia|termovisor|camera termica|imagem termica|inspecao aerea',
        palavras_excluir: 'mamografia, medicina, veterinaria, pulverizacao agricola, pulverizacao',
        ordem: 7,
      },
      {
        nome: 'Carregadores veiculares e mobilidade elétrica',
        palavras_chave:
          'carregador veicular|carregadores veiculares|estacao de recarga|eletroposto|recarga de veiculo eletrico|veiculo eletrico|onibus eletrico|mobilidade eletrica|wallbox|ponto de recarga',
        palavras_excluir: 'seguro, sonorizacao',
        ordem: 8,
      },
      {
        nome: 'Iluminação pública e eficiência energética',
        palavras_chave:
          'iluminacao publica|luminaria led|luminarias publicas|retrofit de iluminacao|modernizacao da iluminacao publica|telegestao|eficiencia energetica',
        palavras_excluir: 'sonorizacao, locacao de iluminacao, evento',
        ordem: 9,
      },
    ]

    const col = app.findCollectionByNameOrId('perfis_busca')
    for (let i = 0; i < regras.length; i++) {
      const r = regras[i]
      let rec = null
      try {
        rec = app.findFirstRecordByData('perfis_busca', 'nome', r.nome)
      } catch (_) {
        rec = null
      }
      if (!rec) rec = new Record(col)
      rec.set('nome', r.nome)
      rec.set('palavras_chave', r.palavras_chave)
      rec.set('palavras_excluir', r.palavras_excluir)
      rec.set('ufs', 'RS,SC,PR')
      rec.set('modalidades', '4,5,6,7,8,9,12')
      rec.set('dias_retrospectiva', 5)
      rec.set('ativo', true)
      rec.set('valor_min', 0)
      rec.set('valor_max', 0)
      app.save(rec)
    }
  },
  (app) => {},
)
