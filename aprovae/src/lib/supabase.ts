import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** true quando o .env.local ainda não foi preenchido */
export const supabaseConfigurado = Boolean(url && anonKey && !url.includes('SEU-PROJETO'))

export const supabase: SupabaseClient = createClient(
  supabaseConfigurado ? url! : 'http://localhost:54321',
  supabaseConfigurado ? anonKey! : 'nao-configurado',
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } },
)

/** Traduz mensagens comuns do Supabase Auth para português simples. */
export function traduzirErro(msg?: string | null): string {
  if (!msg) return 'Algo deu errado. Tente novamente.'
  const m = msg.toLowerCase()
  if (m.includes('invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (m.includes('email not confirmed')) return 'Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada (e o spam).'
  if (m.includes('user already registered')) return 'Já existe uma conta com este e-mail. Tente entrar ou recuperar a senha.'
  if (m.includes('password should be')) return 'A senha não atende aos requisitos mínimos.'
  if (m.includes('rate limit') || m.includes('too many')) return 'Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.'
  if (m.includes('same as the old') || m.includes('different from the old')) return 'A nova senha precisa ser diferente da atual.'
  if (m.includes('failed to fetch') || m.includes('network')) return 'Sem conexão com o servidor. Verifique sua internet.'
  if (m.includes('database error saving new user')) return 'Não foi possível concluir o cadastro. Confira os dados informados.'
  return msg
}
