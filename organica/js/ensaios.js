/* Testes das investigações e do Mundo real. Cada um: (el, b, C) → monta em el; C.fez(id) registra; C.fim recebe funções de limpeza. */
import { $, $$, esc, num, embaralhar } from "../../geometriamolecular/js/util.js";
import { FUNCOES, funcoes } from "./estrutura.js";
import { svg2D } from "./desenho2d.js";
import { props, estado, tempDe, SERIES, SOLUB } from "./propriedades.js";
import { linhas, T } from "./grafico.js";

const est2 = (m, op = {}) => svg2D(m.d2, { destaque: funcoes(m.d2).filter(f => f.f), maxEsc: 1.1, rotulo: `Estrutura: ${m.nome}`, ...op });

/* ---------- água e outro líquido ----------
   Modelo de rede: cada casa tem uma partícula de água ou do outro líquido. J = quanto custa, em unidades de kT, um par de vizinhos diferentes.
   J foi escolhido para que o resultado siga a solubilidade medida; não é calculado a partir da estrutura (a tela avisa). */
export const LIQUIDOS = {
  etanol: { J: 0, t: "Mistura em qualquer proporção. O –OH do etanol forma ligações de hidrogênio com a água." },
  acetona: { J: 0, t: "Mistura em qualquer proporção. A acetona não tem O–H, mas o oxigênio da carbonila recebe ligações de hidrogênio da água." },
  "butan-1-ol": { J: 0.65, t: "Mistura só em parte: cerca de 6,8 g em 100 mL de água. O –OH atrai a água, mas a cadeia de quatro carbonos atrapalha." },
  hexano: { J: 2, t: "Não se mistura: formam-se duas camadas. Entre hexano e água só há dispersão, e as moléculas de água se atraem muito mais entre si." }
};
const NX = 30, NY = 18;
export function rede(J, sorte = Math.random){
  const N = NX * NY, g = new Uint8Array(N), topo = Math.round(NY * 0.4) * NX; for (let i = 0; i < topo; i++) g[i] = 1; // o outro líquido, menos denso, começa em cima
  const viz = i => { const x = i % NX, r = []; if (x) r.push(i - 1); if (x < NX - 1) r.push(i + 1); if (i >= NX) r.push(i - NX); if (i < N - NX) r.push(i + NX); return r; }, V = Array.from({ length: N }, (_, i) => viz(i));
  const peso = J ? 0.2 : 0, difs = i => { let s = 0; for (const j of V[i]) if (g[j] !== g[i]) s++; return s; };
  return { g,
    agitar(){ for (let i = N - 1; i > 0; i--) { const j = Math.floor(sorte() * (i + 1)), t = g[i]; g[i] = g[j]; g[j] = t; } },
    andar(n){ while (n--) { const a = Math.floor(sorte() * N), b = Math.floor(sorte() * N); if (g[a] === g[b]) continue;
      const antes = difs(a) + difs(b), ya = (a / NX) | 0, yb = (b / NX) | 0, sobe = g[a] ? yb - ya : ya - yb; g[a] ^= 1; g[b] ^= 1;
      const dE = J * (difs(a) + difs(b) - antes) + peso * sobe; if (dE > 0 && sorte() >= Math.exp(-dE)) { g[a] ^= 1; g[b] ^= 1; } } },
    /* vizinhos diferentes, comparados com uma mistura ao acaso (100%) */
    contato(){ let d = 0, t = 0, f = 0; for (let i = 0; i < N; i++) { f += g[i]; for (const j of V[i]) { t++; if (g[j] !== g[i]) d++; } } f /= N; return Math.min(1, d / t / (2 * f * (1 - f))); } };
}
function mistura(el, b, C){
  let id = "etanol", R, rodando = 0, quadro = 0; const calmo = matchMedia("(prefers-reduced-motion:reduce)").matches, vistos = new Set();
  el.innerHTML = `<div class="ativ"><p><b>Escolha um líquido, agite com a água e espere.</b></p><div class="seg" role="group" aria-label="Líquido">${Object.keys(LIQUIDOS).map(k => `<button type="button" data-l="${k}">${esc(C.ctx.est(k).nome)}</button>`).join("")}</div>
    <div class="dois mist"><div><canvas width="600" height="360" role="img" aria-label="Recipiente com água e outro líquido"></canvas><div class="graf-leg"><span><i style="background:#3f7fd0"></i>Água</span><span><i style="background:#d98a1f"></i><span data-n></span></span></div></div><div><div data-e class="d2-cx"></div><p class="linha"><button type="button" class="btn pri" data-ag>Agitar</button></p><div data-r role="status"></div></div></div>
    <p class="dica">Modelo simplificado: cada bolinha representa muitas moléculas, e a atração entre elas foi ajustada para acompanhar a solubilidade medida. Ele mostra o resultado, não prevê o valor.</p></div>`;
  const cv = $("canvas", el), cx = cv.getContext("2d"), d = cv.width / NX;
  const pinta = () => { cx.fillStyle = "#f4f7f9"; cx.fillRect(0, 0, cv.width, cv.height); for (let i = 0; i < NX * NY; i++) { cx.fillStyle = R.g[i] ? "#d98a1f" : "#3f7fd0"; cx.beginPath(); cx.arc((i % NX + 0.5) * d, (((i / NX) | 0) + 0.5) * d, d * 0.44, 0, 7); cx.fill(); } };
  const parar = () => { cancelAnimationFrame(rodando); rodando = 0; };
  const fim = () => { parar(); const L = LIQUIDOS[id], p = Math.round(R.contato() * 100), s = p > 85 ? "Misturou por completo." : p > 14 ? "Misturou só em parte: cada camada ficou com um pouco do outro líquido." : "Separou-se em camadas."; cv.setAttribute("aria-label", `Água e ${C.ctx.est(id).nome}. ${s}`);
    $("[data-r]", el).innerHTML = `<div class="estado neutro"><b>${s}</b> Contatos entre moléculas diferentes: ${p}% do que haveria numa mistura ao acaso.</div><p>${L.t}</p>`; $("[data-ag]", el).disabled = false; vistos.add(id); if (vistos.size >= 2) C.fez("mistura"); };
  const passo = () => { if (C.morto || !el.isConnected) return; R.andar(1400); pinta(); if (++quadro < 190) rodando = requestAnimationFrame(passo); else fim(); };
  const trocar = k => { parar(); id = k; R = rede(LIQUIDOS[k].J); $$("[data-l]", el).forEach(x => x.setAttribute("aria-pressed", String(x.dataset.l === k))); const m = C.ctx.est(k); $("[data-n]", el).textContent = m.nome; $("[data-e]", el).innerHTML = est2(m, { modo: "condensada", maxEsc: 1.4 }); $("[data-r]", el).innerHTML = `<p class="dica">Antes de agitar, o líquido menos denso fica em cima.</p>`; $("[data-ag]", el).disabled = false; cv.setAttribute("aria-label", `Água embaixo e ${m.nome} em cima, antes de agitar`); pinta(); };
  $$("[data-l]", el).forEach(x => x.onclick = () => trocar(x.dataset.l));
  $("[data-ag]", el).onclick = e => { e.target.disabled = true; $("[data-r]", el).innerHTML = `<p class="dica">Observando…</p>`; R.agitar(); quadro = 0; if (calmo) { R.andar(1400 * 190); pinta(); fim(); } else passo(); };
  C.fim.push(parar); trocar(id);
}
/* solubilidade dos álcoois conforme a cadeia cresce */
function solub(el){
  const L = SOLUB.map((x, i) => [x[0], x[1], i + 1]).filter(x => x[0]);
  el.innerHTML = `<div class="rola"><table class="tab solub"><thead><tr><th scope="col">Álcool</th><th scope="col">Carbonos</th><th scope="col">Quanto se dissolve em 100 mL de água, a 25 °C</th></tr></thead><tbody>${L.map(([n, v, c]) => `<tr><th scope="row">${n}</th><td>${c}</td><td>${v === null ? `<span class="sol-b"><i style="width:100%"></i></span> mistura em qualquer proporção` : `<span class="sol-b"><i style="width:${Math.max(1, v * 5)}%"></i></span> ${num(v, v < 1 ? (v < 0.1 ? 3 : 2) : 1)} g`}</td></tr>`).join("")}</tbody></table></div><p class="dica">A barra cheia corresponde a 20 g ou mais. Valores arredondados. Fonte: PubChem.</p>`;
}

