import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Logo } from './Logo'
import { useAuth } from '../lib/auth'
import { NOME_PERFIL, type Perfil } from '../lib/tipos'

interface Item { para: string; rotulo: string; fim?: boolean }

/** Só entram no menu as telas que já existem e funcionam. */
function itensDoMenu(perfil: Perfil): { grupo: string; itens: Item[] }[] {
  const conta: Item[] = [
    { para: '/app/perfil', rotulo: 'Meu Perfil' },
    { para: '/app/acessibilidade', rotulo: 'Minha Acessibilidade' },
  ]
  if (perfil === 'admin') {
    return [
      { grupo: 'Administração', itens: [
        { para: '/app/admin', rotulo: 'Visão geral', fim: true },
        { para: '/app/admin/usuarios', rotulo: 'Usuários' },
        { para: '/app/admin/registro', rotulo: 'Registro de atividades' },
      ] },
      { grupo: 'Banco de questões', itens: [
        { para: '/app/questoes', rotulo: 'Questões' },
        { para: '/app/admin/importacao', rotulo: 'Importar PDF' },
        { para: '/app/admin/importacao-word', rotulo: 'Importar Word' },
        { para: '/app/admin/disciplinas', rotulo: 'Disciplinas' },
        { para: '/app/admin/conteudos', rotulo: 'Conteúdos' },
        { para: '/app/admin/matriz', rotulo: 'Competências e habilidades' },
      ] },
      { grupo: 'Área do estudante (prévia)', itens: [
        { para: '/app/estudar', rotulo: 'Banco do estudante' },
        { para: '/app/desempenho', rotulo: 'Meu desempenho' },
        { para: '/app/listas', rotulo: 'Listas em PDF' },
      ] },
      { grupo: 'Minha conta', itens: conta },
    ]
  }
  if (perfil === 'professor' || perfil === 'instituicao') {
    return [{ grupo: 'Professor', itens: [
      { para: '/app/professor', rotulo: 'Painel docente', fim: true },
      { para: '/app/questoes', rotulo: 'Banco de questões' },
      { para: '/app/listas', rotulo: 'Listas em PDF' },
    ] }, { grupo: 'Minha conta', itens: conta }]
  }
  return [
    { grupo: 'Estudante', itens: [
      { para: '/app/estudante', rotulo: 'Meu Painel', fim: true },
      { para: '/app/estudar', rotulo: 'Banco de Questões', fim: true },
      { para: '/app/estudar/por/serie', rotulo: 'Estudar por Série' },
      { para: '/app/estudar/por/conteudo', rotulo: 'Estudar por Conteúdo' },
      { para: '/app/estudar/por/competencia', rotulo: 'Estudar por Competência' },
      { para: '/app/estudar/por/habilidade', rotulo: 'Estudar por Habilidade' },
      { para: '/app/listas', rotulo: 'Listas em PDF' },
      { para: '/app/desempenho', rotulo: 'Meu Desempenho' },
      { para: '/app/historico', rotulo: 'Histórico' },
    ] },
    { grupo: 'Minha conta', itens: conta },
  ]
}

export function LayoutApp() {
  const { profile, sair } = useAuth()
  const [aberto, setAberto] = useState(false)
  const local = useLocation()
  useEffect(() => setAberto(false), [local.pathname])
  if (!profile) return null

  const grupos = itensDoMenu(profile.perfil)
  const navegacao = (
    <nav aria-label="Menu principal" className="flex flex-col gap-6">
      {grupos.map((g) => (
        <div key={g.grupo}>
          <p className="mb-2 px-3 text-xs font-bold uppercase tracking-wider text-white/60">{g.grupo}</p>
          <ul className="flex flex-col gap-1">
            {g.itens.map((i) => (
              <li key={i.para}>
                <NavLink
                  to={i.para}
                  end={i.fim}
                  className={({ isActive }) =>
                    `block rounded-xl px-3 py-2.5 font-semibold ${isActive ? 'bg-turquesa text-marinho' : 'text-white/90 hover:bg-white/10'}`
                  }
                >
                  {i.rotulo}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <a href="#conteudo-app" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-destaque focus:px-4 focus:py-2 focus:text-marinho">
        Pular para o conteúdo
      </a>

      {/* Barra lateral (desktop) */}
      <aside className="hidden bg-marinho p-5 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:gap-8 lg:overflow-y-auto">
        <Link to="/app" aria-label="Meu painel"><Logo tamanho={34} claro /></Link>
        {navegacao}
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-borda bg-superficie/95 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              className="btn btn-texto lg:hidden"
              aria-expanded={aberto}
              aria-controls="menu-app"
              onClick={() => setAberto(true)}
            >
              <span className="sr-only">Abrir menu</span>
              <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </button>
            <Link to="/app" className="lg:hidden" aria-label="Meu painel"><Logo tamanho={28} /></Link>
          </div>
          <div className="flex min-w-0 items-center gap-3">
            <div className="hidden min-w-0 text-right sm:block">
              <p className="truncate text-sm font-semibold">{profile.nome_completo}</p>
              <p className="text-xs text-texto-suave">{NOME_PERFIL[profile.perfil]}</p>
            </div>
            <button type="button" className="btn btn-secundario px-4 py-2" onClick={() => void sair()}>Sair</button>
          </div>
        </header>

        {/* Menu móvel */}
        {aberto && (
          <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <button type="button" className="absolute inset-0 bg-black/50" aria-label="Fechar menu" onClick={() => setAberto(false)} />
            <div id="menu-app" className="absolute inset-y-0 left-0 flex w-[min(18rem,85vw)] flex-col gap-6 overflow-y-auto bg-marinho p-5">
              <div className="flex items-center justify-between">
                <Logo tamanho={30} claro />
                <button type="button" className="rounded-lg px-3 py-2 font-semibold text-white hover:bg-white/10" onClick={() => setAberto(false)}>Fechar</button>
              </div>
              {navegacao}
            </div>
          </div>
        )}

        <main id="conteudo-app" tabIndex={-1} className="container-app flex-1 py-6 pb-24 sm:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
