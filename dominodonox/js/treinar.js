/* DOMINOX Digital · treino: uma espécie por vez, por nível. Sem tempo e sem perder nada. #/treinar/<1-4|rever> */
import { $, $$ } from "./util.js"; import { ESPECIES } from "./pecas.js"; import { fonte } from "./arte.js"; import { perguntar } from "./pergunta.js"; import { embaralhar } from "./motor.js";
const N = { 1: ["Iniciante", "Substâncias simples e íons de um átomo."], 2: ["Explorador", "Compostos com dois elementos."], 3: ["Investigador", "Ácidos, sais e íons com vários átomos."], 4: ["Especialista", "As exceções."] };
export async function montar(el, ctx, [n0]){
  await fonte; const fracas = () => Object.keys(ctx.P.top).filter(k => ESPECIES[k] && ctx.P.top[k][0] / ctx.P.top[k][1] < 0.7); let vez = 0;
  const doNivel = n => n === "rever" ? fracas() : Object.keys(ESPECIES).filter(k => ESPECIES[k].nivel === +n);
  el.innerHTML = `<div class="cab"><h1>Treinar</h1><p>Uma espécie do dominó por vez. Há quatro dicas em cada uma, e errar não tira nada.</p></div><fieldset class="seg"><legend>Nível</legend>${Object.entries(N).map(([k, [t]]) => `<label><input type="radio" name="nv" value="${k}"><span>${t}</span></label>`).join("")}<label><input type="radio" name="nv" value="rever"><span>Para rever</span></label></fieldset><p class="mini" id="tD"></p><div id="tQ"></div>`;
  async function correr(n, foco){
    const eu = ++vez, L = embaralhar(doNivel(n)), Q = $("#tQ"); $(`[name=nv][value="${n}"]`, el).checked = true; $("#tD").textContent = n === "rever" ? "As espécies em que você acertou menos de 70% das vezes." : `${N[n][1]} ${L.length} espécies.`;
    if (!L.length) { Q.innerHTML = `<p class="fb">Nada para rever por enquanto.</p>`; return; } let ok = 0;
    for (let i = 0; i < L.length; i++) { const p = perguntar(Q, L[i], { contexto: `${i + 1} de ${L.length}`, seguir: i < L.length - 1 ? "Próxima" : "Ver o resultado" }); if (!foco && !i) { $(`[name=nv][value="${n}"]`, el).focus({ preventScroll: true }); } const r = await p; if (eu !== vez || !Q.isConnected) return; ctx.resposta(L[i], r.ok); if (r.ok && r.tent === 1) ok++; }
    Q.innerHTML = `<section class="rel"><h2 tabindex="-1">${ok} de ${L.length} na primeira tentativa</h2><p>${ok === L.length ? "Todas de primeira." : "As que pediram mais tentativas voltam em Para rever, se a média ficar baixa."}</p><div class="linha"><button type="button" class="bt pri">Treinar de novo</button><a class="bt" href="#/jogar">Ir para a mesa</a></div></section>`; $("button", Q).onclick = () => correr(n, true); $("h2", Q).focus({ preventScroll: true });
  }
  $$("[name=nv]", el).forEach(r => { r.onchange = () => correr(r.value, false); }); correr(N[n0] || n0 === "rever" ? n0 : "1", true); return { desmontar(){ vez++; } };
}
