import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { Logo } from './Logo'
import { useAuth } from '../lib/auth'

const secoes = [
  { href: '/#proposta', rotulo: 'Proposta' },
  { href: '/#como-funciona', rotulo: 'Como funciona' },
  { href: '/#estudantes', rotulo: 'Estudantes' },
  { href: '/#professores', rotulo: 'Professores' },
  { href: '/#acessibilidade', rotulo: 'Acessibilidade' },
  { href: '/#planos', rotulo: 'Planos' },
  { href: '/#faq', rotulo: 'Dúvidas' },
]

export function LayoutPublico() {
  const { session } = useAuth()
  const [menu, setMenu] = useState(false)
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-destaque focus:px-4 focus:py-2 focus:text-marinho">
        Pular para o conteúdo
      </a>
      <header className="sticky top-0 z-30 border-b border-borda bg-superficie/95 backdrop-blur">
        <div className="container-app flex h-16 items-center justify-between gap-3">
          <Link to="/" aria-label="APROVAÊ — página inicial"><Logo tamanho={34} /></Link>
          <nav aria-label="Seções" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {secoes.map((s) => (
                <li key={s.href}><a href={s.href} className="rounded-lg px-3 py-2 text-sm font-semibold text-texto-suave hover:bg-superficie-2 hover:text-texto">{s.rotulo}</a></li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center gap-2">
            {session ? (
              <Link to="/app" className="btn btn-primario">Meu painel</Link>
            ) : (
              <>
                <NavLink to="/entrar" className="btn btn-texto hidden sm:inline-flex">Entrar</NavLink>
                <Link to="/cadastro" className="btn btn-destaque px-4">Criar conta</Link>
              </>
            )}
            <button
              type="button"
              className="btn btn-texto lg:hidden"
              aria-expanded={menu}
              aria-controls="menu-publico"
              onClick={() => setMenu((m) => !m)}
            >
              <span className="sr-only">Menu</span>
              <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </button>
          </div>
        </div>
        <nav id="menu-publico" aria-label="Seções" hidden={!menu} className="border-t border-borda lg:hidden">
          <ul className="container-app flex flex-col py-2">
            {secoes.map((s) => (
              <li key={s.href}><a href={s.href} onClick={() => setMenu(false)} className="block rounded-lg px-3 py-3 font-semibold hover:bg-superficie-2">{s.rotulo}</a></li>
            ))}
            {!session && <li><Link to="/entrar" onClick={() => setMenu(false)} className="block rounded-lg px-3 py-3 font-semibold hover:bg-superficie-2">Entrar</Link></li>}
          </ul>
        </nav>
      </header>
      <main id="conteudo" className="flex-1" tabIndex={-1}>
        <Outlet />
      </main>
      <Rodape />
    </div>
  )
}

export function Rodape() {
  return (
    <footer className="bg-marinho pb-20 pt-10 text-white/85 sm:pb-10">
      <div className="container-app flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-sm">
          <Logo tamanho={36} claro />
          <p className="mt-3 text-sm">Seu conhecimento abre caminhos. Sua aprovação começa aqui!</p>
        </div>
        <nav aria-label="Institucional" className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm">
          <Link to="/termos" className="hover:text-turquesa">Termos de uso</Link>
          <Link to="/privacidade" className="hover:text-turquesa">Privacidade (LGPD)</Link>
          <a href={`${import.meta.env.BASE_URL}#acessibilidade`} className="hover:text-turquesa">Acessibilidade</a>
          <a href={`${import.meta.env.BASE_URL}#contato`} className="hover:text-turquesa">Contato</a>
        </nav>
      </div>
      <p className="container-app mt-8 border-t border-white/15 pt-6 text-xs text-white/70">
        © {new Date().getFullYear()} APROVAÊ. As estimativas de desempenho da plataforma não são notas oficiais do INEP.
      </p>
    </footer>
  )
}
