// Regras dos indicadores do estudante. Funções puras (testadas em scripts/testes/testar-indicadores.ts).

/** Mínimo de respostas para classificar um conteúdo/habilidade (evita julgar com 1 ou 2 respostas). */
export const MIN_DOMINIO = 5
export const MIN_REFORCO = 3
export const LIMIAR_DOMINIO = 0.8
export const LIMIAR_REFORCO = 0.6

export type Situacao = 'dominado' | 'reforco' | 'em_andamento' | 'poucos_dados'

export function aproveitamento(acertos: number, total: number): number | null {
  return total > 0 ? acertos / total : null
}

export function situacao(acertos: number, total: number): Situacao {
  const a = aproveitamento(acertos, total)
  if (a === null || total < MIN_REFORCO) return 'poucos_dados'
  if (total >= MIN_DOMINIO && a >= LIMIAR_DOMINIO) return 'dominado'
  if (a < LIMIAR_REFORCO) return 'reforco'
  return 'em_andamento'
}

export const NOME_SITUACAO: Record<Situacao, string> = {
  dominado: 'Dominado',
  reforco: 'Precisa de reforço',
  em_andamento: 'Em andamento',
  poucos_dados: 'Poucas respostas',
}

export function pct(v: number | null, casas = 0): string {
  return v === null ? '—' : `${(v * 100).toFixed(casas).replace('.', ',')}%`
}

export function formatarTempo(seg: number): string {
  if (seg < 60) return seg > 0 ? `${seg} s` : '0 min'
  const min = Math.round(seg / 60)
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m ? `${h} h ${m} min` : `${h} h`
}

export interface ConteudoDesempenho { id: number; nome: string; serie: number; total: number; acertos: number }
export interface ConteudoCatalogo { id: number; nome: string; serie: number; ordem: number }
export interface Recomendacao { tipo: 'reforcar' | 'comecar' | 'revisar_erros' | 'meta'; titulo: string; texto: string; filtros: Record<string, string> }

/**
 * Recomendações a partir das respostas do estudante. Ordem:
 * 1) conteúdos com baixo aproveitamento (piores primeiro);
 * 2) refazer questões erradas, se houver;
 * 3) conteúdos com questões disponíveis que ele ainda não começou (por série e ordem pedagógica).
 */
export function recomendar(opts: {
  porConteudo: ConteudoDesempenho[]
  catalogo: ConteudoCatalogo[]
  disponiveisPorConteudo: Map<number, { disponiveis: number; resolvidas: number }>
  erradasPendentes: number
  limite?: number
}): Recomendacao[] {
  const { porConteudo, catalogo, disponiveisPorConteudo, erradasPendentes, limite = 4 } = opts
  const recs: Recomendacao[] = []

  const fracos = porConteudo
    .filter((c) => situacao(c.acertos, c.total) === 'reforco')
    .sort((a, b) => a.acertos / a.total - b.acertos / b.total || b.total - a.total)
  for (const c of fracos.slice(0, 2)) {
    const disp = disponiveisPorConteudo.get(c.id)
    const temNovas = disp ? disp.disponiveis > disp.resolvidas : false
    recs.push({
      tipo: 'reforcar',
      titulo: `Reforçar: ${c.nome}`,
      texto: `Você acertou ${c.acertos} de ${c.total} (${pct(c.acertos / c.total)}). ${temNovas ? 'Pratique questões novas deste conteúdo e leia as resoluções.' : 'Refaça as que errou e leia as resoluções com calma.'}`,
      filtros: { conteudo: String(c.id), situacao: temNovas ? 'nao_resolvidas' : 'erradas' },
    })
  }

  if (erradasPendentes > 0) {
    recs.push({
      tipo: 'revisar_erros',
      titulo: 'Refazer questões que você errou',
      texto: `${erradasPendentes} questão(ões) ainda estão com a última resposta errada. Refazer é uma das formas mais eficientes de aprender.`,
      filtros: { situacao: 'erradas' },
    })
  }

  const tentados = new Set(porConteudo.map((c) => c.id))
  const novos = catalogo
    .filter((c) => !tentados.has(c.id) && (disponiveisPorConteudo.get(c.id)?.disponiveis ?? 0) > 0)
    .sort((a, b) => a.serie - b.serie || a.ordem - b.ordem)
  for (const c of novos) {
    if (recs.length >= limite) break
    const n = disponiveisPorConteudo.get(c.id)!.disponiveis
    recs.push({
      tipo: 'comecar',
      titulo: `Começar: ${c.nome}`,
      texto: `${c.serie}º ano · ${n} questão(ões) disponível(is) que você ainda não resolveu.`,
      filtros: { conteudo: String(c.id) },
    })
  }
  return recs.slice(0, limite)
}

/** Rótulo curto de uma semana (ex.: "8 dez"). */
export function rotuloData(iso: string, mes = false): string {
  const [a, m, d] = iso.split('-').map(Number)
  const dt = new Date(a, m - 1, d)
  return mes
    ? dt.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }).replace('.', '').replace(' de ', '/')
    : dt.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '').replace(' de ', ' ')
}
