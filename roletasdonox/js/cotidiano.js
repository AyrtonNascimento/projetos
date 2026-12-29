/* Roletas do NOX · Onde está o NOX?: a pessoa escolhe um lugar (#/cotidiano/casa...), toca em uma situação e descobre quem se oxida */
import { $, $$ } from "../../geometriamolecular/js/util.js";
import { LUGARES, COISAS } from "./nox/mundo.js";
import { nomeDe, sinal } from "./nox/quimica.js";
import { escrito } from "./nox/extras.js";
import { tocar, confete, calmo, suporta3D } from "./festa.js";
import { capturarCena } from "./cap.js";
import { falar, calar, temVoz } from "./voz.js";

const M_ = t => t[0].toUpperCase() + t.slice(1);
/* desenhos simples, 64 x 64 */
const D = {
  fogao: '<path d="M8 40h48v18H8Z" fill="#dfe6ee"/><path d="M14 36h36v4H14Z" fill="#59616d"/><path d="M18 36q-3-8 3-14 0 6 4 8 0-10 7-18 7 8 7 18 4-2 4-8 6 6 3 14Z" fill="#4aa3ff"/><path d="M27 36q-1-8 5-13 6 5 5 13Z" fill="#bfe4ff"/><circle cx="20" cy="49" r="4" fill="#59616d"/><circle cx="44" cy="49" r="4" fill="#59616d"/>',
  palha: '<ellipse cx="32" cy="36" rx="24" ry="17" fill="#9aa3ad"/><path d="M12 34q8-10 16 0t16 0 10-2M12 41q9-8 18 0t20-1M18 27q8-6 14 0t14 0" fill="none"/><path d="M36 30q14-6 18 6t-12 15q-10-8-6-21Z" fill="#c4561b" stroke="none" opacity=".85"/>',
  prata: '<ellipse cx="32" cy="17" rx="11" ry="14" fill="#6b6570"/><path d="M30 31h4l2 27q-4 4-8 0Z" fill="#dfe5ee"/><path d="M26 10q-4 6 0 13" fill="none" stroke="#dfe5ee"/>',
  bolo: '<path d="M10 38h44v18H10Z" fill="#b9733a"/><path d="M8 38q0-14 24-14t24 14q-6 6-12 0-6 6-12 0-6 6-12 0-6 6-12 0Z" fill="#ffe3b0"/><path d="M32 8v16" stroke-width="4"/><path d="M32 4q5 5 0 8-5-3 0-8Z" fill="#ff9d4d"/>',
  pilha: '<path d="M18 14h28v44H18Z" fill="#1257c9"/><path d="M27 7h10v7H27Z" fill="#dfe6ee"/><path d="M18 14h28v12H18Z" fill="#ffd21c"/><path d="M32 17v6m-3-3h6M28 48h8" stroke-width="2.6"/>',
  oxigenada: '<path d="M20 22h24v36H20Z" fill="#5a3a22"/><path d="M26 10h12v12H26Z" fill="#f4f7fb"/><path d="M20 32h24v16H20Z" fill="#fff"/><circle cx="50" cy="18" r="4" fill="#e8f5ff"/><circle cx="56" cy="28" r="3" fill="#e8f5ff"/><circle cx="50" cy="8" r="3" fill="#e8f5ff"/>',
  sanitaria: '<path d="M16 26q0-6 8-6h10l4-6h6v8q6 2 6 10v26H16Z" fill="#dff0ff"/><path d="M36 6h10v8H36Z" fill="#1257c9"/><path d="M33 30 45 51H21Z" fill="#ffd21c"/><path d="M33 37v7m0 3v1" stroke-width="2.8"/>',
  antiacido: '<path d="M16 14h32l-4 44H20Z" fill="#e8f5ff"/><path d="M17.500 28h29L44 58H20Z" fill="#a9dcff"/><circle cx="32" cy="48" r="6" fill="#fff"/><circle cx="26" cy="36" r="2.500" fill="#fff"/><circle cx="36" cy="34" r="3" fill="#fff"/><circle cx="31" cy="22" r="2" fill="#fff"/>',
  respiracao: '<path d="M32 8v20" stroke-width="5"/><path d="M28 24q-6 4-6 12v14q0 8-9 6-7-2-5-14 3-18 12-26 8-2 8 8ZM36 24q6 4 6 12v14q0 8 9 6 7-2 5-14-3-18-12-26-8-2-8 8Z" fill="#ff9aa8"/>',
  bateria: '<path d="M8 20h48v36H8Z" fill="#2b3140"/><path d="M14 12h10v8H14ZM40 12h10v8H40Z" fill="#9fb0c4"/><g stroke="#fff" stroke-width="3"><path d="M15 32h9M45 27v10M40 32h10"/></g><path d="M8 44h48v6H8Z" fill="#e8130c"/>',
  onibus: '<path d="M6 16q0-4 4-4h44q4 0 4 4v32H6Z" fill="#2fae7a"/><path d="M11 18h11v12H11ZM26 18h11v12H26ZM41 18h12v12H41Z" fill="#dff0ff"/><circle cx="18" cy="49" r="6" fill="#2b3140"/><circle cx="46" cy="49" r="6" fill="#2b3140"/><text x="32" y="43" font-size="11" font-weight="900" text-anchor="middle" fill="#fff" stroke="none">H₂</text>',
  portao: '<path d="M6 18h52v6H6ZM6 46h52v6H6Z" fill="#b9c6d8"/><path d="M10 10h5v48h-5ZM22 14h5v44h-5ZM34 14h5v44h-5ZM48 10h5v48h-5Z" fill="#dfe6ee"/>',
  tratada: '<path d="M10 14h26v8h8q8 0 8 10v4h-9v-3q0-3-3-3H10Z" fill="#b9c6d8"/><path d="M20 6h8v8h-8Z" fill="#59616d"/><path d="M47.500 40q8 10 0 17-8-7 0-17Z" fill="#4aa3ff"/>',
  folha: '<path d="M10 52Q6 18 54 10q2 46-34 42-6 0-10 6" fill="#6cc04a"/><path d="M12 54Q26 34 44 20M26 38V26M32 33h11" fill="none"/>',
  brasa: '<path d="M8 44q4-10 13-8 4-10 14-6 12-2 13 9 8 1 8 11-3 8-24 8T8 44Z" fill="#33363d"/><path d="m18 48 8-5 7 6 9-7 8 5" fill="none" stroke="#ff6a00" stroke-width="3.500"/><path d="M26 26q-4-8 4-16 0 6 5 8 3 5 0 9Z" fill="#ff9d4d"/>',
  raio: '<path d="M14 30q-8-2-6-10t11-7q4-9 14-7 8 1 10 8 12-1 13 8t-9 9Z" fill="#8d99b0"/><path d="M34 24 22 42h9l-5 17 18-23H34l7-12Z" fill="#ffe100"/>',
  calcario: '<path d="M4 46h56v12H4Z" fill="#8a5a34"/><path d="M10 46q8-10 18 0" fill="#f4f7fb"/><path d="M42 46V24m0 8q-10 0-11-10 11 0 11 10Zm0-4q0-10 12-10 0 10-12 10Z" fill="#6cc04a"/><g fill="#fff"><circle cx="16" cy="30" r="2"/><circle cx="22" cy="24" r="2"/><circle cx="14" cy="20" r="2"/></g>',
  aluminio: '<path d="M18 14h28v40l-4 5H22l-4-5Z" fill="#dfe6ee"/><path d="M18 14l4-6h20l4 6Z" fill="#b9c6d8"/><path d="M18 24h28v20H18Z" fill="#e8130c"/><path d="M29 8h7" stroke-width="3"/>',
  ferro: '<path d="M22 6h20l4 26q4 6 2 12v14H16V44q-2-6 2-12Z" fill="#8d6a5c"/><path d="M26 44h12v14H26Z" fill="#ff6a00"/><path d="M29 50h6v8h-6Z" fill="#ffe100"/><path d="M20 20h24M18 32h28" fill="none"/>',
  amonia: '<path d="M14 22q18-10 36 0l4 32q-22 8-44 0Z" fill="#fff3c4"/><path d="M20 12h24l-2 8q-10-4-20 0Z" fill="#e9d38a"/><text x="32" y="43" font-size="15" font-weight="900" text-anchor="middle" fill="#10161a" stroke="none">NH₃</text>',
  cal: '<path d="M14 26h36v30H14Z" fill="#f4f7fb"/><path d="M12 22h40v7H12Z" fill="#b9c6d8"/><path d="M22 22Q22 6 42 6" fill="none"/><path d="M14 42h36v6H14Z" fill="#cda6f5"/><path d="M42 4h14v7H42Z" fill="#b9733a"/>'
};
const desenho = id => `<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#10161a" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" fill="none">${D[id]}</g></svg>`;

