import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../../lib/supabase'
import { NOME_PERFIL, type Perfil } from '../../../lib/tipos'
import { Alerta } from '../../../components/Alerta'

const PERFIS: Perfil[] = ['estudante', 'professor', 'instituicao', 'admin']

export default function VisaoGeral() {
  const [contagens, setContagens] = useState<Record<string, number> | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    ;(async () => {
      const r: Record<string, number> = {}
      for (const p of PERFIS) {
        const { count, error } = await supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('perfil', p)
        if (error) { if (ativo) setErro(error.message); return }
        r[p] = count ?? 0
      }
      const seteDias = new Date(Date.now() - 7 * 864e5).toISOString()
      const { count } = await supabase.from('profiles').select('id', { count: 'exact', head: true }).gte('criado_em', seteDias)
      r.novos = count ?? 0
      if (ativo) setContagens(r)
    })()
    return () => { ativo = false }
  }, [])

  return (
    <>
      <h1 className="text-2xl font-extrabold sm:text-3xl">Administração</h1>
      <p className="mt-1 text-texto-suave">Números lidos agora do banco de dados.</p>
      {erro && <div className="mt-4"><Alerta tipo="erro">{erro}</Alerta></div>}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[...PERFIS.map((p) => [NOME_PERFIL[p], p] as const), ['Novos (7 dias)', 'novos'] as const].map(([rotulo, chave]) => (
          <div key={chave} className="cartao">
            <p className="text-sm text-texto-suave">{rotulo}</p>
            <p className="mt-1 font-titulo text-3xl font-extrabold">{contagens ? contagens[chave] : '…'}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Link to="/app/admin/usuarios" className="cartao font-semibold hover:ring-2 hover:ring-primaria">Gerenciar usuários →</Link>
        <Link to="/app/admin/disciplinas" className="cartao font-semibold hover:ring-2 hover:ring-primaria">Gerenciar disciplinas →</Link>
        <Link to="/app/admin/registro" className="cartao font-semibold hover:ring-2 hover:ring-primaria">Registro de atividades →</Link>
      </div>
    </>
  )
}
