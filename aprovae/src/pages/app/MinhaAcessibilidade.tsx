import { useState } from 'react'
import { supabase, traduzirErro } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useAcessibilidade } from '../../lib/acessibilidade'
import { PainelAcessibilidade } from '../../components/PainelAcessibilidade'
import { Alerta } from '../../components/Alerta'

export default function MinhaAcessibilidade() {
  const { profile, recarregarPerfil } = useAuth()
  const { prefs } = useAcessibilidade()
  const [msg, setMsg] = useState<{ tipo: 'erro' | 'sucesso'; texto: string } | null>(null)

  async function salvar() {
    if (!profile) return
    const { error } = await supabase.from('profiles').update({ preferencias_acessibilidade: prefs }).eq('id', profile.id)
    if (error) return setMsg({ tipo: 'erro', texto: traduzirErro(error.message) })
    await recarregarPerfil()
    setMsg({ tipo: 'sucesso', texto: 'Preferências salvas na sua conta. Elas serão aplicadas quando você entrar em outro aparelho.' })
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Minha Acessibilidade</h1>
      <p className="mt-2 text-texto-suave">As mudanças valem na hora neste aparelho. Salve para levá-las para qualquer lugar onde você entrar.</p>
      <div className="cartao mt-6 flex flex-col gap-6">
        <PainelAcessibilidade />
        {msg && <Alerta tipo={msg.tipo}>{msg.texto}</Alerta>}
        <button type="button" className="btn btn-primario" onClick={() => void salvar()}>Salvar na minha conta</button>
      </div>
    </div>
  )
}
