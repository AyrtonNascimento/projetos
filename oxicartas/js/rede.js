/* OxiCartas · conversa com o servidor (turmas e sala ao vivo). Só funciona no site publicado, com a conta GEPTEC. */
import { ErroApi } from "../../roletasdonox/js/rede.js"; export { logado, limpaCodigo, confirma } from "../../roletasdonox/js/rede.js";
async function api(arquivo, acao, corpo, extra = ""){
  let r; try {
    r = await fetch(new URL(`../api/${arquivo}.php?acao=${encodeURIComponent(acao)}${extra}`, location.href), { method: corpo ? "POST" : "GET", credentials: "same-origin", headers: { Accept: "application/json", ...(corpo ? { "Content-Type": "application/json" } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined });
  } catch (e) { throw new ErroApi("Sem conexão com o servidor. Confira a internet e tente de novo.", 0); }
  const j = await r.json().catch(() => ({})); if (r.status === 401) window.GEPTEC_AUTH?.mostrarLogin?.();
  if (!r.ok || String(j.success) !== "true") throw new ErroApi(j.message || `O servidor respondeu com o erro ${r.status}. Tente de novo.`, r.status); return j;
}
export const turma = (acao, corpo, extra) => api("oxicartas", acao, corpo, extra), sala = (acao, corpo, extra) => api("oxicartas-sala", acao, corpo, extra);
/* o perfil de professor é um só para os jogos do GEPTEC com turmas */
export const perfil = (acao, corpo) => api("nox", acao, corpo);
