// Chamadas públicas de eficiência energética (PEE/ANEEL) e fomento verificadas
// em 10/12/2026 nas páginas oficiais de cada distribuidora/agente.
migrate(
  (app) => {
    const itens = [
      {
        titulo: 'PEE Celesc 2026 — Chamada Pública nº 1/2026',
        tipo: 'pee',
        promotor: 'Celesc Distribuição S.A.',
        abrangencia: 'Santa Catarina',
        ufs: 'SC',
        valor: 15000000,
        financia:
          'Projetos de eficiência energética nas classes industrial, residencial (condomínios), comércio e serviços, poder público, serviço público, rural e iluminação pública',
        abertura: '2026-12-01T00:00:00.000Z',
        encerra: '2027-01-29T00:00:00.000Z',
        status: 'aberta',
        link: 'https://pee.celesc.com.br/chamadas-publicas',
        edital: 'https://pee.celesc.com.br/chamadas-publicas',
        obs: 'R$ 7,5 mi para industrial e residencial e R$ 7,5 mi para as demais classes. Não aceita Baixa Renda, Educacional, Gestão Energética Municipal nem Projetos Piloto. Esclarecimentos por pee@celesc.com.br até 11/12/2026.',
      },
      {
        titulo: 'PEE Copel 2026 — Chamada Pública 011/2026',
        tipo: 'pee',
        promotor: 'Copel Distribuição S.A.',
        abrangencia: 'Paraná',
        ufs: 'PR',
        valor: 65000000,
        financia:
          'Melhoria de instalação e gestão energética em unidades consumidoras da Copel: industrial, condomínios, iluminação pública, comércio e serviços, poder público, rural e serviços públicos',
        abertura: '2026-11-23T00:00:00.000Z',
        encerra: '2027-01-22T00:00:00.000Z',
        status: 'aberta',
        link: 'https://www.copel.com/site/copel-distribuicao/eficiencia-energetica/',
        edital: 'https://www.copel.com/site/copel-distribuicao/eficiencia-energetica/',
        obs: 'R$ 35 mi industrial e R$ 30 mi iluminação pública, até R$ 1 mi por proposta. Entregas começam em 30/11/2026.',
      },
      {
        titulo: 'PEE Neoenergia 2026 — Chamada Pública GEE 001/2026',
        tipo: 'pee',
        promotor: 'Neoenergia (Elektro, Coelba, Pernambuco, Brasília e outras)',
        abrangencia: 'SP, BA, PE, DF e demais áreas de concessão',
        ufs: 'SP,BA,PE,DF,RN,PB',
        valor: 14000000,
        financia:
          'Diagnósticos e projetos de eficiência energética, incluindo energia solar fotovoltaica, modernização elétrica e armazenamento com baterias (BESS)',
        abertura: '2026-10-29T00:00:00.000Z',
        encerra: '2027-01-14T00:00:00.000Z',
        status: 'aberta',
        link: 'https://neoenergia.com/eficiencia-energetica/chamadas-publicas-de-projetos',
        edital: 'https://neoenergia.com/eficiencia-energetica/chamadas-publicas-de-projetos',
        obs: 'O edital cita expressamente solar fotovoltaico e BESS entre as ações elegíveis. Fase 1 é o pré-diagnóstico pelo portal; resultado parcial em 01/03/2027.',
      },
      {
        titulo: 'PEE CPFL / RGE 2026 — Chamada Pública 001/2026',
        tipo: 'pee',
        promotor: 'CPFL Energia — inclui RGE Sul',
        abrangencia: 'RS, SP',
        ufs: 'RS,SP',
        valor: 37054444,
        financia:
          'Projetos de eficiência energética nas UCs da RGE Sul e das CPFL, por tipologia (residencial condomínio, industrial, rural, iluminação pública, serviço público, comércio e serviços, poder público)',
        abertura: '2026-04-30T00:00:00.000Z',
        encerra: '2026-07-16T00:00:00.000Z',
        status: 'encerrada',
        link: 'https://www.grupocpfl.com.br/eficiencia-energetica/chamada-publica-energia',
        edital:
          'https://www.grupocpfl.com.br/sites/default/files/Edital%20CHAMADA%20PUBLICA%202026%20-%20CPFL%20ENERGIA6.pdf',
        obs: 'CPP 2026 encerrada em 16/07/2026; resultado divulgado em 29/10/2026. R$ 37.054.444 só para a RGE. Acompanhar a abertura da CPP 2027 — é a chamada que atende o RS.',
      },
      {
        titulo: 'PEE Cemig 2026 — Chamada Pública de Projetos',
        tipo: 'pee',
        promotor: 'Cemig Distribuição S.A.',
        abrangencia: 'Minas Gerais',
        ufs: 'MG',
        valor: 0,
        financia:
          'Projetos de eficiência energética: industrial, residencial em condomínios, comércio e serviços, poder público, serviços públicos, rural e iluminação pública',
        abertura: '2026-10-06T00:00:00.000Z',
        encerra: '2026-11-22T00:00:00.000Z',
        status: 'encerrada',
        link: 'https://www.cemig.com.br/chamada-publica/',
        edital:
          'https://www.cemig.com.br/chamada-publica/chamada-publica-programa-de-eficiencia-energetica-2026',
        obs: 'Encerrada em 22/11/2026. Fora da área da Delfos, mantida para referência de formato.',
      },
      {
        titulo: 'PEE Energisa 2026 — CPP 001/2026 (grupo)',
        tipo: 'pee',
        promotor: 'Energisa (MS, PB e demais distribuidoras do grupo)',
        abrangencia: 'MS, PB e outras áreas de concessão',
        ufs: 'MS,PB,RO,AC,SE,TO,MT,MG,SP,PR,RJ,ES,GO,RS',
        valor: 0,
        financia: 'Propostas de projeto de conservação e uso racional de energia elétrica (PEE)',
        abertura: '2026-10-07T00:00:00.000Z',
        encerra: '2026-12-31T00:00:00.000Z',
        status: 'analisar',
        link: 'https://www.energisa.com.br/eficiencia-energetica/chamadas-publicas',
        edital: 'https://www.energisa.com.br/eficiencia-energetica/chamadas-publicas',
        obs: 'Site bloqueia acesso automatizado (403); prazos confirmados nos editais em PDF publicados em out/2026. Conferir a data de encerramento no site.',
      },
    ]

    const col = app.findCollectionByNameOrId('oportunidades')
    for (let i = 0; i < itens.length; i++) {
      const it = itens[i]
      let existe = null
      try {
        existe = app.findFirstRecordByData('oportunidades', 'titulo', it.titulo)
      } catch (_) {
        existe = null
      }
      if (existe) continue
      const r = new Record(col)
      r.set('titulo', it.titulo)
      r.set('tipo', it.tipo)
      r.set('promotor', it.promotor)
      r.set('abrangencia', it.abrangencia)
      r.set('ufs', it.ufs)
      if (it.valor) r.set('valor_disponivel', it.valor)
      r.set('o_que_financia', it.financia)
      r.set('data_abertura', it.abertura)
      r.set('data_encerramento', it.encerra)
      r.set('status', it.status)
      r.set('link', it.link)
      r.set('link_edital', it.edital)
      r.set('observacao', it.obs)
      r.set('verificado_em', '2026-12-10T00:00:00.000Z')
      app.save(r)
    }
  },
  (app) => {
    app.db().newQuery('DELETE FROM oportunidades').execute()
  },
)
