// Cria (ou promove) a conta de administrador geral da APROVAÊ.
// Uso:  npm run criar-admin        (lê as variáveis do arquivo .env.local)
//
// Variáveis necessárias: VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
// ADMIN_EMAIL, ADMIN_PASSWORD (e opcionalmente ADMIN_NOME).
// A senha é enviada só ao Supabase Auth, que a guarda como hash.
import { createClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
const senha = process.env.ADMIN_PASSWORD
const nome = process.env.ADMIN_NOME?.trim() || 'Administrador APROVAÊ'

const faltando = Object.entries({ VITE_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: serviceKey, ADMIN_EMAIL: email, ADMIN_PASSWORD: senha })
  .filter(([, v]) => !v)
  .map(([k]) => k)
if (faltando.length) {
  console.error(`Faltam variáveis no .env.local: ${faltando.join(', ')}`)
  process.exit(1)
}

const supabase = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })

async function acharUsuarioPorEmail(alvo) {
  for (let page = 1; page < 100; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 })
    if (error) throw error
    const u = data.users.find((x) => x.email?.toLowerCase() === alvo)
    if (u) return u
    if (data.users.length < 200) return null
  }
  return null
}

let usuario = await acharUsuarioPorEmail(email)

if (!usuario) {
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password: senha,
    email_confirm: true,
    user_metadata: {
      nome_completo: nome,
      // Dados mínimos exigidos pelo cadastro; o administrador pode corrigi-los em "Meu Perfil".
      data_nascimento: '1990-01-01',
      perfil: 'estudante', // o gatilho só aceita estudante/professor; promovemos abaixo
      uf: 'AL',
      municipio: 'Não informado',
      termos_versao: '2026-12',
      deve_trocar_senha: true,
    },
  })
  if (error) {
    console.error('Erro ao criar usuário:', error.message)
    process.exit(1)
  }
  usuario = data.user
  console.log('Usuário criado:', email)
} else {
  console.log('Usuário já existia; apenas garantindo o perfil de administrador:', email)
}

const { error: errPerfil } = await supabase
  .from('profiles')
  .update({ perfil: 'admin', ativo: true, deve_trocar_senha: true })
  .eq('id', usuario.id)

if (errPerfil) {
  console.error('Erro ao promover a administrador:', errPerfil.message)
  console.error('Verifique se a migração supabase/migrations/0001_fase1.sql já foi executada.')
  process.exit(1)
}

await supabase.from('registro_atividades').insert({ ator_id: null, acao: 'admin_inicial_configurado', alvo_id: usuario.id })

console.log('Pronto: conta de administrador ativa. A troca de senha será exigida no primeiro acesso.')
