import { Link } from 'react-router-dom'
import { useAuth } from '../../lib/auth'

function saudacao() {
  const h = new Date().getHours()
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

function Cabecalho({ sub }: { sub: string }) {
  const { profile } = useAuth()
  const primeiro = profile?.nome_completo.split(' ')[0] ?? ''
  return (
    <header className="mb-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">{saudacao()}, {primeiro}!</h1>
      <p className="mt-1 text-texto-suave">{sub}</p>
    </header>
  )
}

function Vazio({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="cartao border-dashed">
      <h2 className="text-lg font-bold">{titulo}</h2>
      <p className="mt-2 text-texto-suave">{texto}</p>
    </div>
  )
}

export function PainelProfessor() {
  return (
    <>
      <Cabecalho sub="Painel docente da APROVAÊ." />
      <div className="grid gap-4 md:grid-cols-2">
        <Vazio titulo="Suas turmas" texto="A criação de turmas e o convite de estudantes serão liberados na próxima etapa da plataforma." />
        <div className="cartao">
          <h2 className="text-lg font-bold">Suas questões</h2>
          <p className="mt-2 text-texto-suave">Crie questões autorais com resolução comentada. Elas ficam privadas até a revisão da administração.</p>
          <Link to="/app/questoes/nova" className="btn btn-primario mt-4">Criar questão</Link>
        </div>
        <div className="cartao">
          <h2 className="text-lg font-bold">Listas em PDF</h2>
          <p className="mt-2 text-texto-suave">Monte listas de exercícios com as questões liberadas e imprima a versão do estudante ou a do professor, com gabarito e resolução.</p>
          <Link to="/app/listas" className="btn btn-secundario mt-4">Minhas listas</Link>
        </div>
      </div>
    </>
  )
}
