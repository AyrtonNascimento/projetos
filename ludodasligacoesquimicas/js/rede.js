/* Ludo das Ligações Químicas · conversa com o servidor (sala entre amigos). Só funciona no site publicado, com a conta GEPTEC. */
import { ErroApi } from "../../roletasdonox/js/rede.js"; export { logado, limpaCodigo, confirma } from "../../roletasdonox/js/rede.js";
async function api(arquivo, acao, corpo, extra = ""){
  let r; try {
    r = await fetch(new URL(`../api/${arquivo}.php?acao=${encodeURIComponent(acao)}${extra}`, location.href), { method: corpo ? "POST" : "GET", credentials: "same-origin", headers: { Accept: "application/json", ...(corpo ? { "Content-Type": "application/json" } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined });
  } catch (e) { throw new ErroApi("Sem conexão com o servidor. Confira a internet e tente de novo.", 0); }
  const j = await r.json().catch(() => ({})); if (r.status === 401) window.GEPTEC_AUTH?.mostrarLogin?.();
  if (!r.ok || String(j.success) !== "true") throw new ErroApi(j.message || `O servidor respondeu com o erro ${r.status}. Tente de novo.`, r.status); return j;
}
export const sala = (acao, corpo, extra) => api("ludo-sala", acao, corpo, extra);
