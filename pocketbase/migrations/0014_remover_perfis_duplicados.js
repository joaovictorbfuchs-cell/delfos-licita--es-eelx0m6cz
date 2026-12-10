// Remove os 3 filtros antigos que ficaram duplicados depois de 0013
// (os novos têm nome diferente e formato de grupo com '|' e ';').
migrate(
  (app) => {
    const antigos = ['Energia solar fotovoltaica', 'Carregador veicular e mobilidade elétrica']
    for (let i = 0; i < antigos.length; i++) {
      let r
      try {
        r = app.findFirstRecordByData('perfis_busca', 'nome', antigos[i])
      } catch (_) {
        r = null
      }
      if (r) app.delete(r)
    }
  },
  (app) => {},
)
