import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Search,
  RefreshCw,
  ExternalLink,
  Star,
  Loader2,
  FileText,
  Paperclip,
  MapPin,
  CalendarClock,
  ThumbsDown,
  ThumbsUp,
  Eye,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { useToast } from '@/hooks/use-toast'
import {
  Edital,
  dataBR,
  diasAte,
  listarEditais,
  moeda,
  mudarStatus,
  pedirDetalhe,
  contarEditais,
  rodarColeta,
  listarPerfis,
  Perfil,
} from '@/lib/licitacoes'

// Quando você decide, o cartão sai da lista que está vendo — é o que faz o
// botão ter efeito visível. Ele não some do app: vai para o filtro de status
// correspondente (Descartados, Em análise, Participando).
function saiDaLista(filtro: string, novo: string) {
  if (filtro === 'todos') return true
  return filtro !== novo
}

const STATUS = [
  { valor: 'todos', rotulo: 'Todos' },
  { valor: 'novo', rotulo: 'Novos' },
  { valor: 'analisar', rotulo: 'Em análise' },
  { valor: 'participando', rotulo: 'Participando' },
  { valor: 'descartado', rotulo: 'Descartados' },
  { valor: 'encerrado', rotulo: 'Encerrados' },
]

const UFS = ['todos', 'RS', 'SC', 'PR', 'SP', 'MG', 'RJ', 'BA', 'GO', 'PE', 'CE', 'DF']

