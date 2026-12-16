import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import pb from '@/lib/pocketbase/client'
import { AuthShell, Alerta, CampoSenha, BotaoPrincipal, LinkTexto } from '@/components/AuthDelfos'

// Tela padronizada de criação de nova senha — 16/12/2026.
export default function RedefinirSenha() {
  const [params] = useSearchParams()
  const navegar = useNavigate()
  const token = params.get('token') || ''

  const [senha, setSenha] = useState('')
  const [confirmar, setConfirmar] = useState('')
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
      console.error('Erro ao redefinir senha:', err)
      setErro('O link expirou ou já foi usado. Peça um novo na tela de login.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <AuthShell titulo="Criar nova senha" subtitulo="Licitações">
      {pronto ? (
        <div className="space-y-4">
          <Alerta tipo="ok">Senha alterada. Agora entre com a senha nova.</Alerta>
          <BotaoPrincipal type="button" onClick={() => navegar('/login', { replace: true })}>
            Ir para o login
          </BotaoPrincipal>
        </div>
      ) : (
        <form onSubmit={salvar} className="space-y-4">
          {erro && <Alerta tipo="erro">{erro}</Alerta>}

          <CampoSenha
            id="nova-senha"
            rotulo="Nova senha"
            valor={senha}
            onChange={setSenha}
            placeholder="mínimo de 8 caracteres"
            autoComplete="new-password"
            descricao="Mínimo de 8 caracteres."
          />
          <CampoSenha
            id="confirmar-senha"
            rotulo="Repita a nova senha"
            valor={confirmar}
            onChange={setConfirmar}
            placeholder="repita a nova senha"
            autoComplete="new-password"
          />

          <BotaoPrincipal carregando={salvando}>Salvar nova senha</BotaoPrincipal>
          <LinkTexto onClick={() => navegar('/login')}>Voltar para o login</LinkTexto>
        </form>
      )}
    </AuthShell>
  )
}
