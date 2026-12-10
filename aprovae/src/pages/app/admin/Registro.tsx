import { useEffect, useState } from 'react'
import { supabase, traduzirErro } from '../../../lib/supabase'
import { Alerta } from '../../../components/Alerta'

interface Evento { id: number; ator_id: string | null; acao: string; alvo_id: string | null; detalhes: Record<string, unknown>; criado_em: string }

const ACOES: Record<string, string> = {
  cadastro: 'Novo cadastro',
  login: 'Entrou',
  logout: 'Saiu',
  senha_trocada: 'Trocou a senha',
  senha_redefinida: 'Redefiniu a senha por e-mail',
  perfil_alterado: 'Perfil alterado',
  conta_desativada: 'Conta desativada',
  conta_reativada: 'Conta reativada',
  admin_inicial_configurado: 'Administrador inicial configurado',
}

export default function Registro() {
  const [eventos, setEventos] = useState<Evento[]>([])
  const [nomes, setNomes] = useState<Record<string, string>>({})
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    ;(async () => {
      const { data, error } = await supabase.from('registro_atividades').select('*').order('criado_em', { ascending: false }).limit(100)
      if (error) { if (ativo) setErro(traduzirErro(error.message)); return }
      const evs = data as Evento[]
      const ids = [...new Set(evs.flatMap((e) => [e.ator_id, e.alvo_id]).filter(Boolean))] as string[]
      const mapa: Record<string, string> = {}
      if (ids.length) {
        const { data: ps } = await supabase.from('profiles').select('id,nome_completo').in('id', ids)
        for (const p of ps ?? []) mapa[p.id] = p.nome_completo
      }
      if (ativo) { setEventos(evs); setNomes(mapa) }
    })()
    return () => { ativo = false }
  }, [])

  const nome = (id: string | null) => (id ? nomes[id] ?? 'Usuário removido' : 'Sistema')

  return (
    <>
      <h1 className="text-2xl font-extrabold sm:text-3xl">Registro de atividades</h1>
      <p className="mt-1 text-texto-suave">Últimos 100 eventos.</p>
      {erro && <div className="mt-4"><Alerta tipo="erro">{erro}</Alerta></div>}
      <ol className="mt-6 flex flex-col gap-2">
        {eventos.map((e) => (
          <li key={e.id} className="cartao flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
            <span>
              <strong>{ACOES[e.acao] ?? e.acao}</strong> — {nome(e.ator_id)}
              {e.alvo_id && e.alvo_id !== e.ator_id && <> → {nome(e.alvo_id)}</>}
              {e.acao === 'perfil_alterado' && <span className="text-texto-suave"> ({String(e.detalhes.de)} → {String(e.detalhes.para)})</span>}
            </span>
            <time className="text-sm text-texto-suave" dateTime={e.criado_em}>{new Date(e.criado_em).toLocaleString('pt-BR')}</time>
          </li>
        ))}
        {!eventos.length && !erro && <li className="text-texto-suave">Nenhum evento ainda.</li>}
      </ol>
    </>
  )
}