export default function Triagem() {
  const { toast } = useToast()
  const [editais, setEditais] = useState<Edital[]>([])
  const [total, setTotal] = useState(0)
  const [pagina, setPagina] = useState(1)
  const [carregando, setCarregando] = useState(true)
  const [coletando, setColetando] = useState(false)
  const [busca, setBusca] = useState('')
  const [status, setStatus] = useState('todos')
  const [uf, setUf] = useState('todos')
  const [servico, setServico] = useState('todos')
  const [perfis, setPerfis] = useState<Perfil[]>([])
  const [avisos, setAvisos] = useState<{
    total: number
    novos: any[]
    vencendo: any[]
    chamadas: any[]
  } | null>(null)
  const [progresso, setProgresso] = useState<{
    uf?: string
    pagina?: number
    total_paginas?: number
    voltas?: number
    editais?: number
  } | null>(null)
  const [soAderentes, setSoAderentes] = useState(true)
  const [numeros, setNumeros] = useState({ novos: 0, analisar: 0, participando: 0, total: 0 })
  const [aberto, setAberto] = useState<Edital | null>(null)
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(false)

  const carregar = useCallback(async () => {
    setCarregando(true)
    try {
      const lista = await listarEditais({
        status,
        busca,
        uf,
        soAderentes,
        pagina,
        porPagina: 20,
        servico: servico === 'todos' ? undefined : servico,
      })
      setEditais(lista.items)
      setTotal(lista.totalItems)
    } catch (err) {
      toast({
        title: 'Não consegui carregar os editais',
        description: String(err),
        variant: 'destructive',
      })
    } finally {
      setCarregando(false)
    }
  }, [status, busca, uf, soAderentes, pagina, servico, toast])

  const carregarNumeros = useCallback(async () => {
    try {
      const [novos, analisar, participando, todos] = await Promise.all([
        contarEditais('status = "novo" && aderente = true'),
        contarEditais('status = "analisar"'),
        contarEditais('status = "participando"'),
        contarEditais('aderente = true'),
      ])
      setNumeros({ novos, analisar, participando, total: todos })
    } catch {
      /* silencioso: os números são informativos */
    }
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  useEffect(() => {
    carregarNumeros()
  }, [carregarNumeros])

  useEffect(() => {
    carregarProgresso()
    carregarAvisos()
    const t = setInterval(() => {
      carregarProgresso()
      carregarAvisos()
    }, 30000)
    return () => clearInterval(t)
  }, [])

  async function carregarAvisos() {
    try {
      const pb = (await import('@/lib/pocketbase/client')).default
      const r = await pb.send('/backend/v1/licitacoes/avisos', { method: 'GET' })
      setAvisos(r)
    } catch {
      setAvisos(null)
    }
  }

  async function carregarProgresso() {
    try {
      const pb = (await import('@/lib/pocketbase/client')).default
      const r = await pb.send('/backend/v1/licitacoes/progresso', { method: 'GET' })
      setProgresso(r)
    } catch {
      setProgresso(null)
    }
  }

  useEffect(() => {
    listarPerfis()
      .then((p) => setPerfis(p.filter((x) => x.ativo)))
      .catch(() => setPerfis([]))
  }, [])

  async function rodarAgora() {
    setColetando(true)
    try {
      const r = (await rodarColeta(14)) as {
        lidos?: number
        novos?: number
        aguarde?: boolean
      }
      toast({
        title: r.aguarde ? 'Aguarde alguns segundos' : 'Varredura executada',
        description: r.aguarde
          ? 'Ela roda sozinha a cada 5 minutos; este botão só antecipa uma rodada.'
          : `${r.lidos ?? 0} editais lidos, ${r.novos ?? 0} novos aderentes.`,
      })
      await Promise.all([carregar(), carregarNumeros()])
    } catch (err) {
      toast({ title: 'A coleta falhou', description: String(err), variant: 'destructive' })
    } finally {
      setColetando(false)
    }
  }

  async function abrirDetalhe(e: Edital) {
    setAberto(e)
    if (e.detalhe_em) return
    setCarregandoDetalhe(true)
    try {
      await pedirDetalhe(e.id)
      const lista = await listarEditais({
        status,
        busca,
        uf,
        soAderentes,
        pagina,
        porPagina: 20,
        servico: servico === 'todos' ? undefined : servico,
      })
      const atualizado = lista.items.find((i) => i.id === e.id)
      if (atualizado) setAberto(atualizado)
      setEditais(lista.items)
    } catch (err) {
      toast({
        title: 'Não consegui buscar itens e anexos',
        description: String(err),
        variant: 'destructive',
      })
    } finally {
      setCarregandoDetalhe(false)
    }
  }

  async function definirStatus(e: Edital, novo: string) {
    try {
      await mudarStatus(e.id, novo)
      // o servidor confirmou; agora a tela precisa refletir, não só o banco
      const sai = saiDaLista(status, novo)
      if (sai) {
        setEditais((antes) => antes.filter((i) => i.id !== e.id))
        setTotal((n) => Math.max(0, n - 1))
      } else {
        setEditais((antes) => antes.map((i) => (i.id === e.id ? { ...i, status: novo } : i)))
      }
      if (aberto && aberto.id === e.id) {
        setAberto(sai ? null : { ...aberto, status: novo })
      }
      carregarNumeros()
      const rotulo: Record<string, string> = {
        novo: 'de volta em Novos',
        analisar: 'em Em análise',
        participando: 'em Participando',
        descartado: 'em Descartados',
        encerrado: 'em Encerrados',
      }
      toast({
        title: 'Salvo',
        description:
          (rotulo[novo] || novo) + (sai ? ' — saiu desta lista' : ' — continua nesta lista'),
      })
    } catch (err) {
      toast({ title: 'Não consegui salvar', description: String(err), variant: 'destructive' })
    }
  }

  const paginas = useMemo(() => Math.max(1, Math.ceil(total / 20)), [total])

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card className="border-emerald-200 bg-emerald-50/60 p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-emerald-700">
            Novos aderentes
          </p>
          <p className="mt-1 text-2xl font-semibold text-emerald-900">{numeros.novos}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Em análise
          </p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">{numeros.analisar}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Participando
          </p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">{numeros.participando}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">No radar</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">{numeros.total}</p>
        </Card>
      </div>

      {avisos && avisos.total > 0 && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3">
          <p className="text-xs font-semibold text-amber-900">
            Precisa da sua atenção agora ({avisos.total})
          </p>
          <ul className="mt-2 space-y-1.5">
            {avisos.vencendo.slice(0, 4).map((a) => (
              <li key={a.id} className="flex flex-wrap items-baseline gap-x-2 text-[11px]">
                <span className="rounded bg-rose-600 px-1.5 py-0.5 font-semibold text-white">
                  vence {String(a.data_abertura || '').substring(8, 10)}/
                  {String(a.data_abertura || '').substring(5, 7)}
                </span>
                <span className="font-medium text-slate-800">{a.orgao}</span>
                <span className="text-slate-600">{String(a.objeto || '').substring(0, 80)}</span>
                <span className="text-slate-500">
                  {a.uf}
                  {a.municipio ? ' · ' + a.municipio : ''}
                </span>
              </li>
            ))}
            {avisos.chamadas.slice(0, 3).map((c) => (
              <li key={c.id} className="flex flex-wrap items-baseline gap-x-2 text-[11px]">
                <span className="rounded bg-emerald-700 px-1.5 py-0.5 font-semibold text-white">
                  chamada
                </span>
                <span className="font-medium text-slate-800">{c.titulo}</span>
                <span className="text-slate-600">
                  {c.ufs} · encerra {String(c.data_encerramento || '').substring(8, 10)}/
                  {String(c.data_encerramento || '').substring(5, 7)}
                </span>
              </li>
            ))}
            {avisos.novos.length > 0 && (
              <li className="text-[11px] text-slate-600">
                {avisos.novos.length} edital(is) novo(s) nas últimas 24h — estão na lista abaixo.
              </li>
            )}
          </ul>
        </div>
      )}

      {progresso && (
        <p className="rounded-md bg-slate-100 px-3 py-1.5 text-[11px] text-slate-600">
          Varredura em {progresso.uf || '—'} · página {progresso.pagina || 0}
          {progresso.total_paginas ? ' de ' + progresso.total_paginas : ''} ·{' '}
          {progresso.voltas || 0} voltas completas · {progresso.editais || 0} editais no radar
        </p>
      )}

      <div className="flex flex-wrap items-end gap-3 rounded-lg border bg-white p-3">
        <div className="min-w-[240px] flex-1">
          <label className="mb-1 block text-[11px] font-medium text-slate-500">
            Buscar no objeto, órgão ou cidade
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              value={busca}
              onChange={(ev) => {
                setBusca(ev.target.value)
                setPagina(1)
              }}
              placeholder="solar, carregador, Erechim…"
              className="pl-8"
            />
          </div>
        </div>
        <div className="w-36">
          <label className="mb-1 block text-[11px] font-medium text-slate-500">Status</label>
          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v)
              setPagina(1)
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS.map((s) => (
                <SelectItem key={s.valor} value={s.valor}>
                  {s.rotulo}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="w-64">
          <label className="mb-1 block text-[11px] font-medium text-slate-500">Serviço</label>
          <Select
            value={servico}
            onValueChange={(v) => {
              setServico(v)
              setPagina(1)
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os serviços</SelectItem>
              {perfis.map((p) => (
                <SelectItem key={p.id} value={p.nome}>
                  {p.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="w-24">
          <label className="mb-1 block text-[11px] font-medium text-slate-500">Estado</label>
          <Select
            value={uf}
            onValueChange={(v) => {
              setUf(v)
              setPagina(1)
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {UFS.map((u) => (
                <SelectItem key={u} value={u}>
                  {u === 'todos' ? 'Todos' : u}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <label className="flex items-center gap-2 pb-2 text-xs text-slate-600">
          <Switch
            checked={soAderentes}
            onCheckedChange={(v) => {
              setSoAderentes(v)
              setPagina(1)
            }}
          />
          Só aderentes
        </label>
        <Button variant="outline" onClick={rodarAgora} disabled={coletando} className="ml-auto">
          {coletando ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="mr-2 h-4 w-4" />
          )}
          Buscar agora
        </Button>
      </div>

      {carregando ? (
        <div className="flex items-center justify-center py-16 text-sm text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> carregando editais…
        </div>
      ) : editais.length === 0 ? (
        <Card className="py-16 text-center text-sm text-slate-500">
          Nenhum edital com esse filtro. Rode uma busca ou amplie os filtros de interesse.
        </Card>
      ) : (
        <div className="space-y-2">
          {editais.map((e) => {
            const prazo = diasAte(e.data_encerramento)
            return (
              <Card key={e.id} className="p-4 transition-shadow hover:shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {e.aderente && (
                        <Badge className="bg-emerald-600 hover:bg-emerald-600">
                          <Star className="mr-1 h-3 w-3" /> aderente
                        </Badge>
                      )}
                      {e.esfera && <Badge variant="outline">{rotuloEsfera(e.esfera)}</Badge>}
                      {e.srp && <Badge variant="secondary">registro de preços</Badge>}
                      {status !== 'todos' && <Badge variant="outline">{e.status}</Badge>}
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm font-medium text-slate-900">
                      {e.objeto}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="font-medium text-slate-700">{e.orgao}</span>
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {e.municipio}
                        {e.uf ? '/' + e.uf : ''}
                      </span>
                      <span className="flex items-center gap-1">
                        <CalendarClock className="h-3 w-3" />
                        encerra {dataBR(e.data_encerramento)}
                        {prazo !== null && prazo >= 0 && (
                          <span
                            className={
                              prazo <= 3 ? 'font-semibold text-rose-600' : 'text-slate-500'
                            }
                          >
                            ({prazo === 0 ? 'hoje' : prazo + 'd'})
                          </span>
                        )}
                      </span>
                      <span>{moeda(e.valor_estimado)}</span>
                      <span className="text-slate-400">{e.modalidade}</span>
                    </div>
                    {e.perfis && e.perfis.length > 0 && (
                      <p className="mt-1.5 flex flex-wrap gap-1">
                        {(e.perfis as string[]).map((pf) => (
                          <Badge key={pf} variant="secondary" className="font-normal">
                            {pf}
                          </Badge>
                        ))}
                      </p>
                    )}
                    {e.palavras_casadas && e.palavras_casadas.length > 0 && (
                      <p className="mt-1.5 text-[11px] text-emerald-700">
                        casou: {e.palavras_casadas.slice(0, 5).join(' · ')}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button size="sm" variant="ghost" onClick={() => abrirDetalhe(e)}>
                      <Eye className="mr-1 h-4 w-4" /> ver
                    </Button>
                    <Button
                      size="sm"
                      variant={e.status === 'analisar' ? 'default' : 'outline'}
                      onClick={() => definirStatus(e, 'analisar')}
                    >
                      analisar
                    </Button>
                    <Button
                      size="sm"
                      variant={e.status === 'participando' ? 'default' : 'outline'}
                      className={
                        e.status === 'participando' ? 'bg-emerald-600 hover:bg-emerald-700' : ''
                      }
                      onClick={() => definirStatus(e, 'participando')}
                    >
                      <ThumbsUp className="mr-1 h-3.5 w-3.5" /> disputar
                    </Button>
                    <Button
                      size="sm"
                      variant={e.status === 'descartado' ? 'secondary' : 'ghost'}
                      className="text-slate-500"
                      onClick={() => definirStatus(e, 'descartado')}
                    >
                      <ThumbsDown className="mr-1 h-3.5 w-3.5" /> descartar
                    </Button>
                  </div>
                </div>
              </Card>
            )
          })}
          <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
            <span>
              {total} editais · página {pagina} de {paginas}
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={pagina <= 1}
                onClick={() => setPagina((p) => p - 1)}
              >
                anterior
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={pagina >= paginas}
                onClick={() => setPagina((p) => p + 1)}
              >
                próxima
              </Button>
            </div>
          </div>
        </div>
      )}

      <Sheet open={!!aberto} onOpenChange={(v) => !v && setAberto(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          {aberto && (
            <>
              <SheetHeader>
                <SheetTitle className="pr-6 text-left text-base">{aberto.objeto}</SheetTitle>
                <SheetDescription className="text-left">
                  {aberto.orgao} · {aberto.municipio}
                  {aberto.uf ? '/' + aberto.uf : ''} · {aberto.modalidade}
                </SheetDescription>
              </SheetHeader>

              <div className="mt-4 space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <Info rotulo="Valor estimado" valor={moeda(aberto.valor_estimado)} />
                  <Info rotulo="Publicado" valor={dataBR(aberto.data_publicacao)} />
                  <Info rotulo="Abertura" valor={dataBR(aberto.data_abertura)} />
                  <Info rotulo="Encerra" valor={dataBR(aberto.data_encerramento)} />
                </div>

                <div className="flex flex-wrap gap-2">
                  {aberto.link_origem && (
                    <Button size="sm" variant="outline" asChild>
                      <a href={aberto.link_origem} target="_blank" rel="noreferrer">
                        <ExternalLink className="mr-1 h-4 w-4" /> portal do pregão
                      </a>
                    </Button>
                  )}
                  <Button size="sm" variant="outline" asChild>
                    <a
                      href={
                        'https://pncp.gov.br/app/editais/' +
                        aberto.numero_controle.replace(/\//g, '-')
                      }
                      target="_blank"
                      rel="noreferrer"
                    >
                      <ExternalLink className="mr-1 h-4 w-4" /> ver no PNCP
                    </a>
                  </Button>
                  <Button size="sm" onClick={() => definirStatus(aberto, 'participando')}>
                    <ThumbsUp className="mr-1 h-4 w-4" /> vou disputar
                  </Button>
                </div>

                <section>
                  <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <Paperclip className="h-3.5 w-3.5" /> Anexos do edital
                  </h4>
                  {carregandoDetalhe ? (
                    <p className="text-xs text-slate-500">buscando no PNCP…</p>
                  ) : aberto.anexos && aberto.anexos.length > 0 ? (
                    <ul className="space-y-1">
                      {aberto.anexos.map((a, i) => (
                        <li key={i}>
                          <a
                            href={a.url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-1.5 text-xs text-blue-700 hover:underline"
                          >
                            <FileText className="h-3.5 w-3.5" /> {a.titulo || a.tipo || 'documento'}
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Nenhum anexo listado no PNCP para esta contratação.
                    </p>
                  )}
                </section>

                <section>
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Itens da contratação
                  </h4>
                  {aberto.itens && aberto.itens.length > 0 ? (
                    <div className="space-y-1.5">
                      {(aberto.itens as Record<string, unknown>[]).slice(0, 12).map((it, i) => (
                        <div key={i} className="rounded border p-2 text-xs">
                          <p className="font-medium text-slate-800">{String(it.descricao || '')}</p>
                          <p className="text-slate-500">
                            {String(it.quantidade ?? '')} {String(it.unidade ?? '')} ·{' '}
                            {moeda(Number(it.valor_unitario || 0))} unit ·{' '}
                            {String(it.criterio || '')}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Abra os itens com “ver” para carregar do PNCP.
                    </p>
                  )}
                </section>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}

function Info({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="rounded-md border bg-slate-50 px-2.5 py-2">
      <p className="text-[10px] uppercase tracking-wide text-slate-500">{rotulo}</p>
      <p className="text-sm font-medium text-slate-800">{valor}</p>
    </div>
  )
}

function rotuloEsfera(e: string) {
  if (e === 'F') return 'federal'
  if (e === 'E') return 'estadual'
  if (e === 'M') return 'municipal'
  if (e === 'N') return 'outro poder'
  return e
}
