import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { supabase, traduzirErro } from '../../../lib/supabase'
import { Alerta } from '../../../components/Alerta'

interface Disciplina { id: number; slug: string; nome: string; area: string; ativa: boolean; ordem: number }

const AREAS = [
  'Ciências da Natureza e suas Tecnologias',
  'Matemática e suas Tecnologias',
  'Linguagens, Códigos e suas Tecnologias',
  'Ciências Humanas e suas Tecnologias',
]

const slugify = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export default function Disciplinas() {
  const [lista, setLista] = useState<Disciplina[]>([])
  const [msg, setMsg] = useState<{ tipo: 'erro' | 'sucesso'; texto: string } | null>(null)
  const [nome, setNome] = useState('')
  const [area, setArea] = useState(AREAS[0])

  const carregar = useCallback(async () => {
    const { data, error } = await supabase.from('disciplinas').select('*').order('ordem')
    if (error) return setMsg({ tipo: 'erro', texto: traduzirErro(error.message) })
    setLista(data as Disciplina[])
  }, [])
  useEffect(() => { void carregar() }, [carregar])

  async function alternar(d: Disciplina) {
    const { error } = await supabase.from('disciplinas').update({ ativa: !d.ativa }).eq('id', d.id)
    if (error) return setMsg({ tipo: 'erro', texto: traduzirErro(error.message) })
    setMsg({ tipo: 'sucesso', texto: `${d.nome} ${d.ativa ? 'desativada' : 'ativada'}.` })
    void carregar()
  }

  async function criar(e: FormEvent) {
    e.preventDefault()
    if (nome.trim().length < 3) return setMsg({ tipo: 'erro', texto: 'Informe o nome da disciplina.' })
    const ordem = (lista.at(-1)?.ordem ?? 0) + 1
    const { error } = await supabase.from('disciplinas').insert({ nome: nome.trim(), slug: slugify(nome), area, ordem, ativa: false })
    if (error) return setMsg({ tipo: 'erro', texto: error.code === '23505' ? 'Já existe uma disciplina com esse nome.' : traduzirErro(error.message) })
    setNome('')
    setMsg({ tipo: 'sucesso', texto: 'Disciplina criada (inativa até você ativá-la).' })
    void carregar()
  }

  return (
    <>
      <h1 className="text-2xl font-extrabold sm:text-3xl">Disciplinas</h1>
      <p className="mt-1 text-texto-suave">Disciplinas ativas aparecem para estudantes e professores.</p>
      <div className="mt-4" aria-live="polite">{msg && <Alerta tipo={msg.tipo}>{msg.texto}</Alerta>}</div>

      <ul className="mt-4 flex flex-col gap-3">
        {lista.map((d) => (
          <li key={d.id} className="cartao flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-bold">{d.nome} <span className={`ml-1 rounded-full px-2 py-0.5 text-xs font-bold ${d.ativa ? 'bg-sucesso/15 text-sucesso' : 'bg-superficie-2 text-texto-suave'}`}>{d.ativa ? 'Ativa' : 'Inativa'}</span></p>
              <p className="text-sm text-texto-suave">{d.area}</p>
            </div>
            <button type="button" className="btn btn-secundario" onClick={() => void alternar(d)}>{d.ativa ? 'Desativar' : 'Ativar'}</button>
          </li>
        ))}
      </ul>

      <form onSubmit={criar} className="cartao mt-6 flex flex-col gap-4" noValidate>
        <h2 className="text-lg font-bold">Nova disciplina</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="campo">
            <label htmlFor="d-nome" className="rotulo">Nome</label>
            <input id="d-nome" className="entrada" value={nome} onChange={(e) => setNome(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor="d-area" className="rotulo">Área do ENEM</label>
            <select id="d-area" className="entrada" value={area} onChange={(e) => setArea(e.target.value)}>
              {AREAS.map((a) => <option key={a}>{a}</option>)}
            </select>
          </div>
        </div>
        <button type="submit" className="btn btn-primario self-start">Criar disciplina</button>
      </form>
    </>
  )
}
