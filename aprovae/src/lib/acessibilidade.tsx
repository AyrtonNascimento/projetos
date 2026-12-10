import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

export interface PrefsAcess {
  tema?: 'claro' | 'escuro'
  contraste?: boolean
  reduzirMovimento?: boolean
  /** tamanho da fonte em % (100 = padrão) */
  fonte?: number
}

const CHAVE = 'aprovae:acess'
const ler = (): PrefsAcess => {
  try { return JSON.parse(localStorage.getItem(CHAVE) || '{}') } catch { return {} }
}

export function aplicarPrefs(p: PrefsAcess) {
  const h = document.documentElement
  const escuro = p.tema ? p.tema === 'escuro' : matchMedia('(prefers-color-scheme: dark)').matches
  h.classList.toggle('dark', escuro)
  h.classList.toggle('contraste', !!p.contraste)
  h.classList.toggle('sem-movimento', !!p.reduzirMovimento)
  h.style.fontSize = p.fonte && p.fonte !== 100 ? `${p.fonte}%` : ''
}

interface Ctx { prefs: PrefsAcess; mudar: (p: Partial<PrefsAcess>) => void; substituir: (p: PrefsAcess) => void }
const C = createContext<Ctx | null>(null)

export function AcessibilidadeProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<PrefsAcess>(ler)
  useEffect(() => {
    aplicarPrefs(prefs)
    localStorage.setItem(CHAVE, JSON.stringify(prefs))
  }, [prefs])
  return (
    <C.Provider value={{ prefs, mudar: (p) => setPrefs((a) => ({ ...a, ...p })), substituir: setPrefs }}>
      {children}
    </C.Provider>
  )
}

export function useAcessibilidade() {
  const c = useContext(C)
  if (!c) throw new Error('useAcessibilidade fora do provider')
  return c
}
