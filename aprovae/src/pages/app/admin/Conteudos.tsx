import { useState, type FormEvent } from 'react'
import { supabase, traduzirErro } from '../../../lib/supabase'
import { useCatalogos } from '../../../lib/questoes/catalogos'
import type { Conteudo } from '../../../lib/questoes/tipos'
import { Alerta } from '../../../components/Alerta'
import { Carregando } from '../../../components/Rotas'

export default function Conteudos() {
  const { cat, recarregar } = useCatalogos()
  const [discId, setDiscId] = useState<number | null>(null)
  const [msg, setMsg] = useState<{ tipo: 'erro' | 'sucesso'; texto: string } | null>(null)
  const [novoNome, setNovoNome] = useState('')
  const [novaSerie, setNovaSerie] = useState(1)
  const [editando, setEditando] = useState<{ id: number; nome: string } | null>(null)

  if (!cat) return <Carregando />
  const disciplina = discId ?? cat.disciplinas.find((d) => d.slug === 'quimica')?.id ?? cat.disciplinas[0]?.id
  const lista = cat.conteudos.filter((c) => c.disciplina_id === disciplina)

  async function executar(acao: PromiseLike<{ error: { message: string } | null }>, ok: string) {
    setMsg(null)
    const { error } = await acao
    if (error) return setMsg({ tipo: 'erro', texto: error.message.includes('duplicate') ? 'Já existe um conteúdo com esse nome nesta disciplina.' : traduzirErro(error.message) })
    setMsg({ tipo: 'sucesso', texto: ok })
    await recarregar()
  }

  async function mover(c: Conteudo, dir: -1 | 1) {
    const irmaos = lista.filter((x) => x.serie === c.serie).sort((a, b) => a.ordem - b.ordem)
    const i = irmaos.findIndex((x) => x.id === c.id)
    const outro = irmaos[i + dir]
    if (!outro) return
    // renumera a série inteira para evitar empates de ordem
    const nova = [...irmaos]
    nova[i] = outro; nova[i + dir] = c
    setMsg(null)
    for (const [k, x] of nova.entries()) {
      if (x.ordem !== k + 1) {
        const { error } = await supabase.from('conteudos').update({ ordem: k + 1 }).eq('id', x.id)
        if (error) return setMsg({ tipo: 'erro', texto: traduzirErro(error.message) })
      }
    }
    await recarregar()
  }

  function criar(e: FormEvent) {
    e.preventDefault()
    if (novoNome.trim().length < 2) return setMsg({ tipo: 'erro', texto: 'Informe o nome do conteúdo.' })
    const ordem = Math.max(0, ...lista.filter((c) => c.serie === novaSerie).map((c) => c.ordem)) + 1
    void executar(supabase.from('conteudos').insert({ disciplina_id: disciplina, serie: novaSerie, nome: novoNome.trim(), ordem }), 'Conteúdo criado.').then(() => setNovoNome(''))
  }

  return (
    <>
      <h1 className="text-2xl font-extrabold sm:text-3xl">Conteúdos</h1>
      <p className="mt-1 text-texto-suave">Organize os conteúdos por disciplina e série. Conteúdos inativos deixam de aparecer para novas questões, mas continuam nas já vinculadas.</p>
      <div className="campo mt-6 max-w-xs">
        <label htmlFor="c-disc" className="rotulo">Disciplina</label>
        <select id="c-disc" className="entrada" value={disciplina} onChange={(e) => setDiscId(Number(e.target.value))}>
          {cat.disciplinas.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
        </select>
      </div>
      <div className="mt-4" aria-live="polite">{msg && <Alerta tipo={msg.tipo}>{msg.texto}</Alerta>}</div>

      {[1, 2, 3].map((s) => {
        const daSerie = lista.filter((c) => c.serie === s).sort((a, b) => a.ordem - b.ordem)
        return (
          <section key={s} className="mt-6" aria-labelledby={`serie-${s}`}>
            <h2 id={`serie-${s}`} className="text-lg font-bold">{s}º ano <span className="text-sm font-normal text-texto-suave">({daSerie.length})</span></h2>
            <ol className="mt-2 flex flex-col gap-2">
              {daSerie.map((c, i) => (
                <li key={c.id} className={`cartao flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between ${c.ativo ? '' : 'opacity-60'}`}>
                  {editando?.id === c.id ? (
                    <form className="flex flex-1 flex-col gap-2 sm:flex-row" onSubmit={(e) => {
                      e.preventDefault()
                      void executar(supabase.from('conteudos').update({ nome: editando.nome.trim() }).eq('id', c.id), 'Nome atualizado.').then(() => setEditando(null))
                    }}>
                      <label className="sr-only" htmlFor={`ed-${c.id}`}>Nome do conteúdo</label>
                      <input id={`ed-${c.id}`} className="entrada" value={editando.nome} onChange={(e) => setEditando({ id: c.id, nome: e.target.value })} autoFocus />
                      <button type="submit" className="btn btn-primario">Salvar</button>
                      <button type="button" className="btn btn-texto" onClick={() => setEditando(null)}>Cancelar</button>
                    </form>
                  ) : (
                    <span className="font-semibold">{i + 1}. {c.nome}{!c.ativo && ' (inativo)'}</span>
                  )}
                  {editando?.id !== c.id && (
                    <div className="flex flex-wrap gap-1">
                      <button type="button" className="btn btn-texto px-2" disabled={i === 0} onClick={() => void mover(c, -1)} aria-label={`Subir ${c.nome}`}>↑</button>
                      <button type="button" className="btn btn-texto px-2" disabled={i === daSerie.length - 1} onClick={() => void mover(c, 1)} aria-label={`Descer ${c.nome}`}>↓</button>
                      <label className="sr-only" htmlFor={`mv-${c.id}`}>Mudar série de {c.nome}</label>
                      <select id={`mv-${c.id}`} className="entrada min-h-9 w-auto py-1 text-sm" value={c.serie}
                        onChange={(e) => void executar(supabase.from('conteudos').update({ serie: Number(e.target.value), ordem: 99 }).eq('id', c.id), 'Conteúdo movido de série.')}>
                        {[1, 2, 3].map((x) => <option key={x} value={x}>{x}º ano</option>)}
                      </select>
                      <button type="button" className="btn btn-texto" onClick={() => setEditando({ id: c.id, nome: c.nome })}>Renomear</button>
                      <button type="button" className="btn btn-texto" onClick={() => void executar(supabase.from('conteudos').update({ ativo: !c.ativo }).eq('id', c.id), c.ativo ? 'Conteúdo desativado.' : 'Conteúdo ativado.')}>
                        {c.ativo ? 'Desativar' : 'Ativar'}
                      </button>
                    </div>
                  )}
                </li>
              ))}
              {!daSerie.length && <li className="text-sm text-texto-suave">Nenhum conteúdo.</li>}
            </ol>
          </section>
        )
      })}

      <form onSubmit={criar} className="cartao mt-8 grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem_auto] sm:items-end" noValidate>
        <div className="campo"><label htmlFor="n-nome" className="rotulo">Novo conteúdo</label><input id="n-nome" className="entrada" value={novoNome} onChange={(e) => setNovoNome(e.target.value)} /></div>
        <div className="campo">
          <label htmlFor="n-serie" className="rotulo">Série</label>
          <select id="n-serie" className="entrada" value={novaSerie} onChange={(e) => setNovaSerie(Number(e.target.value))}>{[1, 2, 3].map((x) => <option key={x} value={x}>{x}º ano</option>)}</select>
        </div>
        <button type="submit" className="btn btn-primario">Adicionar</button>
      </form>
    </>
  )
}
