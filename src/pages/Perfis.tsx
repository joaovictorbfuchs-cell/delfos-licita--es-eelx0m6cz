import { useEffect, useState } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { Perfil, listarPerfis, salvarPerfil } from '@/lib/licitacoes'

const vazio: Partial<Perfil> = {
  nome: '',
  palavras_chave: '',
  palavras_excluir: '',
  ufs: 'RS',
  modalidades: '4,5,6,7,8,9,12',
  dias_retrospectiva: 5,
  ativo: true,
}

export default function Perfis() {
  const { toast } = useToast()
  const [perfis, setPerfis] = useState<Perfil[]>([])
  const [carregando, setCarregando] = useState(true)
  const [editando, setEditando] = useState<Partial<Perfil> | null>(null)
  const [salvando, setSalvando] = useState(false)

  async function carregar() {
    setCarregando(true)
    try {
      setPerfis(await listarPerfis())
    } catch (err) {
      toast({ title: 'Erro ao carregar filtros', description: String(err), variant: 'destructive' })
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregar()
  }, [])

  async function gravar() {
    if (!editando || !editando.nome || !editando.palavras_chave) {
      toast({ title: 'Nome e palavras-chave são obrigatórios', variant: 'destructive' })
      return
    }
    setSalvando(true)
    try {
      await salvarPerfil(editando)
      setEditando(null)
      await carregar()
      toast({ title: 'Filtro salvo' })
    } catch (err) {
      toast({ title: 'Não consegui salvar', description: String(err), variant: 'destructive' })
    } finally {
      setSalvando(false)
    }
  }

  async function alternar(p: Perfil) {
    try {
      await salvarPerfil({ id: p.id, ativo: !p.ativo })
      await carregar()
    } catch (err) {
      toast({ title: 'Não consegui alterar', description: String(err), variant: 'destructive' })
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">Filtros de interesse</h1>
          <p className="text-xs text-slate-500">
            O coletor usa estas palavras para separar o que interessa do resto. Desligue um filtro
            para parar de buscar aquele serviço: a regra fica guardada e volta com um clique.
          </p>
        </div>
        <Button onClick={() => setEditando({ ...vazio })}>
          <Plus className="mr-2 h-4 w-4" /> novo filtro
        </Button>
      </div>

      {carregando ? (
        <div className="flex justify-center py-16 text-sm text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> carregando…
        </div>
      ) : (
        <div className="space-y-2">
          {perfis.map((p) => (
            <Card key={p.id} className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-slate-900">{p.nome}</p>
                    <Badge variant={p.ativo ? 'default' : 'secondary'}>
                      {p.ativo ? 'no radar' : 'fora do radar'}
                    </Badge>
                    <Badge variant="outline">{(p.ufs || '').toUpperCase()}</Badge>
                    <Badge variant="outline">{p.dias_retrospectiva}d</Badge>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs text-slate-600">
                    <span className="font-medium text-emerald-700">procura:</span>{' '}
                    {p.palavras_chave}
                  </p>
                  {p.palavras_excluir && (
                    <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                      <span className="font-medium text-rose-600">remove:</span>{' '}
                      {p.palavras_excluir}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-[11px] text-slate-500">
                    {p.ativo ? 'buscando' : 'não buscar'}
                  </span>
                  <Switch checked={p.ativo} onCheckedChange={() => alternar(p)} />
                  <Button size="sm" variant="outline" onClick={() => setEditando({ ...p })}>
                    editar
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!editando} onOpenChange={(v) => !v && setEditando(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editando?.id ? 'Editar filtro' : 'Novo filtro'}</DialogTitle>
            <DialogDescription>
              Separe as palavras por vírgula. As mais específicas pesam mais que as genéricas.
            </DialogDescription>
          </DialogHeader>
          {editando && (
            <div className="space-y-3">
              <Campo rotulo="Nome">
                <Input
                  value={editando.nome || ''}
                  onChange={(e) => setEditando({ ...editando, nome: e.target.value })}
                />
              </Campo>
              <Campo rotulo="Palavras-chave (procura)">
                <textarea
                  className="min-h-[90px] w-full rounded-md border px-3 py-2 text-sm"
                  value={editando.palavras_chave || ''}
                  onChange={(e) => setEditando({ ...editando, palavras_chave: e.target.value })}
                />
              </Campo>
              <Campo rotulo="Palavras de exclusão (remove o edital)">
                <textarea
                  className="min-h-[70px] w-full rounded-md border px-3 py-2 text-sm"
                  value={editando.palavras_excluir || ''}
                  onChange={(e) => setEditando({ ...editando, palavras_excluir: e.target.value })}
                />
              </Campo>
              <div className="grid grid-cols-3 gap-3">
                <Campo rotulo="Estados (UF)">
                  <Input
                    value={editando.ufs || ''}
                    onChange={(e) => setEditando({ ...editando, ufs: e.target.value })}
                  />
                </Campo>
                <Campo rotulo="Modalidades PNCP">
                  <Input
                    value={editando.modalidades || ''}
                    onChange={(e) => setEditando({ ...editando, modalidades: e.target.value })}
                  />
                </Campo>
                <Campo rotulo="Dias para trás">
                  <Input
                    type="number"
                    value={editando.dias_retrospectiva || 5}
                    onChange={(e) =>
                      setEditando({ ...editando, dias_retrospectiva: Number(e.target.value) })
                    }
                  />
                </Campo>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditando(null)}>
              cancelar
            </Button>
            <Button onClick={gravar} disabled={salvando}>
              {salvando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Campo({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-medium text-slate-500">{rotulo}</span>
      {children}
    </label>
  )
}
