import { useState } from 'react'
import { useCatalogos } from '../../../lib/questoes/catalogos'
import { Carregando } from '../../../components/Rotas'

const AREAS: Record<string, string> = { CN: 'Ciências da Natureza e suas Tecnologias', MT: 'Matemática e suas Tecnologias', LC: 'Linguagens, Códigos e suas Tecnologias', CH: 'Ciências Humanas e suas Tecnologias' }

export default function Matriz() {
  const { cat } = useCatalogos()
  const [area, setArea] = useState('CN')
  if (!cat) return <Carregando />
  const disponiveis = [...new Set(cat.competencias.map((c) => c.area))]
  const comps = cat.competencias.filter((c) => c.area === area)
  return (
    <>
      <h1 className="text-2xl font-extrabold sm:text-3xl">Matriz de referência do ENEM</h1>
      <p className="mt-1 max-w-3xl text-texto-suave">Redação oficial do INEP. Os textos não são editáveis na plataforma para preservar a fidelidade à matriz.</p>
      <div className="campo mt-6 max-w-sm">
        <label htmlFor="m-area" className="rotulo">Área</label>
        <select id="m-area" className="entrada" value={area} onChange={(e) => setArea(e.target.value)}>
          {disponiveis.map((a) => <option key={a} value={a}>{AREAS[a] ?? a}</option>)}
        </select>
      </div>
      <div className="mt-6 flex flex-col gap-4">
        {comps.map((c) => (
          <section key={c.id} className="cartao" aria-labelledby={`comp-${c.id}`}>
            <h2 id={`comp-${c.id}`} className="font-bold">Competência de área {c.numero}</h2>
            <p className="mt-1">{c.descricao}</p>
            <ul className="mt-3 flex flex-col gap-2">
              {cat.habilidades.filter((h) => h.competencia_id === c.id).map((h) => (
                <li key={h.id} className="rounded-lg bg-superficie-2 p-3"><strong>H{h.numero}</strong> — {h.descricao}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  )
}
