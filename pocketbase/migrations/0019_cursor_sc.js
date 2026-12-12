// O cursor antigo passou do fim da lista de UFs (uf: 3 num array de 3) por causa
// de uma desistência que pulava o SC inteiro. Zera a contagem de voltas, que
// ficou inflada pelo defeito, e recoloca a varredura em Santa Catarina, que
// nunca chegou a ser lida.
migrate(
  (app) => {
    let r = null
    try {
      r = app.findFirstRecordByData('estado_coleta', 'chave', 'cursor_v3')
    } catch (err) {
      return
    }
    const st = JSON.parse(r.getString('valor') || '{}')
    st.ciclo = 0
    st.prop = { uf: 1, p: 1, tent: 0 }
    r.set('valor', JSON.stringify(st))
    app.save(r)
  },
  (app) => {},
)
