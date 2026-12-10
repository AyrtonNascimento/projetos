import { useAcessibilidade } from '../lib/acessibilidade'

/** Controles de acessibilidade reutilizados no menu rápido e em "Minha Acessibilidade". */
export function PainelAcessibilidade() {
  const { prefs, mudar, substituir } = useAcessibilidade()
  const fonte = prefs.fonte ?? 100
  return (
    <div className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2">
        <legend className="rotulo mb-1">Tamanho do texto: {fonte}%</legend>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-secundario" onClick={() => mudar({ fonte: Math.max(90, fonte - 10) })} disabled={fonte <= 90}>
            A− <span className="sr-only">Diminuir texto</span>
          </button>
          <button type="button" className="btn btn-secundario" onClick={() => mudar({ fonte: 100 })}>Padrão</button>
          <button type="button" className="btn btn-secundario" onClick={() => mudar({ fonte: Math.min(160, fonte + 10) })} disabled={fonte >= 160}>
            A+ <span className="sr-only">Aumentar texto</span>
          </button>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="rotulo mb-1">Tema</legend>
        <div className="flex flex-wrap gap-2" role="radiogroup">
          {(['claro', 'escuro'] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={(prefs.tema ?? (document.documentElement.classList.contains('dark') ? 'escuro' : 'claro')) === t}
              className="btn btn-secundario aria-checked:border-primaria aria-checked:ring-2 aria-checked:ring-primaria"
              onClick={() => mudar({ tema: t })}
            >
              {t === 'claro' ? 'Claro' : 'Escuro'}
            </button>
          ))}
        </div>
      </fieldset>

      <Alternar rotulo="Alto contraste" ativo={!!prefs.contraste} onChange={(v) => mudar({ contraste: v })} />
      <Alternar rotulo="Reduzir animações" ativo={!!prefs.reduzirMovimento} onChange={(v) => mudar({ reduzirMovimento: v })} />

      <button type="button" className="btn btn-texto self-start underline" onClick={() => substituir({})}>
        Restaurar padrões
      </button>
    </div>
  )
}

function Alternar({ rotulo, ativo, onChange }: { rotulo: string; ativo: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ativo}
      onClick={() => onChange(!ativo)}
      className="flex min-h-11 items-center justify-between gap-4 rounded-xl border-2 border-borda bg-superficie px-4 py-2 text-left font-semibold"
    >
      <span>{rotulo}</span>
      <span aria-hidden="true" className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${ativo ? 'bg-primaria' : 'bg-borda'}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${ativo ? 'left-5.5' : 'left-0.5'}`} />
      </span>
    </button>
  )
}
