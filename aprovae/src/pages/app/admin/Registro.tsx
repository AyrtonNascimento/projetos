import { useEffect, useState } from 'react'
import { api, traduzirErro } from '../../../lib/servidor'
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
      try {
        const r = await api<{ eventos: Evento[]; nomes: Record<string, string> }>('admin_registro')
        if (ativo) { setEventos(r.eventos); setNomes(r.nomes) }
      } catch (e) {
        if (ativo) setErro(traduzirErro((e as Error).message))
      }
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
