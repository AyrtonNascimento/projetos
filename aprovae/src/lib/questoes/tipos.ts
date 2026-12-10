export type Letra = 'A' | 'B' | 'C' | 'D' | 'E'
export const LETRAS: Letra[] = ['A', 'B', 'C', 'D', 'E']

export type Dificuldade = 'facil' | 'media' | 'dificil'
export type Origem = 'enem_oficial' | 'adaptada' | 'autoral' | 'terceiros'
export type Licenca = 'propria' | 'publica_oficial' | 'citacao_fonte' | 'terceiros_autorizada' | 'terceiros_uso_interno'
export type Status = 'rascunho' | 'em_revisao' | 'aprovada' | 'arquivada'
export type Visibilidade = 'privada' | 'publica'

export const NOME_DIFICULDADE: Record<Dificuldade, string> = { facil: 'Fácil', media: 'Média', dificil: 'Difícil' }
export const NOME_ORIGEM: Record<Origem, string> = {
  enem_oficial: 'ENEM oficial',
  adaptada: 'Adaptada',
  autoral: 'Autoral',
  terceiros: 'De terceiros',
}
export const NOME_LICENCA: Record<Licenca, string> = {
  propria: 'Própria (APROVAÊ/autor)',
  publica_oficial: 'Pública oficial (INEP)',
  citacao_fonte: 'Vestibular/concurso, com a instituição citada',
  terceiros_autorizada: 'Terceiros, com autorização',
  terceiros_uso_interno: 'Terceiros — só uso interno',
}
export const NOME_STATUS: Record<Status, string> = {
  rascunho: 'Rascunho',
  em_revisao: 'Em revisão',
  aprovada: 'Aprovada',
  arquivada: 'Arquivada',
}

export interface Disciplina { id: number; slug: string; nome: string; area: string; ativa: boolean; ordem: number }
export interface Conteudo { id: number; disciplina_id: number; serie: number; nome: string; ordem: number; ativo: boolean }
export interface Competencia { id: number; area: string; numero: number; descricao: string }
export interface Habilidade { id: number; area: string; numero: number; competencia_id: number; descricao: string }

export interface Alternativa { letra: Letra; texto: string; comentario: string }
export interface ImagemQuestao { id?: string; ordem: number; caminho: string; alt: string; legenda: string; largura?: number | null; altura?: number | null; url?: string }
export interface VinculoHabilidade { habilidade_id: number; validada: boolean; validada_por?: string | null; validada_em?: string | null }

export interface Questao {
  id?: string
  disciplina_id: number
  serie: number | null
  dificuldade: Dificuldade | null
  origem: Origem
  fonte: string
  ano_aplicacao: number | null
  licenca: Licenca
  contexto: string
  enunciado: string
  gabarito: Letra | null
  res_interpretacao: string
  res_fundamentacao: string
  res_passo_a_passo: string
  res_sintese: string
  resolucao_original: string
  status: Status
  visibilidade: Visibilidade
  autor_id?: string | null
  revisado_em?: string | null
  importacao_id?: string | null
  numero_origem?: number | null
  paginas_origem?: number[]
  notas_importacao?: string
  assinatura?: string | null
  criado_em?: string
  atualizado_em?: string
}

export interface QuestaoCompleta {
  questao: Questao
  alternativas: Alternativa[]
  conteudos: { conteudo_id: number; principal: boolean }[]
  habilidades: VinculoHabilidade[]
  imagens: ImagemQuestao[]
}

export const habCodigo = (h: Pick<Habilidade, 'numero'>) => `H${h.numero}`