/* ---------- um grupo ou um isômero por vez: cada teste acrescenta uma linha ---------- */
function testar(el, b, C){
  const L = b.l.map(id => C.ctx.est(id)), pe = L.map(m => tempDe(m, "pe")), min = Math.min(0, ...pe), amp = Math.max(...pe) - min, feitos = [];
  el.innerHTML = `<div class="ativ"><p><b>${b.p}</b></p><div class="ops est">${L.map((m, i) => `<button type="button" class="op" data-i="${i}" aria-pressed="false">${est2(m)}<span>${esc(m.nome)}</span></button>`).join("")}</div><div data-r aria-live="polite"><p class="dica">A tabela aparece quando você testar a primeira.</p></div></div>`;
  $$("[data-i]", el).forEach(x => x.onclick = () => {
    const i = +x.dataset.i; if (feitos.includes(i)) return; feitos.push(i); x.setAttribute("aria-pressed", "true");
    $("[data-r]", el).innerHTML = `<div class="rola"><table class="tab"><thead><tr><th scope="col">Molécula</th><th scope="col">Massa</th><th scope="col">Forças entre as moléculas</th>${b.pf ? `<th scope="col">Fusão</th>` : ""}<th scope="col">Ebulição</th></tr></thead><tbody>${feitos.slice().sort((p, q) => pe[p] - pe[q]).map(k => { const m = L[k], z = -min / amp * 100, w = pe[k] / amp * 100; return `<tr><th scope="row">${esc(m.nome)}</th><td>${num(m.massa, 0)} g/mol</td><td>${props(m).forcas}</td>${b.pf ? `<td>${T(tempDe(m, "pf"))}</td>` : ""}<td><span class="sol-b"><i style="left:${w < 0 ? z + w : z}%;width:${Math.max(1, Math.abs(w))}%"></i></span> <b>${T(pe[k])}</b></td></tr>`; }).join("")}</tbody></table></div><p class="dica">${feitos.length < L.length ? `${feitos.length} de ${L.length} testadas. A tabela fica em ordem de ebulição.` : "Todas testadas, em ordem de ebulição. Valores a 1 atm, arredondados. Fonte: PubChem."}</p>`;
    if (feitos.length === L.length) C.fez("testar");
  });
}

