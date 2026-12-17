/* Atividades interativas das unidades. Cada uma: (el, b, C) → monta em el; C.fez(id) registra a conclusão; C.fim recebe funções de limpeza. */
import { $, $$, esc, num, embaralhar } from "../../geometriamolecular/js/util.js";
import { FUNCOES, preparar, sobreAtomo, cadeia, plural, formula } from "./estrutura.js";
import { svg2D, pecas, limites, ESTILO_LIG, ESTILO_TXT, U } from "./desenho2d.js";
import { nomear } from "./nomenclatura.js";
import { suporta3D, controles, ligarControles, explicador } from "./molecula.js";

export const retorno = (ok, t) => `<div class="estado ${ok ? "" : "erro"}"><b>${ok ? "Certo." : "Ainda não."}</b> ${t}</div>`;
const maius = s => s[0].toUpperCase() + s.slice(1);

/* estrutura com átomos tocáveis. aoTocar(i); marcas: {i: cor} */
export function tocavel(el, m, { modo = "linha", rotulo = descAtomo, marcas = {}, quais = () => true, destaque = [], aoTocar }){
  const p = pecas(m, { modo, destaque }), v = limites(m, 34), G = preparar(m);
  el.innerHTML = `<svg class="d2 tocavel" viewBox="${v.map(x => x.toFixed(1)).join(" ")}" style="max-width:${Math.round(Math.max(v[2] * 1.7, 260))}px" role="group" aria-label="Estrutura com átomos que podem ser tocados">${p.fundo}${Object.entries(marcas).map(([i, c]) => `<circle cx="${m.atomos[i].x * U}" cy="${m.atomos[i].y * U}" r="15" fill="${c}" opacity=".35"/>`).join("")}<g ${ESTILO_LIG}>${p.ligacoes}</g><g ${ESTILO_TXT}>${p.atomos}</g>${m.atomos.map((a, i) => quais(i, G) ? `<circle class="alvo" data-i="${i}" cx="${a.x * U}" cy="${a.y * U}" r="17" tabindex="0" role="button" aria-label="${esc(rotulo(i, G))}"/>` : "").join("")}</svg>`;
  $$("[data-i]", el).forEach(c => { const f = () => aoTocar(+c.dataset.i); c.onclick = f; c.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); f(); } }; });
}
export const descAtomo = (i, G) => `${{ C: "Carbono", O: "Oxigênio", N: "Nitrogênio", S: "Enxofre", H: "Hidrogênio" }[G.el[i]]} ${i + 1}, ${plural(G.h[i], "hidrogênio")}, ligado a ${plural(G.pes[i].length, "átomo")}`;

/* visor 3D dentro de um bloco; devolve o visor ou null */
export async function visor3D(caixa, m, C, { explica = true, comControles = true } = {}){
  if (!suporta3D()) { caixa.innerHTML = `<div class="visor sem3d"><p>Este navegador não mostra 3D. A estrutura plana e o texto trazem a mesma informação.</p></div>`; return null; }
  const mv = await import("./visor.js"); if (C.morto || !caixa.isConnected) return null;
  caixa.innerHTML = `<div class="palco"><div class="visor baixo"></div></div>${comControles ? controles() : ""}`;
  const v = new mv.Visor($(".visor", caixa)); C.fim.push(() => v.destruir());
  v.mostrar(C.ctx.modelo(m)); v.enquadrar();
  if (comControles) ligarControles(caixa, v); if (explica) explicador($(".palco", caixa), v, mv.angulosDe);
  /* em todo 3D: foto e gravação (como no resto do GEPTEC, para o administrador) e o atalho para RA e RV da molécula que está no visor */
  const cap = mv.capturarVisor($(".palco", caixa), v, () => `organica-${v.mol ? v.mol.id : m.id}-3d`); if (cap) C.fim.push(() => cap.remover());
  caixa.insertAdjacentHTML("beforeend", `<p class="linha ir-x"><button type="button" class="btn peq" data-ir="ra">Ver em RA</button><button type="button" class="btn peq" data-ir="rv">Ver em RV</button></p>`);
  $$("[data-ir]", caixa).forEach(b => b.onclick = () => { const id = v.mol && v.mol.id; if (id) location.hash = `#/${b.dataset.ir}/${id}`; });
  return v;
}
/* sequência de itens: passo(i, pronto) desenha o item i; pronto(html) mostra o botão para seguir */
function sequencia(el, C, n, chave, fim, passo){
  let k = 0;
  const ir = () => passo(k, r => { r.insertAdjacentHTML("beforeend", `<button type="button" class="btn peq pri" data-s>${k < n - 1 ? "Próximo" : "Concluir"}</button>`); const b = $("[data-s]", r); b.focus(); b.onclick = () => { if (++k < n) ir(); else { el.innerHTML = `<div class="ativ">${retorno(true, fim)}<button type="button" class="btn peq" data-de-novo>Fazer de novo</button></div>`; $("[data-de-novo]", el).onclick = () => { k = 0; ir(); }; C.fez(chave); } }; });
  ir();
}

