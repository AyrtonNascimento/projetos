import { useMemo } from 'react'
import { renderizar, type ImagemResolvida } from '../../lib/questoes/render'

export function TextoQuestao({ texto, imagens = [], inline = false, className = '' }: { texto: string; imagens?: ImagemResolvida[]; inline?: boolean; className?: string }) {
  const html = useMemo(() => renderizar(texto, imagens, inline), [texto, imagens, inline])
  if (!html) return null
  const Tag = inline ? 'span' : 'div'
  return <Tag className={`texto-questao ${className}`} dangerouslySetInnerHTML={{ __html: html }} />
}