export function montar(el, ctx, [lugar, coisa]){
  const P = ctx.progresso.dados, L = LUGARES.find(l => l.id === lugar) || LUGARES[0], MEUS = COISAS.filter(c => c.lugar === L.id), achou = c => P.achados.includes(c.id);
  el.innerHTML = `<div class="cab"><h1>Onde está o NOX?</h1><p>Toque em uma situação, veja o objeto e a reação em 3D e descubra quem se oxida. Cuidado: em algumas, nenhum NOX muda.</p></div>
    <nav class="cats" aria-label="Lugares">${LUGARES.map(l => { const n = COISAS.filter(c => c.lugar === l.id); return `<a class="btn" href="#/cotidiano/${l.id}" ${l === L ? 'aria-current="page"' : ""}>${l.nome} <small>${n.filter(achou).length}/${n.length}</small></a>`; }).join("")}</nav>
    <div class="cot"><ul class="cot-l" style="--c:${L.cor}">${MEUS.map(c => `<li><button type="button" data-c="${c.id}" aria-pressed="false">${desenho(c.id)}<canvas aria-hidden="true" hidden></canvas><b>${c.nome}</b><small></small></button></li>`).join("")}</ul><section class="painel cot-d" id="ctD" tabindex="-1"><p>Escolha uma das situações ${matchMedia("(max-width:900px)").matches ? "acima" : "ao lado"}.</p></section></div>`;
  const marca = () => { $$(".cot-l [data-c]", el).forEach(b => { const ok = P.achados.includes(b.dataset.c); $("small", b).textContent = ok ? "✓ Descoberta" : "Investigar"; b.classList.toggle("ok", ok); }); const a = $('nav [aria-current] small', el); a.textContent = `${MEUS.filter(achou).length}/${MEUS.length}`; };
  /* o 3D: uma vitrine para os cartões e um palco só, que muda de situação */
  const tem3D = suporta3D(), palco = document.createElement("div"); palco.className = "c3-p"; let m3 = null, vit = null, vis = null, cap = null, imersa = null, vivo = true, atual = null;
  const pronto = tem3D ? import("./mundo3d.js").then(m => { if (!vivo) return; m3 = m; vit = new m.Vitrine($$(".cot-l [data-c]", el).map(b => ({ id: b.dataset.c, el: $("canvas", b) }))); $$(".cot-l [data-c]", el).forEach(b => { $("svg", b).remove(); $("canvas", b).hidden = false; }); }).catch(e => { console.error(e); m3 = null; }) : Promise.resolve();
  const quantos = L => L.map(([n, f, q = 0]) => `${n} ${escrito(f, q)}`).join(" e ");
  function pinta3D(){
    const M = vis && vis.M, T = $("#ctD"); if (!M || !$("#c3D")) return; const r = M.vista === "reacao", X = M.rea.userData.X; $$("[data-v]", T).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === M.vista))); $("#c3R").hidden = !r; momento();
    const t = r ? `Antes: ${quantos(atual.R[0])}. Depois: ${quantos(atual.R[1])}. Cada bola é um átomo, com o símbolo escrito. Nenhum átomo some nem aparece. ${M.nox ? X.eletrons.length ? "As placas mostram o NOX, e as bolinhas com sinal de menos são os elétrons contados. " : "Nenhuma placa de NOX aparece, porque nenhum NOX muda. " : "Responda à pergunta para ver o NOX e os elétrons. "}${X.rede ? "Metais e compostos iônicos não são moléculas: aqui aparece só um pedaço da rede. " : ""}É um esquema, não um filme da reação.` : `Modelo em 3D: ${m3.DESCRICAO[atual.id]}.`;
    if ($("#c3D").textContent !== t) $("#c3D").textContent = t; vis.dizer(`${atual.nome}. ${t} Use as setas para girar.`);
  }
  function momento(){ const M = vis.M, f = $("#c3F"), b = $("#c3T"); f.value = Math.round(M.f * 100); f.setAttribute("aria-valuetext", M.f < 0.2 ? "antes" : M.f > 0.8 ? "depois" : "os átomos se rearranjam"); const t = M.tocando ? "Pausar" : calmo() ? (M.f < 0.5 ? "Ver depois" : "Ver antes") : M.f >= 1 ? "Ver de novo" : "Tocar"; if (b.textContent !== t) b.textContent = t; }
  const mostrar = v => { vis.M.ver(v); vis.frente(); pinta3D(); }, tocarR = () => { if (vis.M.vista !== "reacao") mostrar("reacao"); vis.M.tocar(); vis.desenhar(); vis.andar(); momento(); };
  const imergir = async tipo => { if (imersa) return; imersa = {}; calar(); const I = await import("./imersao.js"); vis.pausar(true); vit.pausar(true); imersa = await I.escolher(tipo, atual, { nox: vis.M.nox, vista: vis.M.vista, aoVoltar: u => { imersa = null; if (!vivo) return; vis.pausar(false); vit.pausar(false); if (u.id !== atual.id) location.hash = `#/cotidiano/${u.lugar}/${u.id}`; } }); };
  function ligar3D(c){
    const T = $("#ctD"), o = $("#c3O"); if (temVoz()) o.onclick = () => { if (o.getAttribute("aria-pressed") === "true") return calar(); o.setAttribute("aria-pressed", "true"); o.textContent = "Parar"; falar(`${c.nome}. ${c.texto} ${c.aviso ? "Atenção. " + c.aviso : ""} ${$("#ctR").textContent ? c.frases.join(" ") : ""}`, () => { if (o.isConnected) { o.setAttribute("aria-pressed", "false"); o.textContent = "Ouvir"; } }); }; else o.hidden = true;
    if (!tem3D) return; pronto.then(() => {
      if (!vivo || atual !== c || !$("#c3")) return; if (!m3) { $("#c3").classList.add("sem"); return; }
      $("#c3P").replaceChildren(palco); if (!vis) { vis = new m3.Visor(palco, new m3.Modelo(c), { aoMudar: () => { if ($("#c3F")) momento(); } }); cap = capturarCena(palco, vis, () => "roletas-do-nox-" + atual.id); } else if (vis.M.coisa !== c || vis.M.nox) { vis.M.nox = false; vis.M.trocar(c, "objeto"); }
      if (calmo()) vis.giro = false; vis.medir(); mostrar("objeto"); $("#c3B").hidden = $("#c3L").hidden = false;
      $$("[data-v]", T).forEach(b => b.onclick = () => mostrar(b.dataset.v)); $$("[data-z]", T).forEach(b => b.onclick = () => vis.aproximar(+b.dataset.z)); $("#c3T").onclick = tocarR; $("#c3F").oninput = e => { vis.M.ir(e.target.value / 100); vis.desenhar(); momento(); }; $("#c3A").onclick = () => imergir("ra"); $("#c3V").onclick = () => imergir("rv");
    });
  }
  const abrir = c => {
    calar(); atual = c;
    $$(".cot-l [data-c]", el).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.c === c.id))); const T = $("#ctD");
    T.innerHTML = `<h2>${c.nome}</h2><div class="c3" id="c3" role="group" aria-label="Ver em 3D"><div id="c3P"><div class="c3-p">${desenho(c.id)}</div></div>
      <div class="c3-b" id="c3B" hidden><button type="button" class="btn" data-v="objeto" aria-pressed="true">Objeto</button><button type="button" class="btn" data-v="reacao" aria-pressed="false">Reação</button><button type="button" class="btn" data-z="0.8" aria-label="Afastar">−</button><button type="button" class="btn" data-z="1.25" aria-label="Aproximar">+</button></div>
      <div class="c3-r" id="c3R" hidden><button type="button" class="btn pri" id="c3T">Tocar</button><label><span>Antes</span><input type="range" id="c3F" min="0" max="100" value="0" aria-label="Momento da reação"><span>Depois</span></label></div>
      <p class="dica" id="c3D"></p><p class="linha"><span class="linha" id="c3L" hidden><button type="button" class="btn" id="c3A">Ver em RA</button><button type="button" class="btn" id="c3V">Ver em RV</button></span><button type="button" class="btn" id="c3O" aria-pressed="false">Ouvir</button></p></div><p>${c.texto}</p>${c.aviso ? `<p class="estado aviso"><b>Atenção.</b> ${c.aviso}</p>` : ""}<p class="cot-eq">${c.eq}</p><fieldset class="lab-f"><legend>Qual elemento se oxida?</legend><div class="cot-o">${c.opcoes.map((e, i) => `<button type="button" class="op" data-o="${i}">${e ? `${M_(nomeDe(e))} (${e})` : "Nenhum: os NOX não mudam"}</button>`).join("")}</div></fieldset><div id="ctR" role="status"></div>`;
    $$("[data-o]", T).forEach(b => b.onclick = () => {
      const v = c.opcoes[+b.dataset.o], ok = v === c.certa; $$("[data-o]", T).forEach(x => { x.disabled = true; if (c.opcoes[+x.dataset.o] === c.certa) x.classList.add("certa"); else if (x === b) x.classList.add("errada"); });
      $("#ctR").innerHTML = `<p class="estado ${ok ? "" : "erro"}"><b>${ok ? "Certo." : c.certa ? `Não. Quem se oxida é ${c.certa === "Ag" ? "a" : "o"} ${nomeDe(c.certa)}.` : "Não. Aqui ninguém se oxida."}</b></p>
        <div class="tab-x" tabindex="0" role="region" aria-label="NOX antes e depois"><table class="tab"><thead><tr><th scope="col">Elemento</th><th scope="col">NOX antes</th><th scope="col">NOX depois</th></tr></thead><tbody>${c.X.elementos.map(x => { const m = c.X.mudas.some(y => y.e === x.e); return `<tr class="${m ? "muda" : ""}"><th scope="row">${M_(nomeDe(x.e))}</th><td>${x.de.map(sinal).join(" e ")}</td><td>${x.para.map(sinal).join(" e ")}</td></tr>`; }).join("")}</tbody></table></div>
        <ul>${c.frases.map(f => `<li>${f}</li>`).join("")}${c.X.eletrons ? `<li>Pela equação, ${c.X.eletrons === 1 ? "passa 1 elétron" : `passam ${c.X.eletrons} elétrons`}.</li>` : ""}</ul><p class="linha">${vis ? `<button type="button" class="btn pri" id="ct3">${c.X.eletrons ? "Ver os elétrons em 3D" : "Ver a reação em 3D"}</button>` : ""}${ok ? "" : '<button type="button" class="btn" id="ctN">Tentar de novo</button>'}<a class="btn" href="#/aprender/4">Rever oxidação e redução</a></p>`;
      if (vis) { vis.M.nox = true; vis.M.ir(0); mostrar("reacao"); $("#ct3").onclick = () => { $("#c3").scrollIntoView({ block: "start", behavior: calmo() ? "auto" : "smooth" }); vis.M.ir(0); tocarR(); $("#c3T").focus({ preventScroll: true }); }; }
      if ($("#ctN")) $("#ctN").onclick = () => abrir(c); tocar(ok ? "certa" : "errada"); document.dispatchEvent(new CustomEvent("nox:reagir", { detail: ok }));
      if (ok && !P.achados.includes(c.id)) { P.achados.push(c.id); ctx.progresso.salvar(); marca(); if (MEUS.every(achou)) confete(40); }
    });
    ligar3D(c); T.focus({ preventScroll: true }); const y = T.getBoundingClientRect().top; if (matchMedia("(max-width:900px)").matches ? y > innerHeight * 0.5 || y < 60 : y < 0) T.scrollIntoView({ block: "start" });
  };
  $$(".cot-l [data-c]", el).forEach(b => b.onclick = () => abrir(COISAS.find(c => c.id === b.dataset.c))); marca(); const c0 = MEUS.find(c => c.id === coisa); if (c0) abrir(c0);
  return { desmontar(){ vivo = false; calar(); if (imersa && imersa.fechar) imersa.fechar(); if (cap) cap.remover(); if (vis) vis.destruir(); if (vit) vit.destruir(); } };
}
