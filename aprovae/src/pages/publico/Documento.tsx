import type { ReactNode } from 'react'
import { VERSAO_TERMOS } from '../../lib/tipos'

export function Documento({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <article className="container-app max-w-3xl py-10 sm:py-14 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_p]:mt-3 [&_ul]:mt-3">
      <h1 className="text-3xl font-extrabold sm:text-4xl">{titulo}</h1>
      <p className="mt-2 text-sm text-texto-suave">Versão {VERSAO_TERMOS}</p>
      <div className="mt-4 rounded-xl border-l-4 border-destaque bg-superficie-2 p-4 text-sm">
        Minuta em revisão jurídica antes do lançamento comercial. Itens entre colchetes serão preenchidos com os dados oficiais da empresa.
      </div>
      {children}
    </article>
  )
}
