import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { carregarQuestaoEstudo, type QuestaoEstudo as Q } from '../../../lib/estudo/api'
import { traduzirErro } from '../../../lib/supabase'
import { Alerta } from '../../../components/Alerta'
import { Carregando } from '../../../components/Rotas'
import { ResponderQuestao } from '../../../components/estudo/ResponderQuestao'

export default function QuestaoEstudo() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [q, setQ] = useState<Q | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (!id) return
    let ativo = true
    setQ(null); setErro('')
    carregarQuestaoEstudo(id).then((x) => ativo && setQ(x)).catch((e) => ativo && setErro(traduzirErro(e.message)))
    return () => { ativo = false }
  }, [id])

  const voltar = (
    <button type="button" className="btn btn-texto -ml-3 underline" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/app/estudar'))}>← Voltar</button>
  )

  if (erro) return <>{voltar}<Alerta tipo="erro">{erro}</Alerta></>
  if (!q) return <Carregando />

  return (
    <div className="mx-auto max-w-3xl">
      {voltar}
      <h1 className="sr-only">Questão</h1>
      <div className="cartao mt-2">
        <ResponderQuestao
          questao={q}
          depois={<>
            <Link to="/app/estudar" className="btn btn-primario">Ir ao banco de questões</Link>
            <Link to="/app/desempenho" className="btn btn-secundario">Meu desempenho</Link>
          </>}
        />
      </div>
    </div>
  )
}
