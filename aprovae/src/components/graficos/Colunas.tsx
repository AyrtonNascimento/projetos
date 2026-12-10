import { useEffect, useId, useRef, useState } from 'react'

export interface PontoColuna { rotulo: string; rotuloLongo: string; valor: number | null; detalhe?: string }

/**
 * Gráfico de colunas de uma série (sem legenda: o título diz o que é).
 * Desenhado em pixels a partir da largura real (texto legível no celular),
 * com dica ao passar o mouse/focar e uma tabela equivalente.
 */
export function Colunas({ titulo, descricao, dados, formatar, maximo, altura = 180, unidadeTabela }: {
  titulo: string
  descricao?: string
  dados: PontoColuna[]
  formatar: (v: number) => string
  maximo?: number
  altura?: number
  unidadeTabela: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [largura, setLargura] = useState(320)
  const [ativo, setAtivo] = useState<number | null>(null)
  const id = useId()

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setLargura(Math.max(240, Math.floor(e.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const valores = dados.map((d) => d.valor ?? 0)
  const max = maximo ?? niceMax(Math.max(1, ...valores))
  const esq = 36, dir = 8, topo = 10, base = 24
  const plotL = largura - esq - dir
  const plotA = altura - topo - base
  const passo = plotL / Math.max(1, dados.length)
  const larg = Math.max(4, Math.min(36, passo - 2)) // 2px de respiro entre colunas
  const y = (v: number) => topo + plotA - (v / max) * plotA
  const ticks = [0, max / 2, max]
  const mostrarRotulo = (i: number) => dados.length <= 8 || i % Math.ceil(dados.length / 6) === (dados.length - 1) % Math.ceil(dados.length / 6)

  return (
    <figure className="m-0">
      <figcaption>
        <h3 className="text-base font-bold">{titulo}</h3>
        {descricao && <p className="text-sm text-texto-suave">{descricao}</p>}
      </figcaption>
      <div ref={ref} className="relative mt-3">
        <svg width={largura} height={altura} role="group" aria-labelledby={`${id}-t`} className="block overflow-visible">
          <title id={`${id}-t`}>{titulo}</title>
          {ticks.map((t) => (
            <g key={t} aria-hidden="true">
              <line x1={esq} x2={largura - dir} y1={y(t)} y2={y(t)} stroke="var(--borda)" strokeWidth={1} strokeDasharray={t === 0 ? undefined : '2 4'} />
              <text x={esq - 6} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="var(--texto-suave)">{formatar(t)}</text>
            </g>
          ))}
          {dados.map((d, i) => {
            const cx = esq + passo * i + passo / 2
            const v = d.valor
            const h = v ? Math.max(2, plotA - (y(v) - topo)) : 0
            const r = Math.min(4, larg / 2, h)
            return (
              <g
                key={i}
                tabIndex={0}
                role="img"
                aria-label={`${d.rotuloLongo}: ${v === null ? 'sem respostas' : formatar(v)}${d.detalhe ? `, ${d.detalhe}` : ''}`}
                onMouseEnter={() => setAtivo(i)}
                onMouseLeave={() => setAtivo(null)}
                onFocus={() => setAtivo(i)}
                onBlur={() => setAtivo(null)}
                className="outline-none"
              >
                {/* área de toque maior que a coluna */}
                <rect x={cx - passo / 2} y={topo} width={passo} height={plotA} fill={ativo === i ? 'var(--superficie-2)' : 'transparent'} />
                {h > 0 && <path d={colunaArredondada(cx - larg / 2, topo + plotA - h, larg, h, r)} fill="var(--primaria)" />}
                {mostrarRotulo(i) && (
                  <text x={cx} y={altura - 6} textAnchor="middle" fontSize={11} fill="var(--texto-suave)" aria-hidden="true">{d.rotulo}</text>
                )}
              </g>
            )
          })}
        </svg>
        {ativo !== null && (
          <div
            role="presentation"
            className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-lg border border-borda bg-superficie px-3 py-2 text-sm shadow-lg"
            style={{ left: Math.min(Math.max(esq + passo * ativo + passo / 2, 70), largura - 70), top: 0 }}
          >
            <p className="font-semibold">{dados[ativo].rotuloLongo}</p>
            <p>{dados[ativo].valor === null ? 'Sem respostas' : formatar(dados[ativo].valor!)}</p>
            {dados[ativo].detalhe && <p className="text-texto-suave">{dados[ativo].detalhe}</p>}
          </div>
        )}
      </div>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer font-semibold text-primaria">Ver como tabela</summary>
        <table className="mt-2 w-full border-collapse text-left">
          <thead><tr className="border-b border-borda"><th className="py-1 pr-2">Período</th><th className="py-1 pr-2">{unidadeTabela}</th><th className="py-1">Detalhe</th></tr></thead>
          <tbody>
            {dados.map((d, i) => (
              <tr key={i} className="border-b border-borda/60">
                <td className="py-1 pr-2">{d.rotuloLongo}</td>
                <td className="py-1 pr-2">{d.valor === null ? '—' : formatar(d.valor)}</td>
                <td className="py-1 text-texto-suave">{d.detalhe ?? ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}

/** Coluna com cantos arredondados só no topo (a base fica reta, ancorada no eixo). */
function colunaArredondada(x: number, y: number, w: number, h: number, r: number) {
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`
}

function niceMax(v: number) {
  const pot = 10 ** Math.floor(Math.log10(v))
  for (const m of [1, 2, 2.5, 5, 10]) if (m * pot >= v) return m * pot
  return 10 * pot
}

/** Barra horizontal de aproveitamento (HTML), com o número sempre escrito ao lado. */
export function BarraAproveitamento({ valor, rotulo }: { valor: number | null; rotulo: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-superficie-2" aria-hidden="true">
        {valor !== null && <div className="h-full rounded-full bg-primaria" style={{ width: `${Math.max(2, valor * 100)}%` }} />}
      </div>
      <span className="w-28 shrink-0 text-right text-sm tabular-nums">{rotulo}</span>
    </div>
  )
}
