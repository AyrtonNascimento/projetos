export type Perfil = 'estudante' | 'professor' | 'instituicao' | 'admin'

export interface Profile {
  id: string
  email: string
  nome_completo: string
  data_nascimento: string
  perfil: Perfil
  instituicao: string | null
  uf: string
  municipio: string
  municipio_ibge: number | null
  responsavel_nome: string | null
  responsavel_email: string | null
  termos_versao: string
  termos_aceitos_em: string
  deve_trocar_senha: boolean
  ativo: boolean
  preferencias_acessibilidade: Record<string, unknown>
  criado_em: string
  atualizado_em: string
}

export const NOME_PERFIL: Record<Perfil, string> = {
  estudante: 'Estudante',
  professor: 'Professor(a)',
  instituicao: 'Instituição',
  admin: 'Administrador(a)',
}

/** Versão vigente dos Termos de Uso e da Política de Privacidade. */
export const VERSAO_TERMOS = '2026-12'
