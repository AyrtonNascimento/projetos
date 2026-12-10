import { lazy, Suspense, useEffect, useRef } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import { AcessibilidadeProvider, useAcessibilidade, type PrefsAcess } from './lib/acessibilidade'
import { supabaseConfigurado } from './lib/supabase'
import { BotaoAcessibilidade } from './components/BotaoAcessibilidade'
import { LayoutPublico } from './components/LayoutPublico'
import { LayoutApp } from './components/LayoutApp'
import { Carregando, RedirecionarPainel, RotaAutenticada, RotaPerfil } from './components/Rotas'
import Inicio from './pages/publico/Inicio'
import Entrar from './pages/publico/Entrar'
import Cadastro from './pages/publico/Cadastro'
import EsqueciSenha from './pages/publico/EsqueciSenha'
import RedefinirSenha from './pages/publico/RedefinirSenha'
import Termos from './pages/publico/Termos'
import Privacidade from './pages/publico/Privacidade'
import { ConfigPendente, ContaDesativada, NaoEncontrada } from './pages/publico/Simples'
import { PainelProfessor } from './pages/app/Paineis'
import MeuPerfil from './pages/app/MeuPerfil'
import TrocarSenha from './pages/app/TrocarSenha'
import MinhaAcessibilidade from './pages/app/MinhaAcessibilidade'
import VisaoGeral from './pages/app/admin/VisaoGeral'
import Usuarios from './pages/app/admin/Usuarios'
import Disciplinas from './pages/app/admin/Disciplinas'
import Registro from './pages/app/admin/Registro'

// Telas pesadas (KaTeX, pdf.js) carregam só quando usadas
const ListaQuestoes = lazy(() => import('./pages/app/questoes/ListaQuestoes'))
const EditorQuestao = lazy(() => import('./pages/app/questoes/EditorQuestao'))
const VerQuestao = lazy(() => import('./pages/app/questoes/VerQuestao'))
const Importacao = lazy(() => import('./pages/app/admin/Importacao'))
const ImportacaoWord = lazy(() => import('./pages/app/admin/ImportacaoWord'))
const Conteudos = lazy(() => import('./pages/app/admin/Conteudos'))
const Matriz = lazy(() => import('./pages/app/admin/Matriz'))
const PainelEstudante = lazy(() => import('./pages/app/estudante/Painel'))
const Banco = lazy(() => import('./pages/app/estudante/Banco'))
const Praticar = lazy(() => import('./pages/app/estudante/Praticar'))
const QuestaoEstudo = lazy(() => import('./pages/app/estudante/QuestaoEstudo'))
const EstudarPor = lazy(() => import('./pages/app/estudante/EstudarPor'))
const Desempenho = lazy(() => import('./pages/app/estudante/Desempenho'))
const Historico = lazy(() => import('./pages/app/estudante/Historico'))
const Listas = lazy(() => import('./pages/app/listas/Listas'))
const ImprimirLista = lazy(() => import('./pages/app/listas/ImprimirLista'))
const ate = (el: React.ReactNode) => <Suspense fallback={<Carregando />}>{el}</Suspense>

/** Ao entrar, aplica as preferências de acessibilidade salvas na conta. */
function SincronizarPreferencias() {
  const { profile } = useAuth()
  const { substituir } = useAcessibilidade()
  const aplicadoPara = useRef<string | null>(null)
  useEffect(() => {
    if (!profile || aplicadoPara.current === profile.id) return
    aplicadoPara.current = profile.id
    const p = profile.preferencias_acessibilidade as PrefsAcess
    if (p && Object.keys(p).length) substituir(p)
  }, [profile, substituir])
  return null
}

/** Move o foco para o conteúdo ao trocar de página (leitores de tela) e volta ao topo. */
function FocoAoNavegar() {
  const { pathname, hash } = useLocation()
  const primeira = useRef(true)
  useEffect(() => {
    if (primeira.current) { primeira.current = false; return }
    if (hash) { document.getElementById(hash.slice(1))?.scrollIntoView(); return }
    window.scrollTo(0, 0)
    document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true })
  }, [pathname, hash])
  return null
}

