import { useState } from 'react'
import { Loader2, Lock, Mail, ShieldCheck } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type Props = {
  aoVoltar: () => void
}

// Pedido de redefinição: o PocketBase manda o link no e-mail cadastrado.
export default function EsqueciSenha({ aoVoltar }: Props) {
  const [email, setEmail] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [enviado, setEnviado] = useState(false)
  const [erro, setErro] = useState('')

  async function pedir(ev: React.FormEvent) {
    ev.preventDefault()
    setErro('')
    setEnviando(true)
    try {
      await pb.collection('users').requestPasswordReset(email.trim())
      setEnviado(true)
    } catch (err) {
      const e = err as { status?: number; response?: { message?: string } }
      setErro(
        e?.status === 404
          ? 'Não há conta com este e-mail.'
          : 'Não consegui enviar agora. Tente de novo em alguns minutos.',
      )
    } finally {
      setEnviando(false)
    }
  }

  if (enviado) {
    return (
      <div className="space-y-3">
        <div className="flex items-start gap-2 rounded-md bg-emerald-50 px-3 py-2.5 text-xs leading-relaxed text-emerald-900">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Se este e-mail tiver conta, o link para criar uma nova senha chega em instantes. Confira
            também a caixa de spam. O link vale por pouco tempo.
          </span>
        </div>
        <Button variant="outline" className="w-full" onClick={aoVoltar}>
          voltar para o login
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={pedir} className="space-y-3">
      <p className="text-xs leading-relaxed text-slate-600">
        Informe o e-mail da sua conta. Enviamos um link para você criar uma nova senha.
      </p>
      <label className="block">
        <span className="mb-1 block text-[11px] font-medium text-slate-500">E-mail</span>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            type="email"
            className="pl-8"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="voce@delfos.eng.br"
            required
          />
        </div>
      </label>

      {erro && <p className="rounded-md bg-rose-50 px-2.5 py-2 text-xs text-rose-700">{erro}</p>}

      <Button type="submit" className="w-full" disabled={enviando}>
        {enviando ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <Lock className="mr-2 h-4 w-4" />
        )}
        enviar link de nova senha
      </Button>
      <Button type="button" variant="ghost" className="w-full" onClick={aoVoltar}>
        voltar
      </Button>
    </form>
  )
}
