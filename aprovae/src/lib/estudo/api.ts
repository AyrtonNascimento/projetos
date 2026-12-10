import { supabase } from '../supabase'
import { BUCKET_QUESTOES } from '../questoes/dados'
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

async function chamar<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args)
  if (error) throw error
  return data as T
}

const fuso = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo'

export const buscarBanco = (f: FiltrosEstudo, limite: number, deslocamento: number) =>
  chamar<{ total: number; itens: ItemBanco[] }>('estudo_buscar', { p: { ...limpar(f), limite, deslocamento } })

export const idsSessao = (f: FiltrosEstudo, quantidade: number) =>
  chamar<string[]>('estudo_sessao', { p: limpar(f), p_quantidade: quantidade })

export async function carregarQuestaoEstudo(id: string): Promise<QuestaoEstudo> {
  const q = await chamar<QuestaoEstudo>('estudo_questao', { p_id: id })
  return { ...q, imagens: await assinarImagens(q.imagens) }
}

export const carregarResolucao = (id: string) => chamar<Resolucao>('estudo_resolucao', { p_id: id })

export const responder = (id: string, alternativa: Letra, tempo: number) =>
  chamar<Resolucao & { correta: boolean; alternativa: Letra }>('responder_questao', { p_questao: id, p_alternativa: alternativa, p_tempo: tempo })

export const carregarDesempenho = () => chamar<Desempenho>('meu_desempenho', { p_fuso: fuso() })
export const carregarMapa = () => chamar<MapaEstudo>('mapa_estudo')

export const carregarHistorico = (resultado: 'todas' | 'acertos' | 'erros', limite: number, deslocamento: number) =>
  chamar<{ total: number; itens: ItemHistorico[] }>('meu_historico', { p: { resultado, limite, deslocamento } })

export async function apagarHistorico(estudanteId: string) {
  const { error } = await supabase.from('respostas').delete().eq('estudante_id', estudanteId)
  if (error) throw error
}

export async function salvarMeta(estudanteId: string, questoes: number, minutos: number | null) {
  const { error } = await supabase.from('metas_estudo').upsert({
    estudante_id: estudanteId, questoes_semana: questoes, minutos_semana: minutos, atualizado_em: new Date().toISOString(),
  })
  if (error) throw error
}

export async function minhasListas(): Promise<Lista[]> {
  const { data, error } = await supabase.from('listas').select('id,titulo,filtros,questoes,criado_em').order('criado_em', { ascending: false })
  if (error) throw error
  return (data ?? []) as Lista[]
}

export const montarLista = (titulo: string, filtros: FiltrosEstudo, quantidade: number) =>
  chamar<string>('montar_lista', { p_titulo: titulo, p_filtros: limpar(filtros), p_quantidade: quantidade })

export async function apagarLista(id: string) {
  const { error } = await supabase.from('listas').delete().eq('id', id)
  if (error) throw error
}

export async function carregarImpressao(id: string, versao: 'estudante' | 'professor'): Promise<ListaImpressa> {
  const l = await chamar<ListaImpressa>('lista_impressao', { p_lista: id, p_versao: versao })
  const todas = await assinarImagens(l.questoes.flatMap((q) => q.imagens))
  const porCaminho = new Map(todas.map((i) => [i.caminho, i.url]))
  return { ...l, questoes: l.questoes.map((q) => ({ ...q, imagens: q.imagens.map((i) => ({ ...i, url: porCaminho.get(i.caminho) })) })) }
}

async function assinarImagens<T extends { caminho: string }>(imgs: T[]): Promise<(T & { url?: string })[]> {
  if (!imgs.length) return imgs
  const { data } = await supabase.storage.from(BUCKET_QUESTOES).createSignedUrls(imgs.map((i) => i.caminho), 3600)
  return imgs.map((i) => ({ ...i, url: data?.find((d) => d.path === i.caminho)?.signedUrl ?? undefined }))
}

export function imagensParaTexto(q: Pick<QuestaoEstudo, 'imagens'>): ImagemResolvida[] {
  return q.imagens.filter((i) => i.url).map((i) => ({ ordem: i.ordem, url: i.url!, alt: i.alt, legenda: i.legenda }))
}
