/* Main App Component - Handles routing (using react-router-dom), query client and other providers - use this file to add all routes */
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import Index from './pages/Index'
import NotFound from './pages/NotFound'
import Layout from './components/Layout'
import Perfis from './pages/Perfis'
import Fontes from './pages/Fontes'
import Login from './pages/Login'
import Oportunidades from './pages/Oportunidades'
import Configuracoes from './pages/Configuracoes'
import RedefinirSenha from './pages/RedefinirSenha'
import pb from '@/lib/pocketbase/client'

// Sem sessão válida, qualquer rota cai no login.
const Protegido = ({ children }: { children: React.ReactNode }) => {
  const local = useLocation()
  if (!pb.authStore.isValid) {
    return <Navigate to="/login" replace state={{ de: local.pathname }} />
  }
  return <>{children}</>
}

const App = () => (
  <BrowserRouter>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <Routes>
        <Route path="/login" element={<Login />} />
        {/* O link do e-mail de redefinição aponta para /reset-password (é o
            caminho que a plataforma usa no {RESET_URL}). A rota em português
            fica como apelido para links antigos. */}
        <Route path="/reset-password" element={<RedefinirSenha />} />
        <Route path="/redefinir-senha" element={<RedefinirSenha />} />
        <Route
          element={
            <Protegido>
              <Layout />
            </Protegido>
          }
        >
          <Route path="/" element={<Index />} />
          <Route path="/oportunidades" element={<Oportunidades />} />
          <Route path="/perfis" element={<Perfis />} />
          <Route path="/fontes" element={<Fontes />} />
          <Route path="/configuracoes" element={<Configuracoes />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </TooltipProvider>
  </BrowserRouter>
)

export default App
