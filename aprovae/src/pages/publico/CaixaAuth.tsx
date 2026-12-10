import type { ReactNode } from 'react'

export function CaixaAuth({ titulo, sub, children, largura = 'max-w-md' }: { titulo: string; sub?: ReactNode; children: ReactNode; largura?: string }) {
  return (
    <div className="container-app py-10 sm:py-16">
      <div className={`cartao mx-auto w-full ${largura}`}>
        <h1 className="text-2xl font-extrabold sm:text-3xl">{titulo}</h1>
        {sub && <p className="mt-2 text-texto-suave">{sub}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  )
}
