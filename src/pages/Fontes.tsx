import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  Loader2,
  Play,
  RefreshCw,
  XCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import { Execucao, Fonte, listarExecucoes, listarFontes, rodarColeta } from '@/lib/licitacoes'

export default function Fontes() {
  const { toast } = useToast()
  const [fontes, setFontes] = useState<Fonte[]>([])
  const [execucoes, setExecucoes] = useState<Execucao[]>([])
  const [carregando, setCarregando] = useState(true)
  const [rodando, setRodando] = useState(false)

  async function carregar() {
    setCarregando(true)
    try {
      const [f, ex] = await Promise.all([listarFontes(), listarExecucoes()])
      setFontes(f)
      setExecucoes(ex.items)
    } catch (err) {
      toast({ title: 'Erro ao carregar', description: String(err), variant: 'destructive' })
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregar()
  }, [])

  async function buscarAgora() {
    setRodando(true)
    try {
      const r = (await rodarColeta(14)) as {
        encontrados?: number
        novos?: number
        aderentes?: number
        erros?: number
      }
      toast({
        title: 'Coleta rodou',
        description: `${r.encontrados ?? 0} lidos · ${r.novos ?? 0} novos · ${r.aderentes ?? 0} aderentes · ${r.erros ?? 0} falhas`,
      })
      await carregar()
    } catch (err) {
      toast({ title: 'A coleta falhou', description: String(err), variant: 'destructive' })
    } finally {
      setRodando(false)
    }
  }

  const porApi = fontes.filter((f) => f.tipo === 'pncp' || f.tipo === 'comprasgov')
  const porPncp = fontes.filter((f) => f.tipo === 'portal' && f.ativa)
  const fora = fontes.filter((f) => !f.ativa)
  const porApi = fontes.filter((f) => f.tipo === 'pncp' || f.tipo === 'comprasgov')
  const porPncp = fontes.filter((f) => f.tipo === 'portal' && f.ativa)
  const fora = fontes.filter((f) => !f.ativa)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">Fontes monitoradas</h1>
          <p className="text-xs text-slate-500">
            {porApi.length} lidas direto por API · {porPncp.length} portais que chegam pelo link do
            PNCP · {fora.length} fora
          </p>
        </div>
        <Button onClick={buscarAgora} disabled={rodando}>
          {rodando ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Play className="mr-2 h-4 w-4" />
          )}
          coletar agora
        </Button>
      </div>

      {carregando ? (
        <div className="flex justify-center py-16 text-sm text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> carregando…
        </div>
      ) : (
        <>
          <div className="grid gap-2 md:grid-cols-2">
            {fontes.map((f) => (
              <Card key={f.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Icone status={f.status} />
                      <p className="text-sm font-medium text-slate-900">{f.nome}</p>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">{f.cobertura}</p>
                    <p className="mt-1.5 text-[11px] leading-snug text-slate-600">{f.observacao}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <Badge variant={f.ativa ? 'default' : 'secondary'}>
                      {f.ativa
                        ? f.tipo === 'pncp' || f.tipo === 'comprasgov'
                          ? 'lendo por API'
                          : 'chega pelo PNCP'
                        : 'não integrada'}
                    </Badge>
                    {f.total_editais > 0 && (
                      <p className="mt-1 text-[11px] text-slate-500">{f.total_editais} editais</p>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <section>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Últimas execuções do coletor
            </h2>
            <Card className="divide-y">
              {execucoes.length === 0 && (
                <p className="p-4 text-xs text-slate-500">Ainda não rodou. Use “coletar agora”.</p>
              )}
              {execucoes.map((x) => (
                <div
                  key={x.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-xs"
                >
                  <Icone
                    status={
                      x.status === 'ok' ? 'ok' : x.status === 'erro' ? 'bloqueado' : 'parcial'
                    }
                  />
                  <span className="text-slate-500">
                    {new Date(x.inicio).toLocaleString('pt-BR')}
                  </span>
                  <span className="text-slate-700">{x.encontrados} lidos</span>
                  <span className="text-emerald-700">{x.novos} novos</span>
                  <span className="text-slate-700">{x.aderentes} aderentes</span>
                  <span className="text-slate-400">{x.requisicoes} requisições</span>
                  {x.erro && <span className="text-rose-600">{x.erro}</span>}
                  <span className="ml-auto text-slate-400">{x.detalhe}</span>
                </div>
              ))}
            </Card>
          </section>
        </>
      )}
    </div>
  )
}

function Icone({ status }: { status: string }) {
  if (status === 'ok') return <CheckCircle2 className="h-4 w-4 text-emerald-600" />
  if (status === 'parcial') return <AlertTriangle className="h-4 w-4 text-amber-500" />
  if (status === 'bloqueado') return <XCircle className="h-4 w-4 text-rose-500" />
  return <CircleDashed className="h-4 w-4 text-slate-400" />
}
