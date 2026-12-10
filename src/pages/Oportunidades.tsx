import { useEffect, useMemo, useState } from 'react'
import { CalendarClock, ExternalLink, Loader2, Sparkles } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'

type Oportunidade = {
  id: string
  titulo: string
  tipo: string
  promotor: string
  abrangencia: string
  ufs: string
  valor_disponivel: number
  o_que_financia: string
  data_abertura: string
  data_encerramento: string
  status: string
  link: string
  link_edital: string
  observacao: string
  verificado_em: string
}

const ROTULO_TIPO: Record<string, string> = {
  pee: 'eficiência energética',
  universidade: 'universidade / instituto federal',
  ppp: 'PPP',
  fomento: 'fomento',
  outro: 'outro',
}

function moeda(v: number) {
  if (!v) return 'valor não divulgado'
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
}

function dataBR(v: string) {
  if (!v) return '—'
  const d = new Date(v)
  return isNaN(d.getTime()) ? '—' : d.toLocaleDateString('pt-BR')
}

export default function Oportunidades() {
  const { toast } = useToast()
  const [itens, setItens] = useState<Oportunidade[]>([])
  const [carregando, setCarregando] = useState(true)
  const [filtro, setFiltro] = useState<'abertas' | 'todas'>('abertas')

  useEffect(() => {
    pb.collection('oportunidades')
      .getFullList<Oportunidade>({ sort: 'data_encerramento' })
      .then(setItens)
      .catch((err) =>
        toast({ title: 'Erro ao carregar', description: String(err), variant: 'destructive' }),
      )
      .finally(() => setCarregando(false))
  }, [toast])

  const lista = useMemo(() => {
    if (filtro === 'todas') return itens
    return itens.filter((i) => i.status === 'aberta' || i.status === 'analisar')
  }, [itens, filtro])

  const abertas = itens.filter((i) => i.status === 'aberta').length
  const valor = itens
    .filter((i) => i.status === 'aberta')
    .reduce((s, i) => s + (i.valor_disponivel || 0), 0)

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">Chamadas públicas e fomento</h1>
        <p className="text-xs text-slate-500">
          Não são licitação e não aparecem no PNCP: é onde o projeto do cliente é financiado com
          recurso regulatório. {abertas} abertas agora, {moeda(valor)} disponíveis.
        </p>
      </div>

      <div className="flex gap-2">
        <Button
          size="sm"
          variant={filtro === 'abertas' ? 'default' : 'outline'}
          onClick={() => setFiltro('abertas')}
        >
          Abertas e em análise
        </Button>
        <Button
          size="sm"
          variant={filtro === 'todas' ? 'default' : 'outline'}
          onClick={() => setFiltro('todas')}
        >
          Todas
        </Button>
      </div>

      {carregando ? (
        <div className="flex justify-center py-16 text-sm text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> carregando…
        </div>
      ) : lista.length === 0 ? (
        <Card className="py-16 text-center text-sm text-slate-500">
          Nenhuma chamada com esse filtro.
        </Card>
      ) : (
        <div className="space-y-3">
          {lista.map((o) => (
            <Card key={o.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge
                      className={
                        o.status === 'aberta'
                          ? 'bg-emerald-600 hover:bg-emerald-600'
                          : o.status === 'encerrada'
                            ? 'bg-slate-400 hover:bg-slate-400'
                            : 'bg-amber-500 hover:bg-amber-500'
                      }
                    >
                      {o.status}
                    </Badge>
                    <Badge variant="outline">{ROTULO_TIPO[o.tipo] || o.tipo}</Badge>
                    <Badge variant="secondary">{o.ufs || o.abrangencia}</Badge>
                    <span className="text-xs font-semibold text-emerald-800">
                      {moeda(o.valor_disponivel)}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-medium text-slate-900">{o.titulo}</p>
                  <p className="text-xs text-slate-600">{o.promotor}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {o.o_que_financia}
                  </p>
                  {o.observacao && (
                    <p className="mt-1.5 rounded bg-slate-50 px-2 py-1.5 text-[11px] leading-relaxed text-slate-600">
                      {o.observacao}
                    </p>
                  )}
                  <p className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-500">
                    <CalendarClock className="h-3 w-3" />
                    encerra {dataBR(o.data_encerramento)}
                    {o.verificado_em && (
                      <span className="ml-2 text-slate-400">
                        verificado em {dataBR(o.verificado_em)}
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-1">
                  {o.link_edital && (
                    <Button size="sm" variant="outline" asChild>
                      <a href={o.link_edital} target="_blank" rel="noreferrer">
                        <ExternalLink className="mr-1 h-4 w-4" /> edital
                      </a>
                    </Button>
                  )}
                  {o.link && (
                    <Button size="sm" variant="ghost" asChild>
                      <a href={o.link} target="_blank" rel="noreferrer">
                        página oficial
                      </a>
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Card className="flex items-start gap-2 border-amber-200 bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-900">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Diferente da licitação: aqui a Delfos entra como executora do projeto do cliente. O
          recurso é da distribuidora e o beneficiário é quem consome a energia. A chamada da RGE
          (CPE 2026) já encerrou — a próxima abre em 2027 e é a que atende o RS.
        </span>
      </Card>
    </div>
  )
}
