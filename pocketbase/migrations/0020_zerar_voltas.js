// Zera o contador de voltas, que estava inflado: a frente federal e as
// desistências de UF contavam como volta completa, chegando a 416 sem que uma
// única passada por RS, SC e PR tivesse terminado.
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
    r.set('valor', JSON.stringify(st))
    app.save(r)
  },
  (app) => {},
)
