//
// DIAGNÓSTICO TEMPORÁRIO — 16/12/2026
// GET /backend/v1/diag/quem?secret=...
// Lista usuários (mascarados) e diz se os e-mails conhecidos existem.
//
routerAdd('GET', '/backend/v1/diag/quem-sou-eu', (e) => {
  let seg = ''
  try {
    seg = String($secrets.get('DIAG_QUEM_SECRET') || '')
  } catch (_) {}
  let rec = ''
  try {
    rec = String(e.request.url.query().get('secret') || '')
  } catch (_) {}
  if (!seg || rec !== seg) return e.json(401, { ok: false, erro: 'nao autorizado' })

  const app = e.app
  const lista = []
  try {
    const rs = app.findRecordsByFilter('users', "id != ''", 'created', 200, 0)
    for (let i = 0; i < rs.length; i++) {
      const em = String(rs[i].get('email') || '')
      const p = em.split('@')
      lista.push((p[0] || '').substring(0, 3) + '***@' + (p[1] || ''))
    }
  } catch (err) {
    return e.json(500, { ok: false, erro: String(err) })
  }

  const alvos = ['joaovictorbfuchs@gmail.com', 'joao@delfosengenharia.com.br', 'joao@delfos.eng.br']
  const existe = {}
  for (let i = 0; i < alvos.length; i++) {
    try {
      app.findAuthRecordByEmail('users', alvos[i])
      existe[alvos[i]] = true
    } catch (_) {
      existe[alvos[i]] = false
    }
  }

  return e.json(200, { ok: true, total: lista.length, emails: lista, existe: existe })
})
