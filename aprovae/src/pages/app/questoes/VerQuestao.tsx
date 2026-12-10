import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { traduzirErro } from '../../../lib/servidor'
import { useCatalogos } from '../../../lib/questoes/catalogos'
import { carregarQuestao } from '../../../lib/questoes/dados'
import { NOME_DIFICULDADE, NOME_LICENCA, NOME_ORIGEM, NOME_STATUS, type QuestaoCompleta } from '../../../lib/questoes/tipos'
import { Alerta } from '../../../components/Alerta'
import { Carregando } from '../../../components/Rotas'
import { VisualQuestao } from '../../../components/questoes/VisualQuestao'

export default function VerQuestao() {
  const { id } = useParams()
  const { cat } = useCatalogos()
  const [qc, setQc] = useState<QuestaoCompleta | null>(null)
  const [erro, setErro] = useState('')
  const [mostrar, setMostrar] = useState(false)

  useEffect(() => {
    if (id) carregarQuestao(id).then(setQc).catch((e) => setErro(traduzirErro(e.message)))
  }, [id])

  if (erro) return <Alerta tipo="erro">{erro}</Alerta>
  if (!qc || !cat) return <Carregando />
  const q = qc.questao
  const conteudos = qc.conteudos.map((c) => ({ ...c, nome: cat.conteudos.find((x) => x.id === c.conteudo_id)?.nome }))
  const habs = qc.habilidades.map((h) => ({ ...h, hab: cat.habilidades.find((x) => x.id === h.habilidade_id) }))

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/app/questoes" className="text-sm font-semibold text-primaria underline">← Banco de questões</Link>
        <Link to={`/app/questoes/${id}/editar`} className="btn btn-secundario">Editar</Link>
      </div>
      <dl className="cartao grid gap-3 text-sm sm:grid-cols-3">
        <Info t="Situação" v={`${NOME_STATUS[q.status]} · ${q.visibilidade === 'publica' ? 'pública' : 'privada'}`} />
        <Info t="Origem" v={`${NOME_ORIGEM[q.origem]}${q.ano_aplicacao ? ` · ${q.ano_aplicacao}` : ''}`} />
        <Info t="Licença" v={NOME_LICENCA[q.licenca]} />
        <Info t="Série / dificuldade" v={`${q.serie ? `${q.serie}º ano` : '—'} · ${q.dificuldade ? NOME_DIFICULDADE[q.dificuldade] : '—'}`} />
        <Info t="Conteúdos" v={conteudos.map((c) => (c.principal ? `${c.nome} (principal)` : c.nome)).join(', ') || '—'} />
        <Info t="Habilidades" v={habs.map((h) => `H${h.hab?.numero}${h.validada ? '' : ' (não validada)'}`).join(', ') || '—'} />
        {q.fonte && <div className="sm:col-span-3"><Info t="Fonte" v={q.fonte} /></div>}
      </dl>
      <div className="cartao">
        <VisualQuestao qc={qc} mostrarGabarito={mostrar} mostrarResolucao={mostrar} />
        <button type="button" className="btn btn-primario mt-5" aria-expanded={mostrar} onClick={() => setMostrar((m) => !m)}>
          {mostrar ? 'Ocultar gabarito e resolução' : 'Mostrar gabarito e resolução'}
        </button>
      </div>
    </div>
  )
}

const Info = ({ t, v }: { t: string; v: string }) => (
  <div className="min-w-0"><dt className="text-texto-suave">{t}</dt><dd className="font-semibold">{v}</dd></div>
)
