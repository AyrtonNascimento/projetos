/* DOMINOX Digital · o autor aprovou a revisão das cargas em 30/12/2026, e ela é o padrão. O administrador pode suspender e aprovar de novo. Ficam no conteúdo do projeto (api/projeto-conteudo.php, listas.revisao):
   qualquer pessoa lê; o servidor só aceita gravação do administrador. O histórico não é apagado. */
const API = "../api/projeto-conteudo.php?p=dominox";
export async function ler(){ const r = await fetch(API, { cache: "no-cache", credentials: "same-origin" }); if (!r.ok) throw new Error("servidor indisponível"); return (await r.json()).dados || {}; }
export const historico = d => Array.isArray(d?.listas?.revisao) ? d.listas.revisao.filter(x => x && ["aprovada", "suspensa"].includes(x.situacao)) : [];
export const aprovada = d => historico(d).at(-1)?.situacao !== "suspensa";
export async function decidir(situacao){ const d = await ler(), h = historico(d), listas = { ...(d.listas || {}), revisao: [...h, { situacao, data: new Date().toLocaleDateString("pt-BR") }] };
  const r = await fetch(API, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dados: { ...d, listas } }) }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.message || "não foi possível salvar"); return j.dados; }
