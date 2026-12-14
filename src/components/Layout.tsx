import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { FileSearch, SlidersHorizontal, Radio, LogOut, Sparkles, Settings } from 'lucide-react'
import { cn } from '@/lib/utils'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'

const abas = [
  { para: '/', rotulo: 'Triagem', icone: FileSearch },
  { para: '/oportunidades', rotulo: 'Chamadas e fomento', icone: Sparkles },
  { para: '/perfis', rotulo: 'Filtros de interesse', icone: SlidersHorizontal },
  { para: '/fontes', rotulo: 'Fontes monitoradas', icone: Radio },
  { para: '/configuracoes', rotulo: 'Configurações', icone: Settings },
]

export default function Layout() {
  const navegar = useNavigate()
  const usuario = pb.authStore.record

  function sair() {
    pb.authStore.clear()
    navegar('/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-6 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-emerald-600 text-sm font-bold text-white">
              D
            </span>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-slate-900">Delfos Licitações</p>
              <p className="text-[11px] text-slate-500">radar de oportunidades públicas</p>
            </div>
          </div>
          <nav className="flex flex-wrap items-center gap-1">
            {abas.map((a) => {
              const Icone = a.icone
              return (
                <NavLink
                  key={a.para}
                  to={a.para}
                  end={a.para === '/'}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors',
                      isActive
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                    )
                  }
                >
                  <Icone className="h-4 w-4" />
                  {a.rotulo}
                </NavLink>
              )
            })}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {usuario?.email && (
              <span className="hidden text-[11px] text-slate-500 sm:inline">{usuario.email}</span>
            )}
            <Button size="sm" variant="ghost" onClick={sair}>
              <LogOut className="mr-1 h-4 w-4" /> sair
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <Outlet />
      </main>
      <footer className="border-t bg-white py-3 text-center text-[11px] text-slate-500">
        Varredura às 7h e 15h, de segunda a sexta · PNCP (RS, SC e PR) e Compras.gov.br (federal)
      </footer>
    </div>
  )
}
