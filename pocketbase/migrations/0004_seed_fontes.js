// Catálogo de fontes monitoradas — o que entra, o que está bloqueado e por quê.
migrate(
  (app) => {
    const fontes = [
      {
        chave: 'pncp',
        nome: 'PNCP — Portal Nacional de Contratações Públicas',
        tipo: 'pncp',
        url: 'https://pncp.gov.br/api/consulta/v1',
        cobertura: 'Brasil inteiro: federal, estadual e municipal (Lei 14.133/2021)',
        ativa: true,
        status: 'ok',
        observacao:
          'API pública, sem chave. Fonte primária: todo edital da Lei 14.133 precisa estar aqui. Entrega itens e arquivos do edital.',
      },
      {
        chave: 'comprasgov',
        nome: 'Compras.gov.br — Dados Abertos',
        tipo: 'comprasgov',
        url: 'https://dadosabertos.compras.gov.br',
        cobertura: 'Compras federais (SISG) e catálogo CATMAT/CATSER',
        ativa: true,
        status: 'ok',
        observacao:
          'API sem chave para contratações federais e pesquisa de preço por item. Complementa o PNCP no detalhe federal.',
      },
      {
        chave: 'comprasrs',
        nome: 'Compras RS — Portal de Compras do Estado do RS',
        tipo: 'portal',
        url: 'https://www.compras.rs.gov.br',
        cobertura: 'Governo do Estado do Rio Grande do Sul',
        ativa: false,
        status: 'pendente',
        observacao:
          'Portal estadual do RS. Coleta por leitura de página, sem API pública divulgada.',
      },
      {
        chave: 'banrisul',
        nome: 'Pregão Banrisul',
        tipo: 'portal',
        url: 'https://pregaobanrisul.com.br',
        cobertura: 'Municípios e órgãos que usam o sistema Banrisul',
        ativa: true,
        status: 'ok',
        observacao:
          'Muito usado por prefeituras do RS. Os editais também aparecem no PNCP com o link de origem para cá.',
      },
      {
        chave: 'pcp',
        nome: 'Portal de Compras Públicas',
        tipo: 'portal',
        url: 'https://www.portaldecompraspublicas.com.br',
        cobertura: 'Municípios de todo o Brasil',
        ativa: true,
        status: 'ok',
        observacao: 'Segundo maior canal de origem dos pregões do RS no PNCP.',
      },
      {
        chave: 'bll',
        nome: 'BLL Compras',
        tipo: 'portal',
        url: 'https://bllcompras.com',
        cobertura: 'Municípios e consórcios',
        ativa: true,
        status: 'ok',
        observacao: 'Plataforma privada de pregão eletrônico; editais replicados no PNCP.',
      },
      {
        chave: 'bnc',
        nome: 'BNC Compras',
        tipo: 'portal',
        url: 'https://bnccompras.com',
        cobertura: 'Municípios e consórcios',
        ativa: true,
        status: 'ok',
        observacao: 'Plataforma privada de pregão eletrônico; editais replicados no PNCP.',
      },
      {
        chave: 'licitacoesbb',
        nome: 'Licitações-e (Banco do Brasil)',
        tipo: 'portal',
        url: 'https://licitacoes-e2.bb.com.br',
        cobertura: 'Todo o Brasil',
        ativa: true,
        status: 'ok',
        observacao:
          'Portal do BB. Bloqueia acesso automatizado; cobertura vem pelo link de origem do PNCP.',
      },
      {
        chave: 'cnet',
        nome: 'Comprasnet / CNET mobile (Serpro)',
        tipo: 'portal',
        url: 'https://cnetmobile.estaleiro.serpro.gov.br',
        cobertura: 'Compras federais',
        ativa: true,
        status: 'ok',
        observacao: 'Ambiente de pregão federal do Serpro.',
      },
      {
        chave: 'dou',
        nome: 'DOU — Diário Oficial da União',
        tipo: 'diario',
        url: 'https://www.in.gov.br',
        cobertura: 'Seção 3: avisos de licitação, extratos de contrato, editais',
        ativa: false,
        status: 'pendente',
        observacao:
          'Sem API JSON de consulta; o webservice oficial (WS-INCom) é só para publicar. Alternativa: base de dados abertos em XML/ZIP por mês ou leitura do INLABS.',
      },
      {
        chave: 'doers',
        nome: 'Diário Oficial do Estado do RS',
        tipo: 'diario',
        url: 'https://www.diariooficial.rs.gov.br',
        cobertura: 'Atos do Estado do RS',
        ativa: false,
        status: 'pendente',
        observacao: 'Leitura de página por data e seção.',
      },
      {
        chave: 'tcers',
        nome: 'TCE-RS — Licitações municipais',
        tipo: 'tribunal',
        url: 'https://licitacoes.tce.rs.gov.br',
        cobertura: 'Licitações dos municípios do RS declaradas ao Tribunal',
        ativa: false,
        status: 'pendente',
        observacao: 'Bloqueia acesso de datacenter; precisa de tratamento próprio.',
      },
    ]
    const col = app.findCollectionByNameOrId('fontes')
    for (let i = 0; i < fontes.length; i++) {
      const f = fontes[i]
      let existe = false
      try {
        app.findFirstRecordByData('fontes', 'chave', f.chave)
        existe = true
      } catch (_) {}
      if (existe) continue
      const r = new Record(col)
      r.set('chave', f.chave)
      r.set('nome', f.nome)
      r.set('tipo', f.tipo)
      r.set('url', f.url)
      r.set('cobertura', f.cobertura)
      r.set('ativa', f.ativa)
      r.set('status', f.status)
      r.set('observacao', f.observacao)
      r.set('total_editais', 0)
      app.save(r)
    }
  },
  (app) => {
    app.db().newQuery('DELETE FROM fontes').execute()
  },
)