/* ---------- séries à escolha ---------- */
function series(el, b, C){
  const sel = new Set(b.l.slice(0, 1));
  el.innerHTML = `<div class="ativ"><p><b>${b.p}</b></p><div class="linha" role="group" aria-label="Famílias no gráfico">${b.l.map(k => `<label class="tg"><input type="checkbox" value="${k}" ${sel.has(k) ? "checked" : ""}> ${SERIES[k].nome}</label>`).join("")}</div><div data-g></div></div>`;
  const ver = () => { const l = b.l.filter(k => sel.has(k)); if (l.length) linhas($("[data-g]", el), l, { agua: false }); else $("[data-g]", el).innerHTML = `<p class="dica">Marque pelo menos uma família.</p>`; };
  $$("input", el).forEach(x => x.onchange = () => { x.checked ? sel.add(x.value) : sel.delete(x.value); ver(); if (sel.size > 1) C.fez("series"); }); ver();
}

/* ---------- régua de temperatura: estado de cada substância ---------- */
function regua(el, b, C){
  const L = b.l.map(id => C.ctx.est(id)).map(m => ({ m, pf: tempDe(m, "pf"), pe: tempDe(m, "pe") })).sort((x, y) => x.pe - y.pe), A = -150, Z = 300, X = v => (Math.max(A, Math.min(Z, v)) - A) / (Z - A) * 100; let t = 25;
  el.innerHTML = `<div class="ativ"><label class="campo rg-c">Temperatura<input type="range" min="${A}" max="${Z}" step="5" value="25"></label><p class="linha"><output class="rg-t"></output>${[-20, 25, 37, 100].map(v => `<button type="button" class="btn peq" data-v="${v}">${T(v)}</button>`).join("")}</p>
    <div class="graf-leg"><span><i class="e-solido"></i>Sólido</span><span><i class="e-liquido"></i>Líquido</span><span><i class="e-gasoso"></i>Gasoso</span></div>
    <ul class="regua">${L.map(({ m, pf, pe }) => `<li><span>${esc(m.nome)}<small>${num(m.massa, 0)} g/mol · ferve a ${T(pe)}</small></span><div aria-hidden="true"><i class="e-solido" style="left:0;width:${X(pf)}%"></i><i class="e-liquido" style="left:${X(pf)}%;width:${X(pe) - X(pf)}%"></i><i class="e-gasoso" style="left:${X(pe)}%;right:0"></i><em></em></div><b></b></li>`).join("")}</ul><p class="dica">Estados a 1 atm, pelas temperaturas de fusão e ebulição (PubChem, arredondadas).</p></div>`;
  const r = $("input", el), ver = () => { $(".rg-t", el).textContent = T(t); r.value = t; r.setAttribute("aria-valuetext", T(t)); $$(".regua li", el).forEach((li, i) => { $("em", li).style.left = X(t) + "%"; $("b", li).textContent = estado(L[i].pf, L[i].pe, t); }); };
  r.oninput = () => { t = +r.value; ver(); C.fez("regua"); }; $$("[data-v]", el).forEach(x => x.onclick = () => { t = +x.dataset.v; ver(); C.fez("regua"); }); ver();
}

