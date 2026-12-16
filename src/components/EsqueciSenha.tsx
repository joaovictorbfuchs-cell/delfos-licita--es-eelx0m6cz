import { useState } from 'react'
import pb from '@/lib/pocketbase/client'
import { Alerta, CampoEmail, BotaoPrincipal, LinkTexto } from '@/components/AuthDelfos'

type Props = {
  aoVoltar: () => void
}

// Pedido de redefinição — padronizado em 16/12/2026 com a base AuthDelfos.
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
      const e = err as { status?: number }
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
      <div className="space-y-4">
        <Alerta tipo="ok">
          Se este e-mail tiver conta, o link para criar uma nova senha chega em instantes. Confira
          também a caixa de spam. O link vale por pouco tempo.
        </Alerta>
        <BotaoPrincipal type="button" onClick={aoVoltar}>
          Voltar para o login
        </BotaoPrincipal>
      </div>
    )
  }

  return (
    <form onSubmit={pedir} className="space-y-4">
      {erro && <Alerta tipo="erro">{erro}</Alerta>}

      <CampoEmail
        rotulo="E-mail"
        valor={email}
        onChange={setEmail}
        placeholder="voce@delfos.eng.br"
      />

      <BotaoPrincipal carregando={enviando}>Enviar link de nova senha</BotaoPrincipal>
      <LinkTexto onClick={aoVoltar}>Voltar para o login</LinkTexto>
    </form>
  )
}
