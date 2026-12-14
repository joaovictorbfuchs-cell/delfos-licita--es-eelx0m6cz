import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, LockKeyhole } from 'lucide-react'
import EsqueciSenha from '@/components/EsqueciSenha'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'

type ErroPb = {
  status?: number
  response?: { message?: string; data?: Record<string, { message?: string }> }
}

function mensagem(err: unknown) {
  const e = err as ErroPb
  if (e?.status === 400) {
    const data = e.response?.data || {}
    const campos = Object.keys(data)
    if (campos.length) {
      const detalhe = String(data[campos[0]]?.message || '')
      const mapa: Record<string, string> = {
        password: 'A senha precisa ter pelo menos 8 caracteres. ',
        passwordConfirm: 'As senhas não conferem. ',
        email: 'E-mail inválido ou já cadastrado. ',
      }
      return (mapa[campos[0]] || '') + detalhe
    }
    const m = String(e.response?.message || '')
    if (m.includes('authenticate')) return 'E-mail ou senha incorretos.'
    return m || 'Não foi possível concluir. Confira os dados.'
  }
  if (e?.status === 403) return 'Cadastro fechado. Peça acesso ao administrador.'
  return String(err)
}

export default function Login() {
  const navegar = useNavigate()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [nome, setNome] = useState('')
  const [primeiroAcesso, setPrimeiroAcesso] = useState<boolean | null>(null)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')
  const [esqueci, setEsqueci] = useState(false)

  useEffect(() => {
    let vivo = true
    pb.send('/backend/v1/licitacoes/estado', { method: 'GET' })
      .then((r) => {
        if (vivo) setPrimeiroAcesso(!!r.primeiroAcesso)
      })
      .catch(() => {
        if (vivo) setPrimeiroAcesso(true)
      })
    return () => {
      vivo = false
    }
  }, [])

  async function entrar(ev: React.FormEvent) {
    ev.preventDefault()
    setErro('')
    setCarregando(true)
    let falhaCriacao: unknown = null

    try {
      if (primeiroAcesso !== false) {
        try {
          await pb.collection('users').create({
            email,
            password: senha,
            passwordConfirm: senha,
            name: nome || 'João',
          })
        } catch (criacao) {
          const e = criacao as ErroPb
          const msg = String(e.response?.message || '')
          const emailJaExiste =
            e.status === 400 &&
            (msg.includes('unique') || JSON.stringify(e.response?.data || {}).includes('unique'))
          // conta já existente: tenta o login; outro erro vira a explicação
          if (!emailJaExiste) falhaCriacao = criacao
        }
      }

      try {
        await pb.collection('users').authWithPassword(email, senha)
        navegar('/', { replace: true })
      } catch (login) {
        throw falhaCriacao || login
      }
    } catch (err) {
      setErro(mensagem(err))
    } finally {
      setCarregando(false)
    }
  }

  const podeCriar = primeiroAcesso !== false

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

        {primeiroAcesso === null ? (
          <div className="flex items-center justify-center py-8 text-xs text-slate-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> verificando acesso…
          </div>
        ) : esqueci ? (
          <EsqueciSenha aoVoltar={() => setEsqueci(false)} />
        ) : (
          <form onSubmit={entrar} className="space-y-3">
            {podeCriar && (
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
              {podeCriar ? 'criar conta e entrar' : 'entrar'}
            </Button>

            {!podeCriar && (
              <button
                type="button"
                onClick={() => {
                  setErro('')
                  setEsqueci(true)
                }}
                className="w-full text-center text-[11px] text-emerald-700 underline-offset-2 hover:underline"
              >
                esqueci minha senha
              </button>
            )}
          </form>
        )}

        <p className="mt-4 text-[11px] leading-relaxed text-slate-500">
          {podeCriar
            ? 'Primeiro acesso: a conta criada aqui será a do administrador. Depois disso o cadastro fecha e só quem já tem conta entra.'
            : 'Acesso restrito. Para liberar um novo usuário, peça ao administrador.'}
        </p>
      </Card>
    </div>
  )
}