/* ---------- leitura de rótulo (produto fictício): qual função há em cada ingrediente? ---------- */
function rotulo(el, b, C){
  let k = 0; const ja = {}, I = b.l.map(([nome, papel, id]) => ({ nome, papel, m: C.ctx.est(id) }));
  el.innerHTML = `<div class="ativ"><div class="dois"><div class="rot"><p class="rot-t">Produto inventado para esta atividade</p><h4>${b.nome}</h4><p>${b.desc}</p><p class="rot-i"><b>Ingredientes:</b> ${b.antes ? b.antes + ", " : ""}${I.map((x, i) => `<button type="button" data-k="${i}">${x.nome}</button>`).join(" ")}</p></div><div data-r></div></div></div>`;
  const ver = () => {
    const x = I[k], fs = [...new Set(funcoes(x.m.d2).map(f => f.f).filter(Boolean))], outras = embaralhar(["alcool", "acido", "ester", "aldeido", "cetona", "fenol", "amida", "amina", "eter"].filter(f => !fs.includes(f))).slice(0, Math.max(2, 5 - fs.length)), ops = ja[k] ? ja[k].ops : embaralhar([...fs, ...outras]), sel = new Set();
    $$("[data-k]", el).forEach((y, i) => { y.setAttribute("aria-pressed", String(i === k)); y.classList.toggle("feito", !!ja[i]); });
    const resp = () => `<div class="estado ${ja[k].ok ? "" : "erro"}"><b>${ja[k].ok ? "Certo." : "Ainda não."}</b> ${esc(x.m.nome)} tem ${fs.map(f => FUNCOES[f].nome.toLowerCase()).join(" e ")}.</div><p><b>Para que está no produto:</b> ${x.papel}.</p>${Object.keys(ja).length === I.length ? `<p class="estado">Você leu o rótulo inteiro: ${Object.values(ja).filter(j => j.ok).length} de ${I.length} na primeira tentativa.</p>` : `<button type="button" class="btn peq pri" data-s>Próximo ingrediente</button>`}`;
    $("[data-r]", el).innerHTML = `<div class="d2-cx">${svg2D(x.m.d2, { maxEsc: 1.4, destaque: ja[k] ? funcoes(x.m.d2).filter(f => f.f) : [], rotulo: `Estrutura: ${x.m.nome}` })}</div><p><b>${esc(x.m.nome)}</b> (${x.m.formula}). Marque ${fs.length > 1 ? `as ${fs.length} funções` : "a função"} que você vê.</p><div class="linha" role="group" aria-label="Funções">${ops.map(f => `<label class="tg"><input type="checkbox" value="${f}" ${ja[k] ? "disabled" : ""} ${ja[k] && fs.includes(f) ? "checked" : ""}> ${FUNCOES[f].nome}</label>`).join("")}</div><div data-x role="status">${ja[k] ? resp() : `<button type="button" class="btn peq" data-c disabled>Conferir</button>`}</div>`;
    const liga = () => { const s = $("[data-s]", el); if (s) s.onclick = () => { k = I.findIndex((_, i) => !ja[i]); ver(); $(`[data-k="${k}"]`, el).focus(); }; }; liga();
    $$("input", el).forEach(c => c.onchange = () => { c.checked ? sel.add(c.value) : sel.delete(c.value); $("[data-c]", el).disabled = !sel.size; });
    const c = $("[data-c]", el); if (c) c.onclick = () => { ja[k] = { ok: sel.size === fs.length && fs.every(f => sel.has(f)), ops }; ver(); if (Object.keys(ja).length === I.length) C.fez("rotulo"); };
  };
  $$("[data-k]", el).forEach(x => x.onclick = () => { k = +x.dataset.k; ver(); }); ver();
}

