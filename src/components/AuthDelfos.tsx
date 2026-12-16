import { useState } from 'react'
import { Eye, EyeOff, Mail, Lock, AlertCircle, CheckCircle2 } from 'lucide-react'

/*
 * Base visual única das telas de acesso da Delfos (16/12/2026).
 * Login e reset de senha iguais em todos os projetos do Skip.
 */

const AZUL = '#081B30'
const VERDE = '#5DA55F'

export function AuthShell({
  titulo,
  subtitulo,
  children,
  rodape,
}: {
  titulo: string
  subtitulo: string
  children: React.ReactNode
  rodape?: React.ReactNode
}) {
  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 sm:p-6"
      style={{ background: AZUL }}
    >
      <div className="w-full max-w-sm">
        <div className="mb-7 text-center">
          <div className="text-white text-2xl font-bold tracking-tight">Delfos</div>
          <div
            className="text-[10px] font-semibold uppercase tracking-[0.22em] mt-1.5"
            style={{ color: VERDE }}
          >
            {subtitulo}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 sm:p-7 shadow-2xl">
          <h1 className="text-lg font-bold text-slate-900 mb-1">{titulo}</h1>
          <p className="text-xs text-slate-500 mb-5">
            {titulo === 'Recuperar acesso'
              ? 'Informe seu e-mail para receber o link de nova senha.'
              : titulo === 'Criar nova senha'
                ? 'Defina uma nova senha de acesso para sua conta.'
                : 'Entre com suas credenciais para continuar.'}
          </p>
          {children}
        </div>

        {rodape && <div className="mt-5 text-center">{rodape}</div>}
      </div>
    </div>
  )
}

export function Alerta({
  tipo,
  children,
}: {
  tipo: 'erro' | 'ok' | 'aviso'
  children: React.ReactNode
}) {
  if (tipo === 'ok') {
    return (
      <div className="flex items-start gap-2 text-xs text-green-800 bg-green-50 border border-green-200 rounded-lg p-3 leading-relaxed">
        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
        <span>{children}</span>
      </div>
    )
  }
  if (tipo === 'aviso') {
    return (
      <div className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3 leading-relaxed">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>{children}</span>
      </div>
    )
  }
  return (
    <div
      role="alert"
      className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3 leading-relaxed"
    >
      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
      <span>{children}</span>
    </div>
  )
}

export function CampoEmail({
  id = 'email',
  rotulo = 'E-mail',
  valor,
  onChange,
  placeholder = 'seu.email@delfosengenharia.com.br',
  autoComplete = 'email',
}: {
  id?: string
  rotulo?: string
  valor: string
  onChange: (v: string) => void
  placeholder?: string
  autoComplete?: string
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5"
      >
        {rotulo}
      </label>
      <div className="relative">
        <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          id={id}
          type="email"
          value={valor}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required
          className="w-full h-11 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50/60 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-900/10"
        />
      </div>
    </div>
  )
}

/** Campo de senha com botão de VISUALIZAR (olho). */
export function CampoSenha({
  id,
  rotulo,
  valor,
  onChange,
  placeholder = '••••••••',
  autoComplete = 'current-password',
  descricao,
  requerido = true,
}: {
  id: string
  rotulo: string
  valor: string
  onChange: (v: string) => void
  placeholder?: string
  autoComplete?: string
  descricao?: string
  requerido?: boolean
}) {
  const [visivel, setVisivel] = useState(false)
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5"
      >
        {rotulo}
      </label>
      <div className="relative">
        <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          id={id}
          type={visivel ? 'text' : 'password'}
          value={valor}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={requerido}
          minLength={8}
          className="w-full h-11 pl-9 pr-11 rounded-xl border border-slate-200 bg-slate-50/60 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-900/10"
        />
        <button
          type="button"
          onClick={() => setVisivel((v) => !v)}
          aria-label={visivel ? 'Ocultar senha' : 'Visualizar senha'}
          aria-pressed={visivel}
          title={visivel ? 'Ocultar senha' : 'Visualizar senha'}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
        >
          {visivel ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      {descricao && <p className="mt-1 text-[11px] text-slate-500">{descricao}</p>}
    </div>
  )
}

export function BotaoPrincipal({
  children,
  carregando,
  type = 'submit',
  onClick,
}: {
  children: React.ReactNode
  carregando?: boolean
  type?: 'submit' | 'button'
  onClick?: () => void
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={carregando}
      className="w-full h-11 rounded-xl font-bold text-white text-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed hover:brightness-110 active:scale-[0.99] flex items-center justify-center gap-2"
      style={{ background: '#0B6B3A' }}
    >
      {carregando ? 'Aguarde...' : children}
    </button>
  )
}

export function LinkTexto({
  children,
  onClick,
  href,
}: {
  children: React.ReactNode
  onClick?: () => void
  href?: string
}) {
  const cls =
    'block w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors'
  if (href) {
    return (
      <a href={href} className={cls}>
        {children}
      </a>
    )
  }
  return (
    <button type="button" onClick={onClick} className={cls}>
      {children}
    </button>
  )
}
