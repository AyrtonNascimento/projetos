/* AzoNomes · uma pergunta com alternativas em texto ou em estrutura; p.nome mostra o nome em letra grande. Devolve { ok, pulou, voltou }. */
import { $, $$, tocar } from "./util.js"; import { bt3d } from "./ver3d.js"; import { MOL } from "./moleculas.js"; import { porEscrito } from "./cartas.js"; import { molecula } from "./arte.js";
export { porEscrito };
export const estrutura = (k, op = {}) => `<svg class="est" viewBox="4 38 112 112" aria-hidden="true">${molecula(k, op)}</svg>`;
/* p: { t, sub, nome, mostra: [mol], op: [{ t | mol, ok }], ex }; op.pular e op.voltar são os textos dos botões de saída; mudo = sem explicação (avaliação) */
export function perguntar(el, p, { bastao = false, pular = "", voltar = "", mudo = false, segue = "Continuar", aoResponder = null } = {}){
  return new Promise(res => {
    const desenhos = p.op.some(o => o.mol);
    el.innerHTML = `<section class="q"><h2 tabindex="-1">${p.t}</h2>${p.sub ? `<p>${p.sub}</p>` : ""}${p.nome ? `<p class="q-nome">${p.nome}</p>` : ""}${p.mostra ? `<div class="q-mm">${p.mostra.map(k => `<div class="q-m" role="img" aria-label="${porEscrito(k)}">${estrutura(k, { bastao })}</div>`).join("")}</div>` : ""}<div class="${desenhos ? "q-d" : "just"}">${p.op.map((o, i) => `<button type="button" class="bt" data-o="${i}" ${o.mol ? `aria-label="${porEscrito(o.mol)}"` : ""}>${o.mol ? estrutura(o.mol, { bastao }) : o.t}</button>`).join("")}</div><div class="q-r" role="status"></div>${pular || voltar ? `<p class="linha" data-sai>${pular ? `<button type="button" class="bt sutil" data-pula>${pular}</button>` : ""}${voltar ? `<button type="button" class="bt sutil" data-volta>${voltar}</button>` : ""}</p>` : ""}</section>`;
    const pu = $("[data-pula]", el), vo = $("[data-volta]", el); if (pu) pu.onclick = () => res({ pulou: true }); if (vo) vo.onclick = () => res({ voltou: true });
    $$("[data-o]", el).forEach(b => { b.onclick = () => {
      const o = p.op[+b.dataset.o]; if (mudo) return res({ ok: o.ok, o }); $("[data-sai]", el)?.remove(); tocar(o.ok ? "certa" : "ainda");
      $$("[data-o]", el).forEach((x, i) => { x.disabled = true; if (p.op[i].ok) x.classList.add("sim"); else if (x === b) x.classList.add("nao"); if (p.op[i].mol) x.innerHTML = estrutura(p.op[i].mol, { bastao, grupo: true }); });
      aoResponder?.(o.ok); $$(".q-m", el).forEach((m, i) => { m.innerHTML = estrutura(p.mostra[i], { bastao, grupo: true }); });
      const certa = p.op.findIndex(x => x.ok); $(".q-r", el).innerHTML = `<div class="fb ${o.ok ? "sim" : "nao"}"><p><b>${o.ok ? "Certo." : p.op[certa].mol ? `Não. É a ${["primeira", "segunda", "terceira", "quarta"][certa]}.` : "Ainda não."}</b> ${p.ex}</p></div><div class="linha"><button type="button" class="bt pri" data-segue>${segue}</button>${bt3d([...(p.mostra || []), ...p.op.map(x => x.mol).filter(Boolean)])}</div>`; const s = $("[data-segue]", el); s.onclick = () => res({ ok: o.ok, o }); s.focus({ preventScroll: true }); s.scrollIntoView({ block: "nearest" });
    }; });
    $("h2", el).focus({ preventScroll: true });
  });
}