/* ---------- teste da proveta: álcool na gasolina ---------- */
function proveta(el, b, C){
  let a = 27, feito = false;
  el.innerHTML = `<div class="ativ"><p><b>Teste da proveta.</b> São 50 mL de gasolina e 50 mL de água com sal. Escolha quanto álcool há na gasolina, agite e leia a altura da camada de baixo.</p><label class="campo rg-c"><span>Etanol na gasolina: <b data-v></b></span><input type="range" min="0" max="60" step="1" value="${a}"></label><p class="linha"><button type="button" class="btn pri" data-ag>Agitar e esperar</button></p><div class="prov"><svg viewBox="0 0 260 250" role="img"></svg><div data-r role="status"></div></div></div>`;
  const ver = () => {
    const al = a / 2, aq = feito ? 50 + al : 50, Y = v => 232 - v * 2.1; $("[data-v]", el).textContent = `${a}%`;
    $("svg", el).setAttribute("aria-label", `Proveta com ${num(aq, 1)} mL de fase aquosa embaixo e ${num(100 - aq, 1)} mL de gasolina em cima`);
    $("svg", el).innerHTML = `<rect x="70" y="${Y(aq)}" width="70" height="${aq * 2.1}" fill="#a9cdf0"/><rect x="70" y="${Y(100)}" width="70" height="${(100 - aq) * 2.1}" fill="#f0c65a"/><path d="M70 8V232H140V8" fill="none" stroke="#4a545c" stroke-width="2.5"/>${[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map(v => `<path d="M140 ${Y(v)}h${v % 50 ? 6 : 11}" stroke="#4a545c"/>${v % 20 ? "" : `<text x="156" y="${Y(v) + 4}" font-size="12">${v}</text>`}`).join("")}<path d="M62 ${Y(aq)}H146" stroke="#a3231d" stroke-width="2"/><text x="56" y="${Y(aq) + 4}" text-anchor="end" font-size="13" font-weight="700" fill="#a3231d">${num(aq, 1)} mL</text><text x="186" y="${Y(25)}" font-size="12">água${feito && a ? " +" : ""}</text>${feito && a ? `<text x="186" y="${Y(25) + 15}" font-size="12">etanol</text>` : ""}<text x="186" y="${Y(84)}" font-size="12">gasolina</text>`;
    $("[data-r]", el).innerHTML = feito ? `<div class="estado neutro"><b>A fase aquosa foi de 50 para ${num(aq, 1)} mL.</b> Os ${num(al, 1)} mL a mais são etanol: ${num(al, 1)} ÷ 50 = ${a}% da gasolina.</div><p>O etanol passa para a água porque forma ligações de hidrogênio com ela. Os hidrocarbonetos ficam em cima, porque são apolares e menos densos.</p>` : `<p class="dica">Antes de agitar, o etanol ainda está na camada de gasolina.</p>`;
  };
  $("input", el).oninput = e => { a = +e.target.value; feito = false; ver(); }; $("[data-ag]", el).onclick = () => { feito = true; ver(); C.fez("proveta"); }; ver();
  el.querySelector(".ativ").insertAdjacentHTML("beforeend", `<p class="dica">Cálculo simplificado: na prática, os volumes não se somam exatamente. O método oficial da ANP corrige essa diferença.</p>`);
}

export const ENSAIOS = { mistura, solub, testar, series, regua, rotulo, proveta };
