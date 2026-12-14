import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Eye, EyeOff, Loader2, Lock } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'

// Página aberta pelo link do e-mail de redefinição (?token=...).
export default function RedefinirSenha() {
  const [params] = useSearchParams()
  const navegar = useNavigate()
  const token = params.get('token') || ''
  const [senha, setSenha] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [mostrar, setMostrar] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [pronto, setPronto] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (!token) navegar('/login', { replace: true })
  }, [token, navegar])

  async function salvar(ev: React.FormEvent) {
    ev.preventDefault()
    setErro('')
    if (senha.length < 8) return setErro('A senha precisa ter ao menos 8 caracteres.')
    if (senha !== confirmar) return setErro('As duas senhas não são iguais.')
    setSalvando(true)
    try {
      await pb.collection('users').confirmPasswordReset(token, senha, confirmar)
      setPronto(true)
    } catch (err) {
      setErro('O link expirou ou já foi usado. Peça um novo na tela de login.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-sm p-6">
        <div className="mb-5 flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-emerald-600 text-sm font-bold text-white">
            D
          </span>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-slate-900">Criar nova senha</p>
            <p className="text-[11px] text-slate-500">Delfos Licitações</p>
          </div>
        </div>

        {pronto ? (
          <div className="space-y-3">
            <div className="flex items-start gap-2 rounded-md bg-emerald-50 px-3 py-2.5 text-xs leading-relaxed text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Senha alterada. Agora entre com a senha nova.</span>
            </div>
            <Button className="w-full" onClick={() => navegar('/login', { replace: true })}>
              ir para o login
            </Button>
          </div>
        ) : (
          <form onSubmit={salvar} className="space-y-3">
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-slate-500">Nova senha</span>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  type={mostrar ? 'text' : 'password'}
                  className="pl-8 pr-9"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="mínimo de 8 caracteres"
                  required
                />
                <button
                  type="button"
                  onClick={() => setMostrar((v) => !v)}
                  className="absolute right-2 top-2.5 text-slate-400 hover:text-slate-600"
                  aria-label={mostrar ? 'esconder senha' : 'mostrar senha'}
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

            {erro && (
              <p className="rounded-md bg-rose-50 px-2.5 py-2 text-xs text-rose-700">{erro}</p>
            )}

            <Button type="submit" className="w-full" disabled={salvando}>
              {salvando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              salvar nova senha
            </Button>
          </form>
        )}
      </Card>
    </div>
  )
}
