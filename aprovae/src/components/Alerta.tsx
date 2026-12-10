import type { ReactNode } from 'react'

type Tipo = 'erro' | 'sucesso' | 'info'
const estilos: Record<Tipo, string> = {
  erro: 'border-erro text-erro',
  sucesso: 'border-sucesso text-sucesso',
  info: 'border-primaria text-texto',
}

/** Mensagem anunciada por leitores de tela (role=alert para erro, status para o resto). */
export function Alerta({ tipo = 'info', children }: { tipo?: Tipo; children: ReactNode }) {
  return (
    <div
      role={tipo === 'erro' ? 'alert' : 'status'}
      className={`rounded-xl border-l-4 bg-superficie-2 px-4 py-3 text-sm font-medium ${estilos[tipo]}`}
    >
      {children}
    </div>
  )
}
