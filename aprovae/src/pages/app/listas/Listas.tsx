import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apagarLista, minhasListas, montarLista, type Lista } from '../../../lib/estudo/api'
import { useAuth } from '../../../lib/auth'
import { useCatalogos } from '../../../lib/questoes/catalogos'
import { traduzirErro } from '../../../lib/servidor'
import { Alerta } from '../../../components/Alerta'
import { Carregando } from '../../../components/Rotas'
import { CHAVES_FILTRO, descreverFiltros, FormFiltrosEstudo } from '../../../components/estudo/FiltrosEstudo'

export default function Listas() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const { cat, erro: erroCat } = useCatalogos()
  const docente = profile?.perfil === 'professor' || profile?.perfil === 'instituicao' || profile?.perfil === 'admin'
  const [f, setF] = useState<Record<string, string>>({})
  const [titulo, setTitulo] = useState('')
  const [qtd, setQtd] = useState('10')
  const [listas, setListas] = useState<Lista[] | null>(null)
  const [msg, setMsg] = useState<{ tipo: 'erro' | 'sucesso'; texto: string } | null>(null)
  const [gerando, setGerando] = useState(false)

  const recarregar = () => minhasListas().then(setListas).catch((e) => setMsg({ tipo: 'erro', texto: traduzirErro(e.message) }))
  useEffect(() => { void recarregar() }, [])

  const mudar = (k: string, v: string) => setF((x) => {
    const n = { ...x, [k]: v }
    if (k === 'serie') n.conteudo = ''
    if (k === 'competencia') n.habilidade = ''
    return n
  })

  async function gerar(e: React.FormEvent) {
    e.preventDefault()
    const n = Number(qtd)
    if (titulo.trim().length < 3) return setMsg({ tipo: 'erro', texto: 'Dê um título à lista (mínimo 3 caracteres).' })
    if (!Number.isInteger(n) || n < 1 || n > 60) return setMsg({ tipo: 'erro', texto: 'Quantidade: de 1 a 60 questões.' })
    setGerando(true); setMsg(null)
    try {
      const id = await montarLista(titulo.trim(), f, n)
      navigate(`/app/listas/${id}/imprimir`)
    } catch (x) {
      setMsg({ tipo: 'erro', texto: traduzirErro((x as Error).message) })
    } finally { setGerando(false) }
  }

  async function apagar(l: Lista) {
    if (!confirm(`Apagar a lista “${l.titulo}”?`)) return
    try { await apagarLista(l.id); await recarregar() }
    catch (x) { setMsg({ tipo: 'erro', texto: traduzirErro((x as Error).message) }) }
  }

  if (erroCat) return <Alerta tipo="erro">{erroCat}</Alerta>
  if (!cat) return <Carregando />

  return (
    <>
      <h1 className="text-2xl font-extrabold sm:text-3xl">Listas em PDF</h1>
      <p className="mt-1 text-texto-suave">
        Monte uma lista de exercícios com os filtros que quiser. As questões são sorteadas entre as liberadas no banco;
        a lista fica salva para imprimir ou baixar em PDF quando quiser.
      </p>

      <form onSubmit={(e) => void gerar(e)} className="mt-6 flex flex-col gap-4" aria-labelledby="nova">
        <h2 id="nova" className="text-lg font-bold">Nova lista</h2>
        <div className="cartao grid gap-3 sm:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
          <div className="campo">
            <label htmlFor="l-titulo" className="rotulo">Título da lista</label>
            <input id="l-titulo" className="entrada" maxLength={120} value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Revisão de estequiometria" required />
          </div>
          <div className="campo">
            <label htmlFor="l-qtd" className="rotulo">Quantidade de questões</label>
            <input id="l-qtd" type="number" inputMode="numeric" min={1} max={60} className="entrada" value={qtd} onChange={(e) => setQtd(e.target.value)} required />
          </div>
        </div>
        <FormFiltrosEstudo cat={cat} f={Object.fromEntries(CHAVES_FILTRO.map((k) => [k, f[k] ?? '']))} mudar={mudar} limpar={() => setF({})} ativos={Object.values(f).some(Boolean)} />
        {msg && <Alerta tipo={msg.tipo}>{msg.texto}</Alerta>}
        <div><button type="submit" className="btn btn-primario" disabled={gerando}>{gerando ? 'Gerando…' : 'Gerar lista'}</button></div>
      </form>

      <section className="mt-10" aria-labelledby="minhas">
        <h2 id="minhas" className="text-lg font-bold">Minhas listas</h2>
        {listas === null ? <Carregando /> : listas.length === 0 ? (
          <p className="mt-2 text-texto-suave">Você ainda não gerou listas.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {listas.map((l) => (
              <li key={l.id} className="cartao flex flex-col gap-2">
                <div>
                  <p className="font-bold">{l.titulo}</p>
                  <p className="text-sm text-texto-suave">
                    {l.questoes.length} questão(ões) · {new Date(l.criado_em).toLocaleDateString('pt-BR')}
                    {descreverFiltros(l.filtros, cat) ? ` · ${descreverFiltros(l.filtros, cat)}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link to={`/app/listas/${l.id}/imprimir`} className="btn btn-secundario px-4 py-2">Versão do estudante</Link>
                  {docente && <Link to={`/app/listas/${l.id}/imprimir?versao=professor`} className="btn btn-secundario px-4 py-2">Versão do professor</Link>}
                  <button type="button" className="btn btn-texto px-3 py-2 text-erro underline" onClick={() => void apagar(l)}>Apagar</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
