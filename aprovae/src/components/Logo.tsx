/**
 * Marca APROVAÊ.
 * Símbolo: um "check" de aprovação que sobe como uma trajetória de evolução,
 * com a centelha âmbar do conhecimento no ponto mais alto.
 */
export function Simbolo({ tamanho = 40, className = '' }: { tamanho?: number; className?: string }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#102B50" stroke="#55D6D0" strokeOpacity=".45" strokeWidth="2" />
      <path d="M14 35l11 11 25-28" fill="none" stroke="#55D6D0" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="50" cy="14" r="5" fill="#FFB84D" />
    </svg>
  )
}

export function Logo({ tamanho = 36, claro = false, comSlogan = false }: { tamanho?: number; claro?: boolean; comSlogan?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5" aria-label="APROVAÊ">
      <Simbolo tamanho={tamanho} />
      <span className="flex flex-col leading-none">
        <span
          className={`font-titulo font-extrabold tracking-tight ${claro ? 'text-white' : 'text-texto'}`}
          style={{ fontSize: tamanho * 0.62 }}
        >
          APROVA<span className={claro ? 'text-turquesa' : 'text-azul dark:text-turquesa'}>Ê</span>
        </span>
        {comSlogan && (
          <span className={`mt-1 text-[11px] font-medium ${claro ? 'text-white/80' : 'text-texto-suave'}`}>
            Sua aprovação começa aqui
          </span>
        )}
      </span>
    </span>
  )
}