export default function App() {
  return (
    <AcessibilidadeProvider>
      <AuthProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || undefined}>
          <SincronizarPreferencias />
          <FocoAoNavegar />
          <Routes>
            <Route element={<LayoutPublico />}>
              <Route index element={<Inicio />} />
              <Route path="termos" element={<Termos />} />
              <Route path="privacidade" element={<Privacidade />} />
              {supabaseConfigurado ? (
                <>
                  <Route path="entrar" element={<Entrar />} />
                  <Route path="cadastro" element={<Cadastro />} />
                  <Route path="esqueci-senha" element={<EsqueciSenha />} />
                  <Route path="redefinir-senha" element={<RedefinirSenha />} />
                  <Route path="conta-desativada" element={<ContaDesativada />} />
                </>
              ) : (
                <>
                  {['entrar', 'cadastro', 'esqueci-senha', 'redefinir-senha', 'app/*'].map((p) => (
                    <Route key={p} path={p} element={<ConfigPendente />} />
                  ))}
                </>
              )}
              <Route path="*" element={<NaoEncontrada />} />
            </Route>

            {supabaseConfigurado && (
              <Route path="app" element={<RotaAutenticada />}>
                <Route element={<LayoutApp />}>
                  <Route index element={<RedirecionarPainel />} />
                  <Route path="perfil" element={<MeuPerfil />} />
                  <Route path="trocar-senha" element={<TrocarSenha />} />
                  <Route path="acessibilidade" element={<MinhaAcessibilidade />} />
                  <Route element={<RotaPerfil perfis={['estudante']} />}>
                    <Route path="estudante" element={ate(<PainelEstudante />)} />
                  </Route>
                  <Route element={<RotaPerfil perfis={['estudante', 'admin']} />}>
                    <Route path="estudar" element={ate(<Banco />)} />
                    <Route path="estudar/praticar" element={ate(<Praticar />)} />
                    <Route path="estudar/questao/:id" element={ate(<QuestaoEstudo />)} />
                    <Route path="estudar/por/:modo" element={ate(<EstudarPor />)} />
                    <Route path="desempenho" element={ate(<Desempenho />)} />
                    <Route path="historico" element={ate(<Historico />)} />
                  </Route>
                  <Route path="listas" element={ate(<Listas />)} />
                  <Route element={<RotaPerfil perfis={['professor', 'instituicao']} />}>
                    <Route path="professor" element={<PainelProfessor />} />
                  </Route>
                  <Route path="questoes" element={<RotaPerfil perfis={['professor', 'instituicao', 'admin']} />}>
                    <Route index element={ate(<ListaQuestoes />)} />
                    <Route path="nova" element={ate(<EditorQuestao />)} />
                    <Route path=":id" element={ate(<VerQuestao />)} />
                    <Route path=":id/editar" element={ate(<EditorQuestao />)} />
                  </Route>
                  <Route path="admin" element={<RotaPerfil perfis={['admin']} />}>
                    <Route index element={<VisaoGeral />} />
                    <Route path="usuarios" element={<Usuarios />} />
                    <Route path="disciplinas" element={<Disciplinas />} />
                    <Route path="registro" element={<Registro />} />
                    <Route path="importacao" element={ate(<Importacao />)} />
                    <Route path="importacao-word" element={ate(<ImportacaoWord />)} />
                    <Route path="conteudos" element={ate(<Conteudos />)} />
                    <Route path="matriz" element={ate(<Matriz />)} />
                  </Route>
                </Route>
                {/* Folha de impressão: sem menu lateral */}
                <Route path="listas/:id/imprimir" element={ate(<ImprimirLista />)} />
              </Route>
            )}
          </Routes>
          <BotaoAcessibilidade />
        </BrowserRouter>
      </AuthProvider>
    </AcessibilidadeProvider>
  )
}