/* ---------- quatro ligações do carbono ---------- */
const PECAS = [["–H", 1, "H"], ["–CH₃", 1, "C"], ["–OH", 1, "O"], ["–NH₂", 1, "N"], ["=O", 2, "O"], ["=CH₂", 2, "C"], ["≡N", 3, "N"], ["≡CH", 3, "C"]];
function valencia(el, b, C){
  let usadas = []; const feitas = new Set(), soma = () => usadas.reduce((s, k) => s + PECAS[k][1], 0);
  el.innerHTML = `<div class="ativ"><p>Arraste ou toque nas peças para ligar grupos ao carbono até somar <b>quatro ligações</b>. Monte três moléculas diferentes.</p><div class="pecas" role="group" aria-label="Peças">${PECAS.map((p, k) => `<button type="button" class="ferr" draggable="true" data-k="${k}" aria-label="Ligar ${p[0]}, vale ${plural(p[1], "ligação", "ligações")}">${p[0]}</button>`).join("")}</div>
    <div class="lousinha"></div><div role="status" data-t></div><p class="linha"><button type="button" class="btn peq" data-v>Tirar a última</button><button type="button" class="btn peq" data-limpar>Recomeçar</button></p><ul class="feitas"></ul></div>`;
  const L = $(".lousinha", el), st = $("[data-t]", el);
  const mol = () => { const m = { atomos: [{ el: "C", x: 0, y: 0 }], ligacoes: [] }, n = usadas.length; usadas.forEach((k, i) => { const a = n === 1 ? 0 : n === 2 ? i * Math.PI : n === 3 ? -Math.PI / 2 + i * 2 * Math.PI / 3 : i * Math.PI / 2; m.atomos.push({ el: PECAS[k][2], x: Math.cos(a) * 1.35, y: Math.sin(a) * 1.35 }); m.ligacoes.push({ a: 0, b: i + 1, ordem: PECAS[k][1] }); }); return m; };
  const des = () => {
    const s = soma(), m = mol(), p = pecas(m, { modo: "condensada" }), falta = 4 - s;
    // o carbono central aparece sem os H automáticos, para o estudante ver as ligações que faltam
    const at = p.atomos.replace(/<g class="d2-at"[\s\S]*?<\/g>/, () => `<g class="d2-at" fill="#1b2126"><circle r="11" fill="#fff"/><text x="0" y="6" text-anchor="middle">C</text></g>`);
    L.innerHTML = `<svg viewBox="-130 -90 260 180" role="img" aria-label="Carbono com ${plural(s, "ligação", "ligações")}"><g ${ESTILO_LIG}>${p.ligacoes}</g><g ${ESTILO_TXT}>${at}</g></svg>`;
    if (falta) { st.innerHTML = `<p class="dica">O carbono tem ${s} de 4 ligações. ${s ? (falta === 1 ? "Falta 1." : `Faltam ${falta}.`) : "Uma dupla vale 2 e uma tripla vale 3."}</p>`; return; }
    const f = formula(m), ch = usadas.slice().sort().join(), nova = !feitas.has(ch), n = nomear(m), nome = n.ok ? ` · ${esc(n.nome)}` : ""; feitas.add(ch);
    st.innerHTML = retorno(true, `Quatro ligações: ${f}${nome}.${nova ? "" : " Esta você já tinha montado."} ${feitas.size >= 3 ? "Todas somam quatro, de jeitos diferentes: é a tetravalência do carbono." : "Recomece e tente outra combinação."}`);
    if (nova) $(".feitas", el).insertAdjacentHTML("beforeend", `<li>${f}${nome}</li>`); if (feitas.size >= 3) C.fez("valencia");
  };
  const por = k => { if (soma() === 4) { st.innerHTML = `<p class="dica">Este carbono já está completo. Recomece para montar outro.</p>`; return; } if (soma() + PECAS[k][1] > 4) { st.innerHTML = retorno(false, `Com ${PECAS[k][0]} o carbono ficaria com ${soma() + PECAS[k][1]} ligações. Ele só faz quatro.`); return; } usadas.push(k); des(); };
  $$("[data-k]", el).forEach(x => { x.onclick = () => por(+x.dataset.k); x.ondragstart = e => e.dataTransfer.setData("text/plain", "p" + x.dataset.k); });
  L.ondragover = e => { e.preventDefault(); L.classList.add("sobre"); }; L.ondragleave = () => L.classList.remove("sobre"); L.ondrop = e => { e.preventDefault(); L.classList.remove("sobre"); const t = e.dataTransfer.getData("text/plain"); if (/^p\d$/.test(t)) por(+t[1]); };
  $("[data-v]", el).onclick = () => { usadas.pop(); des(); }; $("[data-limpar]", el).onclick = () => { usadas = []; des(); }; des();
}

