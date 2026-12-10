import { api } from '../servidor'
import { comUrls } from '../questoes/dados'
import type { Dificuldade, Letra, Origem } from '../questoes/tipos'
import type { ImagemResolvida } from '../questoes/render'

/** Filtros do banco do estudante (todos opcionais, valores como texto, iguais à URL). */
export interface FiltrosEstudo {
  disciplina?: string; serie?: string; conteudo?: string; competencia?: string; habilidade?: string
  dificuldade?: string; origem?: string; busca?: string
  situacao?: string // '' | nao_resolvidas | resolvidas | erradas | acertadas
}

export interface ItemBanco {
  id: string; serie: number | null; dificuldade: Dificuldade | null; origem: Origem; fonte: string | null
  ano_aplicacao: number | null; enunciado: string; conteudo: string | null; habilidades: number[]
  ultima: { correta: boolean; criado_em: string } | null
}

export interface QuestaoEstudo {
  id: string; disciplina_id: number; serie: number | null; dificuldade: Dificuldade | null; origem: Origem
  fonte: string | null; ano_aplicacao: number | null; contexto: string; enunciado: string
  alternativas: { letra: Letra; texto: string }[]
  imagens: { ordem: number; caminho: string; alt: string; legenda: string; url?: string }[]
  conteudos: { id: number; nome: string; principal: boolean }[]
  habilidades: { id: number; numero: number; competencia: number; descricao: string }[]
  tentativas: { alternativa: Letra; correta: boolean; criado_em: string }[]
}

export interface Resolucao {
  gabarito: Letra; interpretacao: string; fundamentacao: string; passo_a_passo: string; sintese: string
  comentarios: { letra: Letra; comentario: string }[]
}

export interface Periodo { inicio: string; total: number; acertos: number; tempo_segundos: number }
export interface Agregado { id: number; total: number; acertos: number }

export interface Desempenho {
  hoje: string
  total: number; acertos: number; tempo_segundos: number; questoes_distintas: number; sequencia_dias: number
  semana_atual: { total: number; acertos: number; tempo_segundos: number }
  meta: { questoes_semana: number; minutos_semana: number | null } | null
  semanas: Periodo[]; meses: Periodo[]
  por_serie: { serie: number; total: number; acertos: number }[]
  por_conteudo: (Agregado & { nome: string; serie: number; questoes: number })[]
  por_competencia: (Agregado & { numero: number })[]
  por_habilidade: (Agregado & { numero: number })[]
  recentes: { id: number; questao_id: string; correta: boolean; criado_em: string; conteudo: string | null }[]
}

export interface ContagemMapa { id: number; disponiveis: number; resolvidas: number }
export interface MapaEstudo {
  total: number; resolvidas: number
  series: ContagemMapa[]; conteudos: ContagemMapa[]; competencias: ContagemMapa[]; habilidades: ContagemMapa[]
}

export interface ItemHistorico {
  id: number; questao_id: string; alternativa: Letra; correta: boolean; tempo_segundos: number
  criado_em: string; disponivel: boolean; enunciado: string | null; conteudo: string | null
}

export interface Lista { id: string; titulo: string; filtros: FiltrosEstudo; questoes: string[]; criado_em: string }
export type QuestaoImpressa = QuestaoEstudo & { gabarito?: Letra; resolucao?: Resolucao }
export interface ListaImpressa { id: string; titulo: string; criado_em: string; filtros: FiltrosEstudo; total_original: number; questoes: QuestaoImpressa[] }

/** Remove chaves vazias antes de mandar ao servidor. */
export function limpar(f: FiltrosEstudo): FiltrosEstudo {
  return Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined && v !== '')) as FiltrosEstudo
}

async function chamar<T>(acao: string, args: Record<string, unknown> = {}): Promise<T> {
  return api<T>(acao, args)
}

const fuso = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo'

export const buscarBanco = (f: FiltrosEstudo, limite: number, deslocamento: number) =>
  chamar<{ total: number; itens: ItemBanco[] }>('estudo_buscar', { p: { ...limpar(f), limite, deslocamento } })

export const idsSessao = (f: FiltrosEstudo, quantidade: number) =>
  chamar<string[]>('estudo_sessao', { p: limpar(f), quantidade })

export async function carregarQuestaoEstudo(id: string): Promise<QuestaoEstudo> {
  const q = await chamar<QuestaoEstudo>('estudo_questao', { id })
  return { ...q, imagens: comUrls(q.imagens) }
}

export const carregarResolucao = (id: string) => chamar<Resolucao>('estudo_resolucao', { id })

export const responder = (id: string, alternativa: Letra, tempo: number) =>
  chamar<Resolucao & { correta: boolean; alternativa: Letra }>('responder', { questao: id, alternativa, tempo })

export const carregarDesempenho = () => chamar<Desempenho>('meu_desempenho', { fuso: fuso() })
export const carregarMapa = () => chamar<MapaEstudo>('mapa_estudo')

export const carregarHistorico = (resultado: 'todas' | 'acertos' | 'erros', limite: number, deslocamento: number) =>
  chamar<{ total: number; itens: ItemHistorico[] }>('meu_historico', { p: { resultado, limite, deslocamento } })

/** Apaga todo o histórico de quem está conectado. */
export async function apagarHistorico() {
  await chamar('apagar_historico')
}

export async function salvarMeta(questoes: number, minutos: number | null) {
  await chamar('salvar_meta', { questoes, minutos })
}

export const minhasListas = () => chamar<Lista[]>('minhas_listas')

export const montarLista = async (titulo: string, filtros: FiltrosEstudo, quantidade: number) =>
  (await chamar<{ id: string }>('montar_lista', { titulo, filtros: limpar(filtros), quantidade })).id

export async function apagarLista(id: string) {
  await chamar('apagar_lista', { id })
}

export async function carregarImpressao(id: string, versao: 'estudante' | 'professor'): Promise<ListaImpressa> {
  const l = await chamar<ListaImpressa>('lista_impressao', { id, versao })
  return { ...l, questoes: l.questoes.map((q) => ({ ...q, imagens: comUrls(q.imagens) })) }
}

export function imagensParaTexto(q: Pick<QuestaoEstudo, 'imagens'>): ImagemResolvida[] {
  return q.imagens.filter((i) => i.url).map((i) => ({ ordem: i.ordem, url: i.url!, alt: i.alt, legenda: i.legenda }))
}
