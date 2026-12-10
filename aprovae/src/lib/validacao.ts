export const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim())

/** Regras de senha: mínimo 8, com letra maiúscula, minúscula, número e símbolo. */
export function problemasSenha(s: string): string[] {
  const p: string[] = []
  if (s.length < 8) p.push('ter pelo menos 8 caracteres')
  if (!/[a-z]/.test(s)) p.push('ter uma letra minúscula')
  if (!/[A-Z]/.test(s)) p.push('ter uma letra maiúscula')
  if (!/[0-9]/.test(s)) p.push('ter um número')
  if (!/[^A-Za-z0-9]/.test(s)) p.push('ter um símbolo (ex.: @ # !)')
  return p
}

export function idadeEm(dataISO: string, hoje = new Date()): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataISO)) return null
  const [a, m, d] = dataISO.split('-').map(Number)
  const nasc = new Date(a, m - 1, d)
  if (Number.isNaN(nasc.getTime()) || nasc > hoje) return null
  let idade = hoje.getFullYear() - a
  if (hoje.getMonth() < m - 1 || (hoje.getMonth() === m - 1 && hoje.getDate() < d)) idade--
  return idade
}
