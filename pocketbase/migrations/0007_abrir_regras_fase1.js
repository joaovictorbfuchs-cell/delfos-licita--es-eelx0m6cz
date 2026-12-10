// Fase 1: leitura e triagem abertas (dado público de licitação), escrita de
// configuração aberta para o operador. Login obrigatório entra antes de publicar.
migrate(
  (app) => {
    const abre = (nome, permitirEscrita) => {
      const col = app.findCollectionByNameOrId(nome)
      col.listRule = ''
      col.viewRule = ''
      col.createRule = permitirEscrita ? '' : null
      col.updateRule = permitirEscrita ? '' : null
      col.deleteRule = null
      app.save(col)
    }
    abre('editais', true)
    abre('perfis_busca', true)
    abre('execucoes_coleta', false)
    abre('fontes', true)
    abre('estado_coleta', false)
  },
  (app) => {
    const fecha = (nome) => {
      const col = app.findCollectionByNameOrId(nome)
      col.listRule = "@request.auth.id != ''"
      col.viewRule = "@request.auth.id != ''"
      col.createRule = "@request.auth.id != ''"
      col.updateRule = "@request.auth.id != ''"
      col.deleteRule = null
      app.save(col)
    }
    fecha('editais')
    fecha('perfis_busca')
    fecha('execucoes_coleta')
    fecha('fontes')
    fecha('estado_coleta')
  },
)
