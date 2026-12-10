import { Link } from 'react-router-dom'
import { useAuth } from '../../lib/auth'
import { CaixaAuth } from './CaixaAuth'

export function ContaDesativada() {
  const { sair } = useAuth()
  return (
    <CaixaAuth titulo="Conta desativada">
      <div className="flex flex-col gap-4">
        <p className="text-texto-suave">Esta conta foi desativada pela administração. Se acredita que houve um engano, entre em contato com o suporte.</p>
        <button type="button" className="btn btn-secundario" onClick={() => void sair()}>Sair</button>
      </div>
    </CaixaAuth>
  )
}

export function NaoEncontrada() {
  return (
    <CaixaAuth titulo="Página não encontrada">
      <div className="flex flex-col gap-4">
        <p className="text-texto-suave">O endereço pode ter mudado ou não existe.</p>
        <Link to="/" className="btn btn-primario">Ir para a página inicial</Link>
      </div>
    </CaixaAuth>
  )
}

export function ConfigPendente() {
  return (
    <CaixaAuth titulo="Configuração pendente" largura="max-w-xl">
      <div className="flex flex-col gap-3 text-texto-suave">
        <p>O banco de dados ainda não foi conectado. Copie <code>.env.example</code> para <code>.env.local</code> e preencha <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code>.</p>
        <p>Os passos completos estão no arquivo <code>README.md</code>.</p>
        <Link to="/" className="btn btn-secundario">Voltar</Link>
      </div>
    </CaixaAuth>
  )
}
