import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { urlImagem } from '../../lib/servidor'

interface Ret { x: number; y: number; w: number; h: number } // em % da imagem

interface Props {
  importacaoId: string
  paginas: number[]
  /** recebe o recorte pronto (PNG) */
  onRecorte: (png: Blob, largura: number, altura: number) => Promise<void> | void
  podeRecortar: boolean
}

/**
 * Mostra as páginas originais do PDF importado e permite recortar uma região como imagem da questão.
 * A seleção pode ser feita arrastando sobre a página OU digitando as coordenadas (acessível por teclado).
 */
export function RecortePagina({ importacaoId, paginas, onRecorte, podeRecortar }: Props) {
  const [pagina, setPagina] = useState(paginas[0])
  const [url, setUrl] = useState<string | null>(null)
  const [erro, setErro] = useState('')
  const [ret, setRet] = useState<Ret | null>(null)
  const [enviando, setEnviando] = useState(false)
  const imgRef = useRef<HTMLImageElement>(null)
  const inicio = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    let ativo = true
    let objUrl: string | null = null
    setUrl(null); setErro(''); setRet(null)
    fetch(urlImagem('importacoes', `${importacaoId}/p${pagina}.png`), { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.blob() : null))
      .catch(() => null)
      .then((data) => {
        if (!ativo) return
        if (!data) return setErro('Imagem da página não encontrada.')
        objUrl = URL.createObjectURL(data)
        setUrl(objUrl)
      })
    return () => { ativo = false; if (objUrl) URL.revokeObjectURL(objUrl) }
  }, [importacaoId, pagina])

  const pct = (e: RPointerEvent) => {
    const r = imgRef.current!.getBoundingClientRect()
    return { x: Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)), y: Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100)) }
  }

  function aoPressionar(e: RPointerEvent) {
    if (!podeRecortar) return
    ;(e.target as Element).setPointerCapture(e.pointerId)
    inicio.current = pct(e)
    setRet({ ...inicio.current, w: 0, h: 0 })
  }
  function aoMover(e: RPointerEvent) {
    if (!inicio.current) return
    const p = pct(e), s = inicio.current
    setRet({ x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), w: Math.abs(p.x - s.x), h: Math.abs(p.y - s.y) })
  }
  const aoSoltar = () => { inicio.current = null }

  async function recortar() {
    const img = imgRef.current
    if (!img || !ret || ret.w < 1 || ret.h < 1) return
    const sx = (ret.x / 100) * img.naturalWidth, sy = (ret.y / 100) * img.naturalHeight
    const sw = (ret.w / 100) * img.naturalWidth, sh = (ret.h / 100) * img.naturalHeight
    const c = document.createElement('canvas')
    c.width = Math.round(sw); c.height = Math.round(sh)
    c.getContext('2d')!.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height)
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'))
    if (!blob) return
    setEnviando(true)
    try { await onRecorte(blob, c.width, c.height); setRet(null) } finally { setEnviando(false) }
  }

  const campo = (k: keyof Ret, rotulo: string) => (
    <label className="flex flex-col text-xs font-semibold">
      {rotulo}
      <input
        type="number" min={0} max={100} step={0.5} className="entrada min-h-9 px-2 py-1 text-sm"
        value={ret ? Number(ret[k].toFixed(1)) : ''}
        onChange={(e) => setRet((r) => ({ ...(r ?? { x: 0, y: 0, w: 20, h: 10 }), [k]: Number(e.target.value) }))}
      />
    </label>
  )

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold">Página original:</span>
        {paginas.map((p) => (
          <button key={p} type="button" aria-pressed={p === pagina} onClick={() => setPagina(p)}
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${p === pagina ? 'bg-primaria text-primaria-texto' : 'bg-superficie-2'}`}>
            {p}
          </button>
        ))}
      </div>
      {erro && <p className="erro-campo">{erro}</p>}
      {url && (
        <div className="relative select-none touch-none overflow-hidden rounded-xl border border-borda bg-white">
          <img
            ref={imgRef} src={url} alt={`Página ${pagina} do caderno original`} className="block w-full"
            onPointerDown={aoPressionar} onPointerMove={aoMover} onPointerUp={aoSoltar} draggable={false}
            style={{ cursor: podeRecortar ? 'crosshair' : 'default' }}
          />
          {ret && ret.w > 0 && (
            <div aria-hidden="true" className="pointer-events-none absolute border-2 border-destaque bg-destaque/20"
              style={{ left: `${ret.x}%`, top: `${ret.y}%`, width: `${ret.w}%`, height: `${ret.h}%` }} />
          )}
        </div>
      )}
      {podeRecortar && (
        <fieldset className="flex flex-col gap-2 rounded-xl bg-superficie-2 p-3">
          <legend className="sr-only">Recorte</legend>
          <p className="text-sm">Arraste sobre a página para marcar uma figura, tabela ou estrutura, ou digite a área (em % da página):</p>
          <div className="grid grid-cols-4 gap-2">{campo('x', 'Esquerda')}{campo('y', 'Topo')}{campo('w', 'Largura')}{campo('h', 'Altura')}</div>
          <button type="button" className="btn btn-primario" disabled={!ret || ret.w < 1 || ret.h < 1 || enviando} onClick={() => void recortar()}>
            {enviando ? 'Enviando…' : 'Usar recorte como imagem da questão'}
          </button>
        </fieldset>
      )}
    </div>
  )
}