/* ---------- simples, dupla e tripla ---------- */
const LIG = { etano: ["Simples", "sp³", "tetraédrica", "109,5°", "1 sigma (σ)", 1], eteno: ["Dupla", "sp²", "trigonal plana", "120°", "1 sigma (σ) e 1 pi (π)", 2], etino: ["Tripla", "sp", "linear", "180°", "1 sigma (σ) e 2 pi (π)", 3] };
function ligacoes(el, b, C){
  let k = "etano", d = 100, visor = null; const vistos = new Set();
  el.innerHTML = `<div class="ativ"><div class="seg" role="group" aria-label="Tipo de ligação entre os carbonos">${Object.entries(LIG).map(([id, l]) => `<button type="button" data-k="${id}">${l[0]}</button>`).join("")}</div><div class="dois"><div data-3d></div><div><dl class="dados"></dl><div class="orb"></div><label class="campo">Aproxime os dois carbonos<input type="range" min="0" max="100" value="100" data-d></label><p class="dica" data-t role="status"></p></div></div></div>`;
  const orb = () => { // desenho esquemático: sigma no eixo, pi acima e abaixo
    const n = LIG[k][5], dx = 118 - d * 0.5, A = [150 - dx, 80], B = [150 + dx, 80], junto = d > 92, lob = (x, y, rx, ry, c) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" opacity=".4"/>`;
    let s = junto ? lob(150, 80, dx - 8, 15, "#4a545c") : lob(A[0] + 28, 80, 27, 14, "#4a545c") + lob(B[0] - 28, 80, 27, 14, "#4a545c");
    if (n > 1) s += junto ? lob(150, 42, dx + 6, 13, "#2553c4") + lob(150, 118, dx + 6, 13, "#2553c4") : [A, B].map(p => lob(p[0], 46, 12, 24, "#2553c4") + lob(p[0], 114, 12, 24, "#2553c4")).join("");
    if (n > 2) s += junto ? lob(150, 68, dx + 14, 8, "#b58600") + lob(150, 92, dx + 14, 8, "#b58600") : [A, B].map(p => lob(p[0] - 10, 68, 17, 8, "#b58600") + lob(p[0] + 10, 92, 17, 8, "#b58600")).join("");
    $(".orb", el).innerHTML = `<svg viewBox="0 0 300 160" role="img" aria-label="Esquema dos orbitais da ligação ${LIG[k][0].toLowerCase()}">${s}${[A, B].map(p => `<circle cx="${p[0]}" cy="80" r="12" fill="#3c444b"/><text x="${p[0]}" y="85" text-anchor="middle" fill="#fff" font-size="13" font-weight="700">C</text>`).join("")}<text x="8" y="154" font-size="12" fill="#4a545c">cinza: σ${n > 1 ? " · azul: π" : ""}${n > 2 ? " · amarelo: segunda π" : ""}</text></svg>`;
    $("[data-t]", el).textContent = !junto ? "Os orbitais ainda não se sobrepõem: não há ligação." : n === 1 ? "Os orbitais se encontram de frente, no eixo entre os carbonos: ligação sigma. As pontas podem girar." : `Além da sigma, os orbitais p se encontram de lado, fora do eixo: ${n === 2 ? "uma ligação pi" : "duas ligações pi"}. Girar romperia a pi, por isso a ligação não gira livremente.`;
  };
  const des = () => {
    const l = LIG[k], m = C.ctx.est(k), c = m.d3.atomos, i = m.d3.ligacoes.find(x => c[x.a].el === "C" && c[x.b].el === "C"), L = Math.hypot(...c[i.a].pos.map((v, j) => v - c[i.b].pos[j]));
    $$("[data-k]", el).forEach(x => x.setAttribute("aria-pressed", String(x.dataset.k === k)));
    $("dl", el).innerHTML = [["Exemplo", `${m.iupac}, ${m.cond}`], ["Hibridização", l[1]], ["Geometria", l[2]], ["Ângulo ideal", l[3]], ["Ligações", l[4]], ["C–C no modelo", num(L, 2) + " Å"]].map(x => `<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join("");
    orb(); if (visor) { visor.mostrar(C.ctx.modelo(m)); visor.enquadrar(); } vistos.add(k); if (vistos.size === 3) C.fez("ligacoes");
  };
  $$("[data-k]", el).forEach(x => x.onclick = () => { k = x.dataset.k; des(); }); $("[data-d]", el).oninput = e => { d = +e.target.value; orb(); };
  des(); visor3D($("[data-3d]", el), C.ctx.est(k), C).then(v => { visor = v; if (v && k !== "etano") des(); });
}

/* ---------- classificar carbonos ---------- */
function carbonos(el, b, C){
  const F = embaralhar([["metilbutano", "primário"], ["metilbutano", "terciário"], ["isoctano", "quaternário"], ["isoctano", "secundário"], ["metilpropan-2-ol", "terciário"], ["tolueno", "primário"]]);
  sequencia(el, C, F.length, "carbonos", "Você classificou todos. Só contam os vizinhos de carbono: hidrogênio e oxigênio não entram.", (k, pronto) => {
    const [id, cl] = F[k], m = C.ctx.est(id).d2; let feito = false;
    el.innerHTML = `<div class="ativ"><p><b>${k + 1} de ${F.length}.</b> Toque em um carbono <b>${cl}</b>.</p><div data-m></div><div role="status" data-r></div></div>`;
    tocavel($("[data-m]", el), m, { quais: (i, G) => G.el[i] === "C", aoTocar: i => {
      if (feito) return; const a = sobreAtomo(m, i), ok = a.classe === cl, n = preparar(m).pes[i].filter(x => m.atomos[x.j].el === "C").length, r = $("[data-r]", el);
      r.innerHTML = retorno(ok, `Este carbono está ligado a ${plural(n, "outro carbono", "outros carbonos")}: é ${a.classe}.`); if (ok) { feito = true; pronto(r); }
    } });
  });
}

/* ---------- classificar cadeias ---------- */
const OPC = [["Forma", ["aberta", "fechada", "mista (anel e parte aberta)"]], ["Disposição", ["normal", "ramificada"]], ["Ligações entre carbonos", ["saturada", "insaturada", "aromática"]], ["Átomos da cadeia", ["homogênea", "heterogênea"]]];
const curto = s => s.replace(/ \(.*/, "");
function cadeias(el, b, C){
  const F = ["metilbutano", "but-2-eno", "eter-dietilico", "cicloexano", "isopreno", "tolueno", "acido-butanoico"];
  sequencia(el, C, F.length, "cadeias", "Você classificou todas as cadeias.", (k, pronto) => {
    const m = C.ctx.est(F[k]), certo = cadeia(m.d2), aberta = certo[0] === "aberta", G = OPC.filter((_, i) => i !== 1 || aberta), E = {};
    el.innerHTML = `<div class="ativ"><p><b>${k + 1} de ${F.length}.</b> Classifique a cadeia. ${aberta ? "" : "Com anel, a divisão entre normal e ramificada não se aplica."}</p><div class="d2-cx">${svg2D(m.d2, { rotulo: `Cadeia de ${m.iupac}`, maxEsc: 1.5 })}</div>${G.map(([t, o], g) => `<div class="crit-l"><span>${t}</span><div class="seg" role="group" aria-label="${t}">${o.map(x => `<button type="button" data-g="${g}" data-v="${x}" aria-pressed="false">${maius(curto(x))}</button>`).join("")}</div></div>`).join("")}<p class="linha"><button type="button" class="btn peq pri" data-c disabled>Conferir</button></p><div role="status" data-r></div></div>`;
    const bt = $("[data-c]", el);
    $$("[data-g]", el).forEach(x => x.onclick = () => { E[x.dataset.g] = x.dataset.v; $$(`[data-g="${x.dataset.g}"]`, el).forEach(y => y.setAttribute("aria-pressed", String(y === x))); bt.disabled = Object.keys(E).length < G.length; });
    bt.onclick = () => {
      const er = Object.values(E).filter(v => !certo.includes(v)), ok = !er.length, r = $("[data-r]", el);
      r.innerHTML = retorno(ok, ok ? `${maius(m.iupac)}: cadeia ${certo.map(curto).join(", ")}.` : `Reveja: ${er.map(curto).join(", ")}. ${er.some(v => /gênea/.test(v)) ? "Só é heterogênea se houver O, N ou S entre dois carbonos. " : ""}${er.some(v => /satur|arom/.test(v)) ? "Observe só as ligações entre carbonos: a dupla de C=O não conta. " : ""}${er.some(v => /normal|ramif/.test(v)) ? "Conte as pontas da cadeia: a normal tem só duas." : ""}`);
      if (ok) { bt.disabled = true; pronto(r); }
    };
  });
}

/* ---------- hidrogênios escondidos no bastão ---------- */
function hidrogenios(el, b, C){
  const F = [["pentano", "ponta"], ["metilbutano", "ramo"], ["but-2-eno", "dupla"], ["dimetilpropano", "centro"], ["benzeno", "dupla"], ["but-1-ino", "tripla"]];
  const achar = (m, t) => { const G = preparar(m), L = [...Array(G.n).keys()].filter(i => G.el[i] === "C"); return L.find(i => t === "ponta" ? G.pes[i].length === 1 : t === "ramo" ? G.pes[i].length === 3 : t === "centro" ? G.pes[i].length === 4 : t === "dupla" ? G.pes[i].length === 2 && G.soma[i] === 3 : G.pes[i].length === 2 && G.soma[i] === 4); };
  sequencia(el, C, F.length, "hidrogenios", "Você já lê a fórmula em bastão: cada ponta e cada dobra é um carbono, e os hidrogênios completam quatro ligações.", (k, pronto) => {
    const m = C.ctx.est(F[k][0]), i = achar(m.d2, F[k][1]), G = preparar(m.d2), h = G.h[i];
    el.innerHTML = `<div class="ativ"><p><b>${k + 1} de ${F.length}.</b> Quantos hidrogênios tem o carbono marcado em verde?</p><div data-m class="d2-cx"></div><div class="seg" role="group" aria-label="Número de hidrogênios">${[0, 1, 2, 3].map(n => `<button type="button" data-n="${n}">${n}</button>`).join("")}</div><div role="status" data-r></div></div>`;
    tocavel($("[data-m]", el), m.d2, { marcas: { [i]: "#0b9c72" }, quais: () => false });
    const s = $("[data-m] svg", el); s.setAttribute("role", "img"); s.setAttribute("aria-label", `${m.iupac}. No desenho, o carbono marcado faz ${plural(G.soma[i], "ligação", "ligações")}.`);
    $$("[data-n]", el).forEach(x => x.onclick = () => { const ok = +x.dataset.n === h, r = $("[data-r]", el); $$("[data-n]", el).forEach(y => { y.setAttribute("aria-pressed", String(y === x)); if (ok) y.disabled = true; });
      r.innerHTML = retorno(ok, `O carbono marcado mostra ${plural(G.soma[i], "ligação", "ligações")} no desenho${G.soma[i] > G.pes[i].length ? " (a dupla vale 2 e a tripla, 3)" : ""}. ${ok ? `Para chegar a 4, ${h === 1 ? "há 1 hidrogênio" : h ? `há ${h} hidrogênios` : "não falta nenhuma"}.` : "Quantas faltam para chegar a 4?"}`); if (ok) pronto(r); });
  });
}

/* ---------- montar o nome: prefixo + infixo + sufixo ---------- */
const PRE = ["met", "et", "prop", "but", "pent", "hex"], INF = ["an", "en", "in"], SUF = ["o", "ol", "al", "ona", "oico", "amina"];
function montarNome(el, b, C){
  const F = ["propano", "etanol", "eteno", "acetona", "acido-butanoico", "propanal", "etilamina"];
  sequencia(el, C, F.length, "montarNome", "Você montou todos os nomes com as três partes: prefixo, infixo e sufixo.", (k, pronto) => {
    const m = C.ctx.est(F[k]), alvo = m.iupac.replace(/^ácido /, "").replace(/-\d+-/g, ""), e = { p: "", i: "", s: "" }; let feito = false;
    el.innerHTML = `<div class="ativ"><p><b>${k + 1} de ${F.length}.</b> Monte o nome desta molécula.</p><div class="d2-cx">${svg2D(m.d2, { modo: "condensada", rotulo: `Estrutura condensada ${C.ctx.cond(m) || m.formula}`, maxEsc: 1.4 })}</div>
      ${[["p", "Prefixo: número de carbonos", PRE], ["i", "Infixo: ligações entre carbonos", INF], ["s", "Sufixo: função", SUF]].map(([g, t, o]) => `<div class="crit-l"><span>${t}</span><div class="seg" role="group" aria-label="${t}">${o.map(x => `<button type="button" data-g="${g}" data-v="${x}" aria-pressed="false">${x}</button>`).join("")}</div></div>`).join("")}<p class="nome-g" data-n aria-live="polite">…</p><div role="status" data-r></div></div>`;
    $$("[data-g]", el).forEach(x => x.onclick = () => {
      if (feito) return; e[x.dataset.g] = x.dataset.v; $$(`[data-g="${x.dataset.g}"]`, el).forEach(y => y.setAttribute("aria-pressed", String(y === x)));
      const n = (e.p || "…") + (e.i || "…") + (e.s || "…"); $("[data-n]", el).textContent = (e.s === "oico" ? "ácido " : "") + n; if (!e.p || !e.i || !e.s) return;
      const G = preparar(m.d2), nc = G.el.filter(z => z === "C").length, ok = n === alvo, er = [], dup = m.d2.ligacoes.find(l => l.ordem > 1 && G.el[l.a] === "C" && G.el[l.b] === "C"), r = $("[data-r]", el);
      if (PRE.indexOf(e.p) + 1 !== nc) er.push(`a cadeia tem ${plural(nc, "carbono")}`); if (INF.indexOf(e.i) !== (dup ? dup.ordem - 1 : 0)) er.push("olhe de novo as ligações entre carbonos"); if (SUF.filter(z => alvo.endsWith(z)).sort((a, c) => c.length - a.length)[0] !== e.s) er.push("olhe de novo a função");
      r.innerHTML = ok ? retorno(true, `Nome completo: <b>${esc(m.iupac)}</b>.${/\d/.test(m.iupac) ? " O número indica a posição do grupo na cadeia." : ""}`) : retorno(false, maius(er.join("; ")) + "."); if (ok) { feito = true; pronto(r); }
    });
  });
}

/* ---------- ordem de prioridade das funções ---------- */
function prioridade(el, b, C){
  const certo = ["acido", "ester", "amida", "nitrila", "aldeido", "cetona", "alcool", "amina"]; let ord = embaralhar(certo); if (ord.join() === certo.join()) ord.reverse();
  const des = (foco, res = "") => {
    el.innerHTML = `<div class="ativ"><p>Coloque as funções em ordem, da que tem <b>maior</b> prioridade (em cima) para a de menor.</p><ol class="ordem">${ord.map((f, i) => `<li class="cat-${FUNCOES[f].cat}"><span class="fn">${FUNCOES[f].nome}</span><span class="gr">${FUNCOES[f].grupo}</span><button type="button" class="ferr" data-i="${i}" data-d="-1" ${i ? "" : "disabled"} aria-label="Subir ${FUNCOES[f].nome}">↑</button><button type="button" class="ferr" data-i="${i}" data-d="1" ${i < ord.length - 1 ? "" : "disabled"} aria-label="Descer ${FUNCOES[f].nome}">↓</button></li>`).join("")}</ol><button type="button" class="btn peq pri" data-c>Conferir</button><div role="status" data-r>${res}</div></div>`;
    $$("[data-i]", el).forEach(x => x.onclick = () => { const i = +x.dataset.i, d = +x.dataset.d; [ord[i], ord[i + d]] = [ord[i + d], ord[i]]; des([i + d, d]); });
    $("[data-c]", el).onclick = () => { const n = ord.filter((f, i) => f === certo[i]).length, p = ord.findIndex((f, i) => f !== certo[i]), ok = p < 0; des(null, retorno(ok, ok ? "Esta é a ordem da IUPAC para as funções mais comuns. A primeira que aparecer na molécula define a terminação do nome." : `${n} de ${certo.length} no lugar. A primeira posição errada é a ${p + 1}ª. Dica: em geral, quanto mais ligações o carbono do grupo faz com O ou N, maior a prioridade.`)); if (ok) C.fez("prioridade"); };
    if (foco) { const x = $(`[data-i="${foco[0]}"][data-d="${foco[1]}"]:not(:disabled)`, el) || $(`[data-i="${foco[0]}"]:not(:disabled)`, el); if (x) x.focus(); }
  }; des();
}

/* ---------- pH e forma da molécula (Henderson–Hasselbalch) ---------- */
const PKA = { acetico: ["Ácido acético", 4.76, "CH₃COOH", "CH₃COO⁻", 0], benzoico: ["Ácido benzoico", 4.2, "C₆H₅COOH", "C₆H₅COO⁻", 0], fenol: ["Fenol", 10, "C₆H₅OH", "C₆H₅O⁻", 0], etanotiol: ["Etanotiol", 10.6, "CH₃CH₂SH", "CH₃CH₂S⁻", 0], metilamina: ["Metilamina", 10.6, "CH₃NH₃⁺", "CH₃NH₂", 1], anilina: ["Anilina", 4.6, "C₆H₅NH₃⁺", "C₆H₅NH₂", 1] };
function ph(el, b, C){
  const L = b.l || Object.keys(PKA); let k = L[0], v = 7, mexeu = 0;
  el.innerHTML = `<div class="ativ"><label class="campo">Substância<select>${L.map(x => `<option value="${x}">${PKA[x][0]}</option>`).join("")}</select></label><label class="campo" style="margin-top:12px"><span>pH do meio: <b data-v></b></span><input type="range" min="0" max="14" step="0.1" value="7"></label><div class="ph-b" role="img"></div><div class="ph-f"></div><p role="status" data-t></p><p class="dica">Cálculo pela equação de Henderson–Hasselbalch, com valores de pKa arredondados, em água a 25 °C.</p></div>`;
  const des = () => {
    const [, pka, ac, ba, catio] = PKA[k], f = 1 / (1 + 10 ** (pka - v)), pct = x => (x > 0.9995 ? "mais de 99,9" : x < 0.0005 ? "menos de 0,1" : num(x * 100, 1)) + "%";
    $("[data-v]", el).textContent = num(v, 1); $(".ph-b", el).innerHTML = `<i style="width:${(1 - f) * 100}%"></i>`; $(".ph-b", el).setAttribute("aria-label", `${pct(1 - f)} na forma ácida e ${pct(f)} na forma básica`);
    $(".ph-f", el).innerHTML = `<div><b>${ac}</b><br>${pct(1 - f)}, com o H⁺</div><div><b>${ba}</b><br>${pct(f)}, sem o H⁺</div>`;
    $("[data-t]", el).textContent = Math.abs(v - pka) < 0.06 ? `pH igual ao pKa (${num(pka, 2)}): metade das moléculas em cada forma.` : `pKa ${num(pka, 2)}. Neste pH predomina a forma ${v < pka ? "ácida" : "básica"}, que é ${(v < pka) === !!catio ? "um íon: mais solúvel em água" : "neutra: mais solúvel em solvente pouco polar"}.`;
  };
  $("select", el).onchange = e => { k = e.target.value; des(); }; $("input", el).oninput = e => { v = +e.target.value; des(); if (++mexeu === 8) C.fez("ph"); }; des();
}

/* ---------- faixas do infravermelho ---------- */
const IV = { alcool: [["O–H", 3200, 3600, "larga e intensa"], ["C–O", 1050, 1260, "intensa"]], acido: [["O–H", 2500, 3300, "muito larga"], ["C=O", 1700, 1725, "intensa"], ["C–O", 1210, 1320, "intensa"]], aldeido: [["C–H do –CHO", 2700, 2850, "duas bandas fracas"], ["C=O", 1720, 1740, "intensa"]], cetona: [["C=O", 1705, 1725, "intensa"]], ester: [["C=O", 1735, 1750, "intensa"], ["C–O", 1000, 1300, "intensa"]], amina: [["N–H", 3300, 3500, "duas bandas na primária, uma na secundária"]], amida: [["N–H", 3100, 3500, "duas bandas na primária"], ["C=O", 1630, 1690, "intensa"]], nitrila: [["C≡N", 2210, 2260, "média e fina"]], tiol: [["S–H", 2550, 2600, "fraca"]], nitro: [["N–O", 1500, 1570, "intensa"], ["N–O", 1300, 1370, "intensa"]], sulfona: [["S=O", 1290, 1350, "intensa"], ["S=O", 1120, 1160, "intensa"]] };
function bandas(el, b, C){
  const X = n => 30 + (4000 - n) / 3400 * 560; let misterio = false, acertos = 0;
  const graf = f => `<div class="rola"><svg class="iv" viewBox="0 0 620 176" role="img" aria-label="Faixas: ${IV[f].map(x => `${misterio ? "banda" : x[0]} de ${x[1]} a ${x[2]}, ${x[3]}`).join("; ")}; em cm⁻¹">${[4000, 3500, 3000, 2500, 2000, 1500, 1000].map(n => `<line x1="${X(n)}" x2="${X(n)}" y1="34" y2="136" stroke="#e6eaed"/><text x="${X(n)}" y="153" text-anchor="middle">${n}</text>`).join("")}<text x="310" y="172" text-anchor="middle">Número de onda (cm⁻¹)</text><rect x="${X(3000)}" y="96" width="${X(2850) - X(3000)}" height="40" fill="#c9d1d6"/><text x="${X(2925)}" y="130" text-anchor="middle">C–H</text>${IV[f].map((x, i) => `<rect x="${X(x[2])}" y="40" width="${Math.max(6, X(x[1]) - X(x[2]))}" height="96" rx="3" fill="#2553c4" opacity=".5"/><text x="${(X(x[1]) + X(x[2])) / 2}" y="${i % 2 ? 14 : 30}" text-anchor="middle" font-weight="700">${misterio ? `${x[1]}–${x[2]}` : x[0]}</text>`).join("")}</svg></div>`;
  const ver = f => { misterio = false; $("[data-g]", el).innerHTML = graf(f) + `<ul>${IV[f].map(x => `<li><b>${x[0]}</b>: ${x[1]}–${x[2]} cm⁻¹, ${x[3]}</li>`).join("")}</ul>`; $$("[data-f]", el).forEach(x => x.setAttribute("aria-pressed", String(x.dataset.f === f))); };
  el.innerHTML = `<div class="ativ"><p>Escolha uma função para ver onde ela absorve no infravermelho.</p><div class="fs-l">${Object.keys(IV).map(f => `<button type="button" class="fn cat-${FUNCOES[f].cat}" data-f="${f}">${FUNCOES[f].nome}</button>`).join("")}</div><div data-g></div><button type="button" class="btn peq" data-m>Identificar uma função pelas bandas</button><div data-q></div><p class="dica">São faixas típicas, não um espectro medido. A faixa cinza é a das ligações C–H, presente em quase todos os compostos orgânicos.</p></div>`;
  $$("[data-f]", el).forEach(x => x.onclick = () => { ver(x.dataset.f); $("[data-q]", el).innerHTML = ""; });
  $("[data-m]", el).onclick = () => { const ks = embaralhar(Object.keys(IV)), f = ks[0], op = embaralhar(ks.slice(0, 4)); misterio = true; $("[data-g]", el).innerHTML = graf(f) + `<ul>${IV[f].map(x => `<li>${x[1]}–${x[2]} cm⁻¹, ${x[3]}</li>`).join("")}</ul>`; $$("[data-f]", el).forEach(x => x.setAttribute("aria-pressed", "false")); let ja = false;
    $("[data-q]", el).innerHTML = `<p>Qual função combina com estas bandas?</p><div class="ops">${op.map(o => `<button type="button" class="op" data-o="${o}">${FUNCOES[o].nome}</button>`).join("")}</div><div role="status" data-r></div>`;
    $$("[data-o]", el).forEach(x => x.onclick = () => { const ok = x.dataset.o === f; $("[data-r]", el).innerHTML = retorno(ok, ok ? IV[f].map(z => `${z[0]} em ${z[1]}–${z[2]} cm⁻¹`).join("; ") + "." : `${FUNCOES[x.dataset.o].nome} absorve em ${IV[x.dataset.o].map(z => `${z[1]}–${z[2]} (${z[0]})`).join(" e ")} cm⁻¹.`); if (ok && !ja) { ja = true; if (++acertos === 3) C.fez("bandas"); } }); };
  ver("alcool");
}

/* ---------- duas formas em 3D lado a lado (espelho ou E/Z) ---------- */
async function par3d(el, b, C){
  const [x, y = x] = b.l.map(id => C.ctx.est(id)), m1 = C.ctx.modelo(x), m2 = b.espelho ? { ...m1, atomos: m1.atomos.map(a => ({ ...a, pos: [-a.pos[0], a.pos[1], a.pos[2]] })) } : C.ctx.modelo(y), n = b.nomes || [x.nome, y.nome];
  el.innerHTML = `<div class="ativ"><p>${b.t}</p><div class="dois">${[0, 1].map(i => `<div><div class="palco"><div class="visor baixo" data-v="${i}"></div></div></div>`).join("")}</div><label class="tg"><input type="checkbox" data-j checked> Girar as duas juntas</label></div>`;
  if (!suporta3D()) { $$(".visor", el).forEach((v, i) => { v.classList.add("sem3d"); v.innerHTML = `<p>${esc(n[i])}</p>` + svg2D([x, y][i].d2, { maxEsc: 1.4 }); }); return; }
  const mv = await import("./visor.js"); if (C.morto || !el.isConnected) return;
  const vs = [m1, m2].map((m, i) => { const v = new mv.Visor($(`[data-v="${i}"]`, el)); C.fim.push(() => v.destruir()); v.mostrar({ ...m, nome: n[i] }); v.enquadrar(); const cap = mv.capturarVisor(v.renderer.domElement.closest(".palco") || v.renderer.domElement.parentElement, v, () => `organica-${m.id || "par"}-${i + 1}-3d`); if (cap) C.fim.push(() => cap.remover()); return v; });
  let trava = false; vs.forEach((v, i) => v.controles.addEventListener("change", () => { C.fez("par3d"); if (trava || !$("[data-j]", el).checked) return; trava = true; const o = vs[1 - i]; o.camera.position.copy(v.camera.position); o.controles.target.copy(v.controles.target); o.controles.update(); trava = false; }));
}

/* ---------- formas de ressonância ---------- */
function resson(el, b, C){
  const copia = m => ({ atomos: m.atomos.map(a => ({ ...a })), ligacoes: m.ligacoes.map(l => ({ ...l })) }), est = id => copia(C.ctx.est(id).d2);
  const oxi = (m, l) => [l.a, l.b].find(i => m.atomos[i].el === "O");
  // troca a dupla e a carga entre os dois oxigênios
  const troca = m => { const n = copia(m); n.ligacoes.forEach(l => { const o = oxi(n, l); if (o === undefined) return; l.ordem = 3 - l.ordem; if (l.ordem === 2) delete n.atomos[o].q; else n.atomos[o].q = -1; }); return n; };
  const benz = est("benzeno"), b2 = copia(benz); b2.ligacoes.forEach(l => { l.ordem = 3 - l.ordem; });
  const ac = est("acido-acetico"), l1 = ac.ligacoes.find(l => l.ordem === 1 && oxi(ac, l) !== undefined); ac.atomos[oxi(ac, l1)].q = -1;
  const ni = est("nitrometano");
  el.innerHTML = `<div class="ativ">${[["Íon acetato", ac, troca(ac), "A carga − se divide entre os dois oxigênios. As duas ligações C–O têm o mesmo comprimento."], ["Benzeno", benz, b2, "As seis ligações C–C são iguais: 1,39 Å, entre a simples e a dupla."], ["Grupo nitro", ni, troca(ni), "Os dois oxigênios são equivalentes. O nitrogênio mantém a carga formal +."]].filter((_, i) => !b.l || b.l.includes(i)).map(([t, x, y, p]) => `<div class="resson"><h4>${t}</h4><div class="res-f">${svg2D(x, { maxEsc: 1.3 })}<span role="img" aria-label="em ressonância com">⟷</span>${svg2D(y, { maxEsc: 1.3 })}</div><p>${p}</p></div>`).join("")}</div>`;
}

export const ATIVIDADES = { valencia, ligacoes, carbonos, cadeias, hidrogenios, montarNome, prioridade, ph, bandas, par3d, resson };
