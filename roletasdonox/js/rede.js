/* Roletas do NOX · conversa com o servidor (turmas e sala ao vivo). Só funciona no site publicado, com a conta GEPTEC. */
export class ErroApi extends Error { constructor(m, status){ super(m); this.status = status; } }

async function api(arquivo, acao, corpo, extra = ""){
  let r; try {
    r = await fetch(new URL(`../api/${arquivo}.php?acao=${encodeURIComponent(acao)}${extra}`, location.href), { method: corpo ? "POST" : "GET", credentials: "same-origin", headers: { Accept: "application/json", ...(corpo ? { "Content-Type": "application/json" } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined });
  } catch (e) { throw new ErroApi("Sem conexão com o servidor. Confira a internet e tente de novo.", 0); }
  const j = await r.json().catch(() => ({})); if (r.status === 401 && window.GEPTEC_AUTH && GEPTEC_AUTH.mostrarLogin) GEPTEC_AUTH.mostrarLogin();
  if (!r.ok || String(j.success) !== "true") throw new ErroApi(j.message || `O servidor respondeu com o erro ${r.status}. Tente de novo.`, r.status); return j;
}
export const turmas = (acao, corpo, extra) => api("nox", acao, corpo, extra);
export const sala = (acao, corpo, extra) => api("nox-sala", acao, corpo, extra);
/* espera o login: a tela de entrada do GEPTEC cobre a página até a pessoa entrar */
export const logado = () => new Promise(f => window.GEPTEC_AUTH ? GEPTEC_AUTH.pronto(f) : f(null));
export const limpaCodigo = t => String(t || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
/* os botões que apagam pedem um segundo toque; devolve true no segundo */
export function confirma(b, pergunta){ if (b.dataset.ok) return true; const antes = b.textContent; b.dataset.ok = 1; b.textContent = pergunta; setTimeout(() => { if (b.isConnected && b.dataset.ok) { delete b.dataset.ok; b.textContent = antes; } }, 6000); return false; }
