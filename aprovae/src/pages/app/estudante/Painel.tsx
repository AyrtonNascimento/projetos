import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../../lib/auth'
import { salvarMeta } from '../../../lib/estudo/api'
import { formatarTempo } from '../../../lib/estudo/indicadores'
import { useDadosEstudo } from '../../../lib/estudo/useDadosEstudo'
import { traduzirErro } from '../../../lib/supabase'
import { Alerta } from '../../../components/Alerta'
import { Carregando } from '../../../components/Rotas'
import { GraficoSemanal, ListaRecomendacoes, NumerosGerais } from '../../../components/estudo/Indicadores'

function saudacao() {
  const h = new Date().getHours()
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

export default function PainelEstudante() {
  const { profile } = useAuth()
  const { dados, erro, recarregar } = useDadosEstudo()
  const primeiro = profile?.nome_completo.split(' ')[0] ?? ''

  return (
    <>
      <header className="mb-6">
        <h1 className="text-2xl font-extrabold sm:text-3xl">{saudacao()}, {primeiro}!</h1>
        <p className="mt-1 text-texto-suave">Seu conhecimento abre caminhos. Sua aprovação começa aqui!</p>
      </header>
      {erro && <Alerta tipo="erro">{erro}</Alerta>}
      {!dados ? (!erro && <Carregando />) : (
        <div className="flex flex-col gap-4">
          {dados.mapa.total === 0 && (
            <Alerta tipo="info">O banco de questões ainda está sendo preparado pela equipe. As questões aparecem aqui assim que forem revisadas e aprovadas.</Alerta>
          )}
          <NumerosGerais des={dados.des} />

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <MetaSemanal
              estudanteId={profile!.id}
              meta={dados.des.meta}
              feitas={dados.des.semana_atual.total}
              tempo={dados.des.semana_atual.tempo_segundos}
              aoSalvar={recarregar}
            />
            <section className="cartao" aria-labelledby="recs">
              <h2 id="recs" className="mb-3 text-lg font-bold">Recomendações de estudo</h2>
              {dados.mapa.total === 0
                ? <p className="text-texto-suave">Disponíveis quando houver questões no banco.</p>
                : <ListaRecomendacoes recs={dados.recs} />}
            </section>
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <section className="cartao">
              <GraficoSemanal des={dados.des} />
              <Link to="/app/desempenho" className="mt-3 inline-block font-semibold text-primaria underline">Ver meu desempenho completo</Link>
            </section>
            <section className="cartao" aria-labelledby="ult">
              <h2 id="ult" className="text-lg font-bold">Últimas atividades</h2>
              {dados.des.recentes.length ? (
                <ul className="mt-3 flex flex-col divide-y divide-borda">
                  {dados.des.recentes.map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-3 py-2">
                      <span className="min-w-0">
                        <span className={`font-bold ${r.correta ? 'text-sucesso' : 'text-erro'}`}>{r.correta ? '✓ Acertou' : '✗ Errou'}</span>
                        <span className="block truncate text-sm text-texto-suave">{r.conteudo ?? 'Questão'} · {new Date(r.criado_em).toLocaleDateString('pt-BR')}</span>
                      </span>
                      <Link to={`/app/estudar/questao/${r.questao_id}`} className="shrink-0 text-sm font-semibold text-primaria underline">Rever</Link>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-3 text-texto-suave">Suas respostas aparecem aqui.</p>}
              <Link to="/app/historico" className="mt-3 inline-block font-semibold text-primaria underline">Histórico completo</Link>
            </section>
          </div>

          <section className="cartao" aria-labelledby="atalhos">
            <h2 id="atalhos" className="text-lg font-bold">Estudar</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link to="/app/estudar" className="btn btn-primario">Banco de questões</Link>
              <Link to="/app/estudar/por/serie" className="btn btn-secundario">Por série</Link>
              <Link to="/app/estudar/por/conteudo" className="btn btn-secundario">Por conteúdo</Link>
              <Link to="/app/estudar/por/competencia" className="btn btn-secundario">Por competência</Link>
              <Link to="/app/estudar/por/habilidade" className="btn btn-secundario">Por habilidade</Link>
              <Link to="/app/listas" className="btn btn-secundario">Listas em PDF</Link>
            </div>
          </section>
        </div>
      )}
    </>
  )
}

function MetaSemanal({ estudanteId, meta, feitas, tempo, aoSalvar }: {
  estudanteId: string
  meta: { questoes_semana: number; minutos_semana: number | null } | null
  feitas: number; tempo: number
  aoSalvar: () => Promise<void>
}) {
  const [editando, setEditando] = useState(!meta)
  const [q, setQ] = useState(String(meta?.questoes_semana ?? 30))
  const [m, setM] = useState(meta?.minutos_semana ? String(meta.minutos_semana) : '')
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    const nq = Number(q), nm = m ? Number(m) : null
    if (!Number.isInteger(nq) || nq < 1 || nq > 500) return setErro('Meta de questões: de 1 a 500.')
    if (nm !== null && (!Number.isInteger(nm) || nm < 10 || nm > 3000)) return setErro('Meta de minutos: de 10 a 3000 (ou deixe em branco).')
    setSalvando(true); setErro('')
    try { await salvarMeta(estudanteId, nq, nm); await aoSalvar(); setEditando(false) }
    catch (x) { setErro(traduzirErro((x as Error).message)) }
    finally { setSalvando(false) }
  }

  const minutos = Math.round(tempo / 60)
  return (
    <section className="cartao" aria-labelledby="meta">
      <h2 id="meta" className="text-lg font-bold">Meta da semana</h2>
      {editando ? (
        <form onSubmit={(e) => void salvar(e)} className="mt-3 flex flex-col gap-3">
          <div className="campo">
            <label htmlFor="meta-q" className="rotulo">Questões por semana</label>
            <input id="meta-q" type="number" inputMode="numeric" min={1} max={500} className="entrada" value={q} onChange={(e) => setQ(e.target.value)} required />
          </div>
          <div className="campo">
            <label htmlFor="meta-m" className="rotulo">Minutos resolvendo questões por semana (opcional)</label>
            <input id="meta-m" type="number" inputMode="numeric" min={10} max={3000} className="entrada" value={m} onChange={(e) => setM(e.target.value)} />
          </div>
          {erro && <p className="erro-campo">{erro}</p>}
          <div className="flex gap-2">
            <button type="submit" className="btn btn-primario" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar meta'}</button>
            {meta && <button type="button" className="btn btn-texto" onClick={() => setEditando(false)}>Cancelar</button>}
          </div>
        </form>
      ) : meta && (
        <div className="mt-3 flex flex-col gap-4">
          <Progresso rotulo="Questões" feito={feitas} alvo={meta.questoes_semana} texto={`${feitas} de ${meta.questoes_semana}`} />
          {meta.minutos_semana && <Progresso rotulo="Tempo" feito={minutos} alvo={meta.minutos_semana} texto={`${formatarTempo(tempo)} de ${formatarTempo(meta.minutos_semana * 60)}`} />}
          {feitas >= meta.questoes_semana && <p className="font-semibold text-sucesso">✓ Meta de questões cumprida nesta semana!</p>}
          <p className="text-xs text-texto-suave">A semana vai de segunda a domingo.</p>
          <button type="button" className="btn btn-texto -ml-3 self-start underline" onClick={() => setEditando(true)}>Mudar a meta</button>
        </div>
      )}
    </section>
  )
}

function Progresso({ rotulo, feito, alvo, texto }: { rotulo: string; feito: number; alvo: number; texto: string }) {
  const p = Math.min(1, feito / alvo)
  return (
    <div>
      <div className="flex justify-between text-sm"><span className="font-semibold">{rotulo}</span><span className="tabular-nums">{texto}</span></div>
      <div className="mt-1 h-3 overflow-hidden rounded-full bg-superficie-2" role="progressbar" aria-label={`${rotulo} da meta semanal`} aria-valuemin={0} aria-valuemax={alvo} aria-valuenow={Math.min(feito, alvo)} aria-valuetext={texto}>
        <div className="h-full rounded-full bg-primaria" style={{ width: `${p * 100}%` }} />
      </div>
    </div>
  )
}
