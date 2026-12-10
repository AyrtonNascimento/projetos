import { useEffect, useRef, useState } from 'react'
import { PainelAcessibilidade } from './PainelAcessibilidade'

/** Botão fixo de acessibilidade, disponível em todas as páginas. */
export function BotaoAcessibilidade() {
  const [aberto, setAberto] = useState(false)
  const dialogo = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = dialogo.current
    if (!d) return
    if (aberto && !d.open) d.showModal()
    if (!aberto && d.open) d.close()
  }, [aberto])

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        className="print:hidden fixed bottom-4 left-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-marinho text-white shadow-lg ring-2 ring-white/70 hover:brightness-125"
        aria-label="Abrir opções de acessibilidade"
        title="Acessibilidade"
      >
        <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
          <circle cx="12" cy="4" r="2" />
          <path d="M19 8.5c0 .6-.4 1-1 1.1l-4 .6v3.3l1.9 6.2a1 1 0 0 1-1.9.6L12 15.2l-2 5.1a1 1 0 0 1-1.9-.6L10 13.5v-3.3l-4-.6a1 1 0 0 1 .3-2.1l5.2.7h1l5.2-.7c.7-.1 1.3.4 1.3 1z" />
        </svg>
      </button>
      <dialog
        ref={dialogo}
        onClose={() => setAberto(false)}
        onClick={(e) => { if (e.target === dialogo.current) setAberto(false) }}
        className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl border border-borda bg-superficie p-0 text-texto backdrop:bg-black/50"
        aria-labelledby="titulo-acess"
      >
        <div className="flex flex-col gap-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="titulo-acess" className="text-lg font-bold">Acessibilidade</h2>
            <button type="button" className="btn btn-texto" onClick={() => setAberto(false)}>Fechar</button>
          </div>
          <PainelAcessibilidade />
        </div>
      </dialog>
    </>
  )
}
