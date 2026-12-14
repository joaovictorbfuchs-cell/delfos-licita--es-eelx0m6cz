import { useEffect, useState } from 'react'
import {
  BellRing,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/hooks/use-toast'

type Usuario = {
  id: string
  nome: string
  email: string
  papel: string
  ativo: boolean
  alertar_email: boolean
  verificado: boolean
  criado: string
  sou_eu: boolean
}

export default function Configuracoes() {
  const { toast } = useToast()
  const eu = pb.authStore.record

  const [senhaAtual, setSenhaAtual] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [mostrar, setMostrar] = useState(false)
  const [salvandoSenha, setSalvandoSenha] = useState(false)
  const [senhaOk, setSenhaOk] = useState(false)

  const [alerta, setAlerta] = useState(!!eu?.alertar_email)
  const [salvandoAlerta, setSalvandoAlerta] = useState(false)

  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [souAdmin, setSouAdmin] = useState(false)
  const [carregando, setCarregando] = useState(true)

  const [novoEmail, setNovoEmail] = useState('')
  const [novoNome, setNovoNome] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [novoPapel, setNovoPapel] = useState('operador')
  const [criando, setCriando] = useState(false)

  async function carregar() {
    try {
      const r = await pb.send('/backend/v1/licitacoes/usuarios', { method: 'GET' })
      setUsuarios(r.items || [])
      setSouAdmin(!!r.sou_admin)
    } catch (err) {
      toast({
        title: 'Erro ao carregar usuários',
        description: String(err),
        variant: 'destructive',
      })
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function trocarMinhaSenha(ev: React.FormEvent) {
    ev.preventDefault()
    setSenhaOk(false)
    if (senha.length < 8) {
      return toast({
        title: 'Senha curta',
        description: 'Use ao menos 8 caracteres.',
        variant: 'destructive',
      })
    }
    if (senha !== confirmar) {
      return toast({ title: 'As senhas não conferem', variant: 'destructive' })
    }
    setSalvandoSenha(true)
    try {
      const r = await pb.send('/backend/v1/licitacoes/usuarios/atualizar', {
        method: 'POST',
        body: { id: eu!.id, senha, senha_atual: senhaAtual },
      })
      if (!r.ok) {
        return toast({ title: 'Não alterou', description: r.erro, variant: 'destructive' })
      }
      setSenhaOk(true)
      setSenha('')
      setConfirmar('')
      setSenhaAtual('')
    } catch (err) {
      toast({ title: 'Não consegui alterar', description: String(err), variant: 'destructive' })
    } finally {
      setSalvandoSenha(false)
    }
  }

  async function alternarAlerta(v: boolean) {
    setAlerta(v)
    setSalvandoAlerta(true)
    try {
      await pb.send('/backend/v1/licitacoes/usuarios/atualizar', {
        method: 'POST',
        body: { id: eu!.id, alertar_email: v },
      })
      toast({ title: v ? 'Aviso por e-mail ligado' : 'Aviso por e-mail desligado' })
    } catch (err) {
      setAlerta(!v)
      toast({ title: 'Não consegui salvar', variant: 'destructive' })
    } finally {
      setSalvandoAlerta(false)
    }
  }

  async function criarUsuario(ev: React.FormEvent) {
    ev.preventDefault()
    setCriando(true)
    try {
      const r = await pb.send('/backend/v1/licitacoes/usuarios/criar', {
        method: 'POST',
        body: { email: novoEmail, nome: novoNome, senha: novaSenha, papel: novoPapel },
      })
      if (r.ok) {
        toast({
          title: 'Usuário criado',
          description: `${novoEmail} — senha provisória: ${novaSenha} (peça para trocar no primeiro acesso)`,
        })
        setNovoEmail('')
        setNovoNome('')
        setNovaSenha('')
        setNovoPapel('operador')
        carregar()
      } else {
        toast({ title: 'Não criou', description: r.erro, variant: 'destructive' })
      }
    } catch (err) {
      toast({ title: 'Não criei o usuário', description: String(err), variant: 'destructive' })
    } finally {
      setCriando(false)
    }
  }

  async function alterar(u: Usuario, campos: Record<string, unknown>) {
    try {
      const r = await pb.send('/backend/v1/licitacoes/usuarios/atualizar', {
        method: 'POST',
        body: { id: u.id, ...campos },
      })
      if (r.ok) {
        carregar()
      } else {
        toast({ title: 'Não alterou', description: r.erro, variant: 'destructive' })
      }
    } catch (err) {
      toast({ title: 'Não alterou', description: String(err), variant: 'destructive' })
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">Configurações</h1>
        <p className="text-xs text-slate-500">
          Sua senha, o aviso por e-mail e quem tem acesso ao radar.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* senha */}
        <Card className="p-4">
          <div className="mb-3 flex items-center gap-2">
            <Lock className="h-4 w-4 text-slate-500" />
            <p className="text-sm font-medium text-slate-900">Trocar minha senha</p>
          </div>
          <form onSubmit={trocarMinhaSenha} className="space-y-2.5">
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-slate-500">Senha atual</span>
              <Input
                type="password"
                value={senhaAtual}
                onChange={(e) => setSenhaAtual(e.target.value)}
                placeholder="a que você usa hoje"
                required
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-slate-500">Nova senha</span>
              <div className="relative">
                <Input
                  type={mostrar ? 'text' : 'password'}
                  className="pr-9"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="mínimo de 8 caracteres"
                  required
                />
                <button
                  type="button"
                  onClick={() => setMostrar((v) => !v)}
                  className="absolute right-2 top-2.5 text-slate-400 hover:text-slate-600"
                  aria-label={mostrar ? 'esconder' : 'mostrar'}
                >
                  {mostrar ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-slate-500">
                Repita a nova senha
              </span>
              <Input
                type={mostrar ? 'text' : 'password'}
                value={confirmar}
                onChange={(e) => setConfirmar(e.target.value)}
                required
              />
            </label>
            {senhaOk && (
              <p className="flex items-center gap-1 text-[11px] text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> senha alterada
              </p>
            )}
            <Button type="submit" size="sm" disabled={salvandoSenha}>
              {salvandoSenha && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              salvar senha
            </Button>
          </form>
        </Card>

        {/* aviso */}
        <Card className="p-4">
          <div className="mb-3 flex items-center gap-2">
            <BellRing className="h-4 w-4 text-slate-500" />
            <p className="text-sm font-medium text-slate-900">Aviso por e-mail</p>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-600">
            Um e-mail por dia, no máximo, quando entrar edital novo ou algum for vencer em até 3
            dias. Sem novidade, não manda nada.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <Switch checked={alerta} onCheckedChange={alternarAlerta} disabled={salvandoAlerta} />
            <span className="text-xs text-slate-600">{alerta ? 'recebendo' : 'desligado'}</span>
          </div>
          <div className="mt-4 border-t pt-3">
            <p className="text-[11px] text-slate-500">Conta</p>
            <p className="text-xs font-medium text-slate-800">{eu?.name || 'sem nome'}</p>
            <p className="text-[11px] text-slate-500">{eu?.email}</p>
            {eu?.papel && (
              <Badge variant="outline" className="mt-1.5">
                {eu.papel === 'admin' ? 'administrador' : 'operador'}
              </Badge>
            )}
          </div>
        </Card>
      </div>

      {/* usuários */}
      <Card className="p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Users className="h-4 w-4 text-slate-500" />
          <p className="text-sm font-medium text-slate-900">Quem tem acesso</p>
          <span className="text-[11px] text-slate-500">{usuarios.length} conta(s)</span>
          {!souAdmin && (
            <span className="ml-auto text-[11px] text-slate-500">
              só o administrador cria e altera contas
            </span>
          )}
        </div>

        {carregando ? (
          <div className="flex justify-center py-8 text-xs text-slate-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> carregando…
          </div>
        ) : (
          <div className="divide-y">
            {usuarios.map((u) => (
              <div key={u.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-slate-900">
                    {u.nome || 'sem nome'}
                    {u.sou_eu && (
                      <span className="ml-1.5 text-[10px] text-emerald-700">(você)</span>
                    )}
                  </p>
                  <p className="text-[11px] text-slate-500">{u.email}</p>
                </div>
                <Badge variant={u.papel === 'admin' ? 'default' : 'secondary'}>{u.papel}</Badge>
                <Badge variant={u.ativo ? 'outline' : 'destructive'}>
                  {u.ativo ? 'ativo' : 'bloqueado'}
                </Badge>
                {souAdmin && !u.sou_eu && (
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        alterar(u, { papel: u.papel === 'admin' ? 'operador' : 'admin' })
                      }
                    >
                      {u.papel === 'admin' ? 'tirar admin' : 'dar admin'}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => alterar(u, { ativo: !u.ativo })}
                    >
                      {u.ativo ? 'bloquear' : 'liberar'}
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {souAdmin && (
          <form onSubmit={criarUsuario} className="mt-4 border-t pt-4">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-800">
              <UserPlus className="h-3.5 w-3.5" /> criar usuário
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <Input
                placeholder="nome"
                value={novoNome}
                onChange={(e) => setNovoNome(e.target.value)}
              />
              <Input
                type="email"
                placeholder="e-mail"
                value={novoEmail}
                onChange={(e) => setNovoEmail(e.target.value)}
                required
              />
              <Input
                type="text"
                placeholder="senha provisória (mín. 8)"
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                required
              />
              <select
                value={novoPapel}
                onChange={(e) => setNovoPapel(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-2 text-sm"
              >
                <option value="operador">operador (vê e decide)</option>
                <option value="admin">administrador (cria contas)</option>
              </select>
            </div>
            <Button type="submit" size="sm" className="mt-2" disabled={criando}>
              {criando && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              criar
            </Button>
            <p className="mt-1.5 flex items-start gap-1 text-[11px] text-slate-500">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              A senha provisória aparece só uma vez, aqui na confirmação. Passe para a pessoa e peça
              a troca em Configurações.
            </p>
          </form>
        )}
      </Card>
    </div>
  )
}
