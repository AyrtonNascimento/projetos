/* SeparaLab 360° · conversa com o servidor (turmas e aulas ao vivo). Só funciona com login na conta GEPTEC. */
const BASE = new URL("../api/", location.href);

export class ErroApi extends Error { constructor(m, status){ super(m); this.status = status; } }

export async function api(arquivo, acao, corpo, extra = ""){
  let r;
  try {
    r = await fetch(new URL(`${arquivo}.php?acao=${encodeURIComponent(acao)}${extra}`, BASE), {
      method: corpo ? "POST" : "GET", credentials: "same-origin",
      headers: corpo ? { "Content-Type": "application/json", Accept: "application/json" } : { Accept: "application/json" },
      body: corpo ? JSON.stringify(corpo) : undefined
    });
  } catch (e) { throw new ErroApi("Sem conexão com o servidor. Confira a internet e tente de novo.", 0); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && window.GEPTEC_AUTH && GEPTEC_AUTH.mostrarLogin) GEPTEC_AUTH.mostrarLogin();
  if (!r.ok || String(j.success) !== "true") throw new ErroApi(j.message || (r.status === 404 && !j.message ? "Esta parte precisa do servidor do GEPTEC (ela não roda num arquivo aberto no computador)." : `Erro ${r.status} no servidor.`), r.status);
  return j;
}
export const turmas = (acao, corpo, extra) => api("separalab", acao, corpo, extra);
export const sala = (acao, corpo, extra) => api("separalab-sala", acao, corpo, extra);

/* espera o login (a tela de login do GEPTEC cobre a página até a pessoa entrar) */
export const logado = () => new Promise(res => { if (window.GEPTEC_AUTH) GEPTEC_AUTH.pronto(res); else res(null); });
