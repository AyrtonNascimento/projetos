import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import type { Competencia, Conteudo, Disciplina, Habilidade } from './tipos'

export interface Catalogos {
  disciplinas: Disciplina[]
  conteudos: Conteudo[]
  competencias: Competencia[]
  habilidades: Habilidade[]
}

let cache: Promise<Catalogos> | null = null

export function carregarCatalogos(forcar = false): Promise<Catalogos> {
  if (!cache || forcar) {
    cache = (async () => {
      const [d, c, k, h] = await Promise.all([
        supabase.from('disciplinas').select('*').order('ordem'),
        supabase.from('conteudos').select('*').order('serie').order('ordem'),
        supabase.from('competencias').select('*').order('area').order('numero'),
        supabase.from('habilidades').select('*').order('area').order('numero'),
      ])
      const erro = d.error || c.error || k.error || h.error
      if (erro) { cache = null; throw erro }
      return { disciplinas: d.data, conteudos: c.data, competencias: k.data, habilidades: h.data } as Catalogos
    })()
  }
  return cache
}

export function useCatalogos() {
  const [cat, setCat] = useState<Catalogos | null>(null)
  const [erro, setErro] = useState('')
  useEffect(() => {
    let ativo = true
    carregarCatalogos().then((c) => ativo && setCat(c)).catch((e) => ativo && setErro(e.message ?? String(e)))
    return () => { ativo = false }
  }, [])
  return { cat, erro, recarregar: () => carregarCatalogos(true).then(setCat) }
}

/** Área da matriz a que uma disciplina pertence (CN, MT, LC, CH). */
export function areaDaDisciplina(d: Disciplina | undefined): string {
  if (!d) return 'CN'
  if (d.area.startsWith('Matemática')) return 'MT'
  if (d.area.startsWith('Linguagens')) return 'LC'
  if (d.area.startsWith('Ciências Humanas')) return 'CH'
  return 'CN'
}
