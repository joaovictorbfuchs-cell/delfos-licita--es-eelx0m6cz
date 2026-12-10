import pb from '@/lib/pocketbase/client'

export type Edital = {
  id: string
  chave_unica: string
  fonte: string
  numero_controle: string
  orgao: string
  cnpj_orgao: string
  esfera: string
  uf: string
  municipio: string
  objeto: string
  valor_estimado: number
  modalidade: string
  modo_disputa: string
  data_publicacao: string
  data_abertura: string
  data_encerramento: string
  link_origem: string
  link_processo: string
  situacao: string
  srp: boolean
  aderente: boolean
  score: number
  palavras_casadas: string[] | null
  perfis: string[] | null
  status: string
  observacao: string
  itens: unknown[] | null
  anexos: { titulo: string; tipo: string; url: string }[] | null
  detalhe_em: string
  created: string
  updated: string
}

export type Perfil = {
  id: string
  nome: string
  palavras_chave: string
  palavras_excluir: string
  ufs: string
  modalidades: string
  valor_min: number
  valor_max: number
  dias_retrospectiva: number
  ativo: boolean
}

export type Fonte = {
  id: string
  chave: string
  nome: string
  tipo: string
  url: string
  cobertura: string
  ativa: boolean
  status: string
  observacao: string
  ultima_coleta: string
  total_editais: number
}

export type Execucao = {
  id: string
  inicio: string
  fim: string
  status: string
  modo: string
  requisicoes: number
  encontrados: number
  novos: number
  aderentes: number
  atualizados: number
  erro: string
  detalhe: string
  created: string
}

export async function listarEditais(opts: {
  status?: string
  busca?: string
  uf?: string
  servico?: string
  soAderentes?: boolean
  pagina?: number
  porPagina?: number
}) {
  const { status, busca, uf, servico, soAderentes, pagina = 1, porPagina = 20 } = opts
  const filtros: string[] = []
  if (status && status !== 'todos') filtros.push(`status = "${status}"`)
  if (uf && uf !== 'todos') filtros.push(`uf = "${uf}"`)
  if (soAderentes) filtros.push('aderente = true')
  if (servico) filtros.push(`perfis ~ "${servico.replace(/"/g, '')}"`)
  if (busca && busca.trim().length >= 3) {
    const t = busca.trim().replace(/"/g, '')
    filtros.push(`(objeto ~ "${t}" || orgao ~ "${t}" || municipio ~ "${t}")`)
  }
  const filter = filtros.length ? filtros.join(' && ') : ''
  const lista = await pb.collection('editais').getList<Edital>(pagina, porPagina, {
    filter,
    sort: '-data_publicacao',
  })
  return lista
}

export async function contarEditais(filter: string) {
  const l = await pb.collection('editais').getList<Edital>(1, 1, { filter })
  return l.totalItems
}

export async function mudarStatus(id: string, status: string) {
  return pb.collection('editais').update<Edital>(id, { status })
}

export async function pedirDetalhe(id: string) {
  return pb.send(`/backend/v1/licitacoes/${id}/detalhe`, { method: 'POST' })
}

export async function listarPerfis() {
  return pb.collection('perfis_busca').getFullList<Perfil>({ sort: 'nome' })
}

export async function salvarPerfil(p: Partial<Perfil> & { id?: string }) {
  if (p.id) {
    const { id, ...resto } = p
    return pb.collection('perfis_busca').update<Perfil>(id, resto)
  }
  return pb.collection('perfis_busca').create<Perfil>(p)
}

export async function listarFontes() {
  return pb.collection('fontes').getFullList<Fonte>({ sort: 'nome' })
}

export async function listarExecucoes() {
  return pb.collection('execucoes_coleta').getList<Execucao>(1, 15, { sort: '-inicio' })
}

export async function rodarColeta(maxRequisicoes = 12) {
  return pb.send('/backend/v1/licitacoes/coletar', {
    method: 'POST',
    body: { max_requisicoes: maxRequisicoes },
  })
}

export async function reprocessar() {
  return pb.send('/backend/v1/licitacoes/reprocessar', { method: 'POST' })
}

export function moeda(v: number | null | undefined) {
  if (!v) return '—'
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
}

export function dataBR(v: string | null | undefined) {
  if (!v) return '—'
  const d = new Date(v)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' })
}

export function diasAte(v: string | null | undefined) {
  if (!v) return null
  const d = new Date(v)
  if (isNaN(d.getTime())) return null
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  d.setHours(0, 0, 0, 0)
  return Math.round((d.getTime() - hoje.getTime()) / 86400000)
}
