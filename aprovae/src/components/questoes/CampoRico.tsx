import { useId, useState } from 'react'
import type { ImagemResolvida } from '../../lib/questoes/render'
import { TextoQuestao } from './TextoQuestao'

interface Props {
  rotulo: string
  valor: string
  onChange: (v: string) => void
  imagens?: ImagemResolvida[]
  linhas?: number
  ajuda?: string
  obrigatorio?: boolean
}

/** Campo de texto com prévia (Markdown + fórmulas + imagens). */
export function CampoRico({ rotulo, valor, onChange, imagens = [], linhas = 4, ajuda, obrigatorio }: Props) {
  const id = useId()
  const [previa, setPrevia] = useState(false)
  return (
    <div className="campo">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <label htmlFor={id} className="rotulo">{rotulo}{obrigatorio && ' *'}</label>
        <button type="button" className="text-sm font-semibold text-primaria underline" aria-pressed={previa} onClick={() => setPrevia((p) => !p)}>
          {previa ? 'Editar' : 'Ver prévia'}
        </button>
      </div>
      {previa ? (
        <div className="min-h-11 rounded-xl border-2 border-dashed border-borda bg-superficie p-3" aria-live="polite">
          {valor.trim() ? <TextoQuestao texto={valor} imagens={imagens} /> : <span className="text-texto-suave">(vazio)</span>}
        </div>
      ) : (
        <textarea id={id} className="entrada font-mono text-sm leading-relaxed" rows={linhas} value={valor} onChange={(e) => onChange(e.target.value)} spellCheck />
      )}
      {ajuda && <p className="ajuda">{ajuda}</p>}
    </div>
  )
}

export function AjudaFormatacao() {
  return (
    <details className="rounded-xl bg-superficie-2 p-3 text-sm">
      <summary className="cursor-pointer font-semibold">Como formatar textos, fórmulas e imagens</summary>
      <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
        <li><code>**negrito**</code>, <code>*itálico*</code>; deixe uma linha em branco entre parágrafos.</li>
        <li>Fórmula na linha: <code>$x = \frac{'{'}m{'}'}{'{'}M{'}'}$</code>; fórmula destacada: <code>$$ ... $$</code>.</li>
        <li>Química (mhchem): <code>$\ce{'{'}2H2 + O2 -&gt; 2H2O{'}'}$</code>, íons <code>$\ce{'{'}SO4^2-{'}'}$</code>, equilíbrio <code>$\ce{'{'}N2 + 3H2 &lt;=&gt; 2NH3{'}'}$</code>.</li>
        <li>Tabela: linhas com <code>| coluna | coluna |</code> e a segunda linha <code>|---|---|</code>.</li>
        <li>Imagem da questão: <code>![descrição](img:1)</code>; o número é a ordem da imagem na lista de imagens.</li>
      </ul>
    </details>
  )
}
