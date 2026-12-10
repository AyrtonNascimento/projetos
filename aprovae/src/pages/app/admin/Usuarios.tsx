import { useCallback, useEffect, useState } from 'react'
import { supabase, traduzirErro } from '../../../lib/supabase'
import { useAuth } from '../../../lib/auth'
import { NOME_PERFIL, type Perfil, type Profile } from '../../../lib/tipos'
import { Alerta } from '../../../components/Alerta'

const POR_PAGINA = 20
type Linha = Pick<Profile, 'id' | 'nome_completo' | 'email' | 'perfil' | 'ativo' | 'uf' | 'municipio' | 'instituicao' | 'criado_em'>

export default function Usuarios() {
  const { profile: eu } = useAuth()
  const [busca, setBusca] = useState('')
  const [filtroPerfil, setFiltroPerfil] = useState<'' | Perfil>('')
  const [pagina, setPagina] = useState(0)
  const [linhas, setLinhas] = useState<Linha[]>([])
  const [total, setTotal] = useState(0)
  const [carregando, setCarregando] = useState(true)
  const [msg, setMsg] = useState<{ tipo: 'erro' | 'sucesso'; texto: string } | null>(null)

  const carregar = useCallback(async () => {
    setCarregando(true)
    let q = supabase
      .from('profiles')
      .select('id,nome_completo,email,perfil,ativo,uf,municipio,instituicao,criado_em', { count: 'exact' })
      .order('criado_em', { ascending: false })
      .range(pagina * POR_PAGINA, pagina * POR_PAGINA + POR_PAGINA - 1)
    if (filtroPerfil) q = q.eq('perfil', filtroPerfil)
    const termo = busca.trim().replace(/[%,()]/g, ' ')
    if (termo) q = q.or(`nome_completo.ilike.%${termo}%,email.ilike.%${termo}%`)
    const { data, count, error } = await q
    setCarregando(false)
    if (error) return setMsg({ tipo: 'erro', texto: traduzirErro(error.message) })
    setLinhas((data as Linha[]) ?? [])
    setTotal(count ?? 0)
  }, [busca, filtroPerfil, pagina])

  useEffect(() => {
    const t = setTimeout(() => void carregar(), 250)
    return () => clearTimeout(t)
  }, [carregar])

  async function atualizar(id: string, mudanca: Partial<Linha>, descricao: string) {
    setMsg(null)
    const { error } = await supabase.from('profiles').update(mudanca).eq('id', id)
    if (error) return setMsg({ tipo: 'erro', texto: traduzirErro(error.message) })
    setMsg({ tipo: 'sucesso', texto: descricao })
    void carregar()
  }

  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA))

  return (
    <>
      <h1 className="text-2xl font-extrabold sm:text-3xl">Usuários</h1>
      <div className="mt-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
        <div className="campo">
          <label htmlFor="busca" className="rotulo">Buscar por nome ou e-mail</label>
          <input id="busca" type="search" className="entrada" value={busca} onChange={(e) => { setBusca(e.target.value); setPagina(0) }} />
        </div>
        <div className="campo">
          <label htmlFor="fperfil" className="rotulo">Perfil</label>
          <select id="fperfil" className="entrada" value={filtroPerfil} onChange={(e) => { setFiltroPerfil(e.target.value as Perfil | ''); setPagina(0) }}>
            <option value="">Todos</option>
            {(Object.keys(NOME_PERFIL) as Perfil[]).map((p) => <option key={p} value={p}>{NOME_PERFIL[p]}</option>)}
          </select>
        </div>
      </div>

      <div className="mt-4" aria-live="polite">{msg && <Alerta tipo={msg.tipo}>{msg.texto}</Alerta>}</div>
      <p className="mt-4 text-sm text-texto-suave" aria-live="polite">{carregando ? 'Carregando…' : `${total} usuário(s) encontrado(s).`}</p>

      <ul className="mt-3 flex flex-col gap-3">
        {linhas.map((u) => {
          const souEu = u.id === eu?.id
          return (
            <li key={u.id} className={`cartao flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between ${u.ativo ? '' : 'opacity-70'}`}>
              <div className="min-w-0">
                <p className="font-bold">{u.nome_completo} {souEu && <span className="text-sm font-normal text-texto-suave">(você)</span>}</p>
                <p className="break-words text-sm text-texto-suave">{u.email}</p>
                <p className="text-sm text-texto-suave">
                  {u.municipio}/{u.uf}{u.instituicao ? ` · ${u.instituicao}` : ''} · desde {new Date(u.criado_em).toLocaleDateString('pt-BR')}
                  {!u.ativo && <strong className="ml-1 text-erro">· desativado</strong>}
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="campo">
                  <label htmlFor={`perfil-${u.id}`} className="rotulo">Perfil</label>
                  <select
                    id={`perfil-${u.id}`}
                    className="entrada sm:w-48"
                    value={u.perfil}
                    disabled={souEu}
                    onChange={(e) => {
                      const novo = e.target.value as Perfil
                      if (novo === 'admin' && !confirm(`Dar acesso total de administrador a ${u.nome_completo}?`)) return
                      void atualizar(u.id, { perfil: novo }, `Perfil de ${u.nome_completo} alterado para ${NOME_PERFIL[novo]}.`)
                    }}
                  >
                    {(Object.keys(NOME_PERFIL) as Perfil[]).map((p) => <option key={p} value={p}>{NOME_PERFIL[p]}</option>)}
                  </select>
                </div>
                <button
                  type="button"
                  className={`btn ${u.ativo ? 'btn-secundario' : 'btn-primario'}`}
                  disabled={souEu}
                  onClick={() => {
                    if (u.ativo && !confirm(`Desativar a conta de ${u.nome_completo}?`)) return
                    void atualizar(u.id, { ativo: !u.ativo }, `Conta de ${u.nome_completo} ${u.ativo ? 'desativada' : 'reativada'}.`)
                  }}
                >
                  {u.ativo ? 'Desativar' : 'Reativar'}
                </button>
              </div>
            </li>
          )
        })}
      </ul>

      {paginas > 1 && (
        <nav aria-label="Paginação" className="mt-6 flex items-center justify-center gap-3">
          <button type="button" className="btn btn-secundario" disabled={pagina === 0} onClick={() => setPagina((p) => p - 1)}>Anterior</button>
          <span className="text-sm">Página {pagina + 1} de {paginas}</span>
          <button type="button" className="btn btn-secundario" disabled={pagina + 1 >= paginas} onClick={() => setPagina((p) => p + 1)}>Próxima</button>
        </nav>
      )}
    </>
  )
}
