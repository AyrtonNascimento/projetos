import { useId, useState } from 'react'
import { problemasSenha } from '../lib/validacao'

interface Props {
  rotulo: string
  valor: string
  onChange: (v: string) => void
  autoComplete: 'current-password' | 'new-password'
  mostrarRegras?: boolean
  erro?: string
}

export function CampoSenha({ rotulo, valor, onChange, autoComplete, mostrarRegras, erro }: Props) {
  const id = useId()
  const [visivel, setVisivel] = useState(false)
  const faltam = mostrarRegras ? problemasSenha(valor) : []
  return (
    <div className="campo">
      <label htmlFor={id} className="rotulo">{rotulo}</label>
      <div className="relative">
        <input
          id={id}
          type={visivel ? 'text' : 'password'}
          className="entrada pr-24"
          value={valor}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          required
          aria-invalid={!!erro}
          aria-describedby={mostrarRegras ? `${id}-regras` : undefined}
        />
        <button
          type="button"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg px-3 py-1.5 text-sm font-semibold text-primaria hover:bg-superficie-2"
          onClick={() => setVisivel((v) => !v)}
          aria-pressed={visivel}
        >
          {visivel ? 'Ocultar' : 'Mostrar'}
        </button>
      </div>
      {mostrarRegras && (
        <p id={`${id}-regras`} className="ajuda" aria-live="polite">
          {valor && faltam.length === 0
            ? '✓ Senha forte.'
            : `A senha precisa ${faltam.length ? faltam.join(', ') : 'ter 8+ caracteres, maiúscula, minúscula, número e símbolo'}.`}
        </p>
      )}
      {erro && <p className="erro-campo">{erro}</p>}
    </div>
  )
}
