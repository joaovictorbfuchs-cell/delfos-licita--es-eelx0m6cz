import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, LockKeyhole } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'

export default function Login() {
  const navegar = useNavigate()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [nome, setNome] = useState('')
  const [primeiroAcesso, setPrimeiroAcesso] = useState(false)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    pb.send('/backend/v1/licitacoes/estado', { method: 'GET' })
      .then((r) => setPrimeiroAcesso(!!r.primeiroAcesso))
      .catch(() => setPrimeiroAcesso(false))
  }, [])

  async function entrar(ev: React.FormEvent) {
    ev.preventDefault()
    setErro('')
    setCarregando(true)
    try {
      if (primeiroAcesso) {
        await pb.collection('users').create({
          email,
          password: senha,
          passwordConfirm: senha,
          name: nome || 'João',
        })
      }
      await pb.collection('users').authWithPassword(email, senha)
      navegar('/', { replace: true })
    } catch (err) {
      const msg = String(err)
      if (msg.includes('Failed to create record') || msg.includes('400')) {
        setErro(
          'Não foi possível criar a conta. Confira o e-mail e use uma senha com 8 caracteres ou mais.',
        )
      } else if (msg.includes('401') || msg.includes('Failed to authenticate')) {
        setErro('E-mail ou senha incorretos.')
      } else {
        setErro(msg)
      }
    } finally {
      setCarregando(false)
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
            <p className="text-sm font-semibold text-slate-900">Delfos Licitações</p>
            <p className="text-[11px] text-slate-500">radar de oportunidades públicas</p>
          </div>
        </div>

        <form onSubmit={entrar} className="space-y-3">
          {primeiroAcesso && (
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-slate-500">Seu nome</span>
              <Input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="João Victor"
              />
            </label>
          )}
          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-slate-500">E-mail</span>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@delfos.eng.br"
              required
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-slate-500">Senha</span>
            <Input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="mínimo de 8 caracteres"
              required
            />
          </label>

          {erro && (
            <p className="rounded-md bg-rose-50 px-2.5 py-2 text-xs text-rose-700">{erro}</p>
          )}

          <Button type="submit" className="w-full" disabled={carregando}>
            {carregando ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <LockKeyhole className="mr-2 h-4 w-4" />
            )}
            {primeiroAcesso ? 'criar conta e entrar' : 'entrar'}
          </Button>
        </form>

        <p className="mt-4 text-[11px] leading-relaxed text-slate-500">
          {primeiroAcesso
            ? 'Primeiro acesso: a conta que você criar aqui será a do administrador. Depois disso o cadastro fecha.'
            : 'Acesso restrito. Para liberar um novo usuário, peça ao administrador.'}
        </p>
      </Card>
    </div>
  )
}
