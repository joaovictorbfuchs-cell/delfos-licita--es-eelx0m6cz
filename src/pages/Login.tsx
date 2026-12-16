import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import EsqueciSenha from '@/components/EsqueciSenha'
import pb from '@/lib/pocketbase/client'
import {
  AuthShell,
  Alerta,
  CampoEmail,
  CampoSenha,
  BotaoPrincipal,
  LinkTexto,
} from '@/components/AuthDelfos'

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

// Tela padronizada — 16/12/2026 (mesmo desenho em todos os projetos do Skip).
// Preserva o primeiro acesso: enquanto não existe conta, a tela cria a do
// administrador; depois disso, só login.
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

  if (primeiroAcesso === null) {
    return (
      <AuthShell titulo="Acesso restrito" subtitulo="Licitações">
        <div className="flex items-center justify-center py-8 text-xs text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> verificando acesso…
        </div>
      </AuthShell>
    )
  }

  if (esqueci) {
    return (
      <AuthShell titulo="Recuperar acesso" subtitulo="Licitações">
        <EsqueciSenha aoVoltar={() => setEsqueci(false)} />
      </AuthShell>
    )
  }

  return (
    <AuthShell titulo="Acesso restrito" subtitulo="Licitações">
      <form onSubmit={entrar} className="space-y-4">
        {erro && <Alerta tipo="erro">{erro}</Alerta>}

        {podeCriar && (
          <div>
            <label
              htmlFor="nome"
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Seu nome
            </label>
            <input
              id="nome"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="João Victor"
              className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50/60 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-900/10"
            />
          </div>
        )}

        <CampoEmail valor={email} onChange={setEmail} placeholder="voce@delfos.eng.br" />

        <div>
          <CampoSenha
            id="senha"
            rotulo="Senha"
            valor={senha}
            onChange={setSenha}
            placeholder={podeCriar ? 'mínimo de 8 caracteres' : '••••••••'}
            autoComplete={podeCriar ? 'new-password' : 'current-password'}
          />
          {!podeCriar && (
            <div className="mt-1.5 text-right">
              <button
                type="button"
                onClick={() => {
                  setErro('')
                  setEsqueci(true)
                }}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 underline-offset-2 hover:underline"
              >
                Esqueci minha senha
              </button>
            </div>
          )}
        </div>

        <BotaoPrincipal carregando={carregando}>
          {podeCriar ? 'Criar conta e entrar' : 'Entrar no painel'}
        </BotaoPrincipal>

        <p className="text-[11px] leading-relaxed text-slate-500 pt-1">
          {podeCriar
            ? 'Primeiro acesso: a conta criada aqui será a do administrador. Depois disso o cadastro fecha e só quem já tem conta entra.'
            : 'Acesso restrito. Para liberar um novo usuário, peça ao administrador.'}
        </p>
      </form>
    </AuthShell>
  )
}
