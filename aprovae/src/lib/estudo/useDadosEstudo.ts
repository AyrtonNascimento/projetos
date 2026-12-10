import { useCallback, useEffect, useState } from 'react'
import { buscarBanco, carregarDesempenho, carregarMapa, type Desempenho, type MapaEstudo } from './api'
import { recomendar, type Recomendacao } from './indicadores'
import { useCatalogos, type Catalogos } from '../questoes/catalogos'
import { traduzirErro } from '../servidor'

export interface DadosEstudo { des: Desempenho; mapa: MapaEstudo; erradas: number; cat: Catalogos; recs: Recomendacao[] }

/** Desempenho + mapa do banco + recomendações (painel e Meu Desempenho). */
export function useDadosEstudo() {
  const { cat, erro: erroCat } = useCatalogos()
  const [base, setBase] = useState<{ des: Desempenho; mapa: MapaEstudo; erradas: number } | null>(null)
  const [erro, setErro] = useState('')

  const recarregar = useCallback(async () => {
    try {
      const [des, mapa, err] = await Promise.all([carregarDesempenho(), carregarMapa(), buscarBanco({ situacao: 'erradas' }, 1, 0)])
      setBase({ des, mapa, erradas: err.total }); setErro('')
    } catch (e) {
      setErro(traduzirErro((e as Error).message))
    }
  }, [])

  useEffect(() => { void recarregar() }, [recarregar])

  let dados: DadosEstudo | null = null
  if (cat && base) {
    const disp = new Map(base.mapa.conteudos.map((c) => [c.id, { disponiveis: c.disponiveis, resolvidas: c.resolvidas }]))
    const recs = recomendar({
      porConteudo: base.des.por_conteudo,
      catalogo: cat.conteudos.filter((c) => c.ativo),
      disponiveisPorConteudo: disp,
      erradasPendentes: base.erradas,
    })
    dados = { ...base, cat, recs }
  }
  return { dados, erro: erroCat || erro, recarregar }
}
