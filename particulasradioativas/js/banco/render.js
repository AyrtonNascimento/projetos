/* RadioLab 3D · desenho de uma questão do banco na tela (V8.0). Os 12 formatos, as três ajudas, a correção com o tipo de erro e a resolução.
   modo "pratica": mostra a correção na hora e deixa tentar de novo sem perder nada.
   modo "prova": só registra a resposta (simulado e diagnóstica); a correção aparece no relatório. */
import { $, $$, esc } from "../../../geometriamolecular/js/util.js";
import { marcar } from "../blocos.js";
import { linhas, COR } from "../lab/grafico.js";
import * as MV from "../lab/mv.js";
import { tema, FORMATOS, NIVEIS, ERROS } from "./temas.js";
import { corrigir, autoavaliar, ordemOpcoes, ORIGENS, gabarito } from "./indice.js";
import { ref } from "../laboratorio.js";

/* embaralha sem sair na ordem certa (para ordenação e associação) */
function misturar(v, seed){
  const a = v.slice(); let s = seed || 7;
  for (let i = a.length - 1; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  if (a.every((x, i) => x === v[i]) && a.length > 1) [a[0], a[1]] = [a[1], a[0]];
  return a;
}
const semente = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 2147483646; return h + 1; };
export const etiqueta = q => `<p class="bq-tags"><span>${esc(tema(q.tema).t)}</span>${q.tema === "graficos" && q.formato === "grafico" ? "" : `<span>${esc(FORMATOS[q.formato])}</span>`}<span>Nível ${q.nivel}: ${esc(NIVEIS[q.nivel - 1].t)}</span></p>`;

/* corpo da questão (sem botões de ajuda e sem correção); devolve uma função que lê a resposta */
function corpo(box, q, C, seed){
  const D = C.D, F = q.formato, m = s => marcar(D, s);
  let html = `<p class="q-p">${m(q.enun)}</p>`;
  if (F === "imagem") html += `<figure class="bq-fig">${q.svg}</figure>`;
  if (F === "grafico") html += `<div class="bq-graf"></div>`;
  if (F === "tresd") html += `<p><a class="btn sec" href="#/modelos/${esc(q.modelo)}" target="_blank" rel="noopener">🧊 Abrir o modelo 3D (nova aba)</a></p>`;
  let ler;
  if (Array.isArray(q.op)) {
    const ordem = ordemOpcoes(q, seed);
    html += `<div class="ops" role="radiogroup" aria-label="Alternativas">${ordem.map(i => `<button type="button" class="op" role="radio" aria-checked="false" data-i="${i}">${m(q.op[i])}</button>`).join("")}</div>`;
    box.innerHTML = html;
    let esc1 = null;
    $$(".op", box).forEach(b => b.onclick = () => { esc1 = +b.dataset.i; $$(".op", box).forEach(x => { const s = x === b; x.classList.toggle("sel", s); x.setAttribute("aria-checked", s); }); });
    ler = () => esc1;
  } else if (F === "calculo") {
    box.innerHTML = html + `<p class="linha"><label>Resposta <input class="bq-num" inputmode="decimal" autocomplete="off" size="12"></label>${q.resp.unid ? ` <span>${esc(q.resp.unid)}</span>` : ""}</p>`;
    ler = () => $(".bq-num", box).value;
  } else if (F === "equacao") {
    box.innerHTML = html + `<p class="linha bq-eq"><label>A <input data-k="A" inputmode="numeric" size="4"></label><label>Z <input data-k="Z" inputmode="numeric" size="4"></label><label>Símbolo <input data-k="simbolo" size="4" autocomplete="off"></label></p>`;
    ler = () => ({ A: $('[data-k="A"]', box).value, Z: $('[data-k="Z"]', box).value, simbolo: $('[data-k="simbolo"]', box).value });
  } else if (F === "serie" || F === "ordenacao") {
    let v = misturar(q.ordem, semente(q.id) + seed);
    box.innerHTML = html + `<ol class="bq-ord" aria-label="Itens para ordenar"></ol><p class="dica">Use ▲ e ▼ para mudar a posição.</p>`;
    const ol = $(".bq-ord", box);
    const pintar = (foco) => { ol.innerHTML = v.map((t, i) => `<li><span>${m(t)}</span><span class="bq-mov"><button type="button" class="btn peq sec" data-s="${i}" aria-label="Subir ${esc(t)}" ${i ? "" : "disabled"}>▲</button><button type="button" class="btn peq sec" data-d="${i}" aria-label="Descer ${esc(t)}" ${i < v.length - 1 ? "" : "disabled"}>▼</button></span></li>`).join("");
      $$("[data-s]", ol).forEach(b => b.onclick = () => { const i = +b.dataset.s; [v[i - 1], v[i]] = [v[i], v[i - 1]]; pintar(`[data-s="${i - 1}"]`); });
      $$("[data-d]", ol).forEach(b => b.onclick = () => { const i = +b.dataset.d; [v[i + 1], v[i]] = [v[i], v[i + 1]]; pintar(`[data-d="${i + 1}"]`); });
      if (foco) { const f = $(foco, ol); if (f && !f.disabled) f.focus(); } };
    pintar(); ler = () => v.slice();
  } else if (F === "associacao") {
    const dir = misturar(q.pares.map(p => p[1]), semente(q.id) + seed);
    box.innerHTML = html + `<ul class="bq-ass">${q.pares.map((p, i) => `<li><label><span>${m(p[0])}</span><select data-i="${i}"><option value="">escolha…</option>${dir.map(d => `<option>${esc(d)}</option>`).join("")}</select></label></li>`).join("")}</ul>`;
    ler = () => $$("select", box).map(s => s.value);
  } else if (F === "preenchimento") {
    box.innerHTML = html + `<p><label>Palavra que falta <input class="bq-txt" autocomplete="off" size="22"></label></p>`;
    ler = () => $(".bq-txt", box).value;
  } else if (F === "discursiva") {
    box.innerHTML = html + `<p><label for="bqD-${esc(q.id)}">Sua resposta</label><textarea id="bqD-${esc(q.id)}" class="bq-dis" rows="5"></textarea></p>`;
    ler = () => $(".bq-dis", box).value;
  }
  if (F === "grafico") {
    const g = q.grafico, y0 = g.pts[0].y;
    linhas($(".bq-graf", box), { titulo: g.titulo, x: { rot: g.x }, y: { rot: g.y }, series: [{ nome: g.y, cor: COR.s1, marcas: true, pts: g.pts }],
      simulado: /simulad/i.test(g.titulo), linhaY: g.metade ? { y: y0 / 2, rot: "metade" } : undefined, fmtX: v => MV.num(v, 2), fmtY: v => MV.num(v, 0) });
  }
  return ler;
}

const caixaErro = r => r.cat ? `<p class="bq-cat">Tipo de erro: <b>${esc(ERROS[r.cat])}</b></p>` : "";
export const resolucao = (q, C) => `<details class="bq-res"><summary>Resolução e fontes</summary><p>${marcar(C.D, q.res)}</p><p class="dica">Gabarito: ${esc(gabarito(q))}</p>
  <ul class="refs">${q.ref.map(r => `<li>${esc(ref(r))}</li>`).join("")}</ul><p class="dica">${esc(ORIGENS[q.origem] || "")} · ${esc(q.rev)}</p></details>`;

/* mostra a questão; aoResponder(resposta, resultado) */
export function mostrar(el, q, C, { modo = "pratica", seed = 1, aoResponder = () => {}, numero } = {}){
  el.classList.add("bq-q"); el.dataset.q = q.id;
  el.innerHTML = `${numero ? `<p class="bq-n">Questão ${numero}</p>` : ""}${etiqueta(q)}<div class="bq-corpo"></div>
    ${modo === "pratica" ? `<div class="bq-ajudas"><button type="button" class="btn sec peq bq-aj">💡 Ajuda (1 de 3)</button><ol class="bq-ajl"></ol></div>` : ""}
    <p class="linha"><button type="button" class="btn bq-ok">${q.formato === "discursiva" ? (modo === "pratica" ? "Ver a resposta esperada" : "Registrar resposta") : modo === "pratica" ? "Conferir" : "Registrar resposta"}</button></p>
    <div class="bq-r" aria-live="polite"></div>`;
  const ler = corpo($(".bq-corpo", el), q, C, seed), R = $(".bq-r", el);
  if (modo === "pratica") { let k = 0; const aj = $(".bq-aj", el);
    aj.onclick = () => { if (k >= 3) return; $(".bq-ajl", el).insertAdjacentHTML("beforeend", `<li>${marcar(C.D, q.ajudas[k])}</li>`); k++; aj.textContent = k < 3 ? `💡 Ajuda (${k + 1} de 3)` : "Sem mais ajudas"; aj.disabled = k >= 3; }; }
  $(".bq-ok", el).onclick = () => {
    const resp = ler();
    if (q.formato === "discursiva") {
      if (modo === "prova") { R.innerHTML = `<p class="dica">Resposta registrada. A autoavaliação fica no relatório.</p>`; aoResponder(resp, { certo: null, autoavaliacao: true }); travar(el); return; }
      R.innerHTML = `<div class="bq-esp"><p><b>Resposta esperada:</b> ${esc(q.esperada)}</p><fieldset><legend>Marque o que a sua resposta tem:</legend>${q.criterios.map((c, i) => `<label class="bq-crit"><input type="checkbox" data-c="${i}"> ${esc(c)}</label>`).join("")}</fieldset>
        <p class="linha"><button type="button" class="btn sec bq-auto">Registrar autoavaliação</button></p><div class="bq-autor" aria-live="polite"></div></div>${resolucao(q, C)}`;
      $(".bq-auto", R).onclick = () => { const n = $$("[data-c]:checked", R).length, r = autoavaliar(q, n);
        $(".bq-autor", R).innerHTML = `<p class="${r.certo ? "ok" : "erro"}">${n} de ${q.criterios.length} critérios. ${r.certo ? "Boa resposta." : "Revise a resposta esperada e tente reescrever."}</p>`; aoResponder(resp, r); };
      return;
    }
    const r = corrigir(q, resp);
    if (r.certo === false && r.cat === null && !Array.isArray(q.op) && /Escreva|Escolha/.test(r.texto)) { R.innerHTML = `<p class="erro">${esc(r.texto)}</p>`; return; }
    if (r.certo === false && r.cat === null && Array.isArray(q.op)) { R.innerHTML = `<p class="erro">${esc(r.texto)}</p>`; return; }
    if (modo === "prova") { R.innerHTML = `<p class="dica">Resposta registrada.</p>`; travar(el); aoResponder(resp, r); return; }
    travar(el);
    if (Array.isArray(q.op)) $$(".op", el).forEach(x => { if (+x.dataset.i === q.c) x.classList.add("certa"); else if (x.classList.contains("sel")) x.classList.add("errada"); });
    R.innerHTML = `<p class="${r.certo ? "ok" : "erro"}">${r.certo ? "✔ Certo!" : "✘ Ainda não."} ${r.certo ? "" : marcar(C.D, esc(r.texto))}</p>${r.certo ? "" : caixaErro(r)}
      ${r.certo ? "" : `<p class="linha"><button type="button" class="btn sec bq-de-novo">Tentar de novo</button></p>`}${resolucao(q, C)}`;
    const dn = $(".bq-de-novo", R); if (dn) dn.onclick = () => mostrar(el, q, C, { modo, seed: seed + 1, aoResponder, numero });
    aoResponder(resp, r);
  };
}
function travar(el){ $$("button.op, .bq-corpo input, .bq-corpo select, .bq-corpo textarea, .bq-ord button, .bq-ok", el).forEach(x => x.disabled = true); }

/* versão para imprimir (lista personalizada): sem botões; gabarito à parte */
export function impressa(q, C, n){
  const m = s => marcar(C.D, s), F = q.formato, op = Array.isArray(q.op) ? ordemOpcoes(q, semente(q.id)) : [];
  let h = `<li class="bq-imp"><p>${m(q.enun)}</p>`;
  if (F === "imagem") h += `<figure class="bq-fig">${q.svg}</figure>`;
  if (F === "grafico") h += `<table class="bq-tabg"><caption>${esc(q.grafico.titulo)}</caption><tr><th>${esc(q.grafico.x)}</th>${q.grafico.pts.filter((_, i) => i % 2 === 0).map(p => `<td>${MV.num(p.x, 2)}</td>`).join("")}</tr><tr><th>${esc(q.grafico.y)}</th>${q.grafico.pts.filter((_, i) => i % 2 === 0).map(p => `<td>${MV.num(p.y, 0)}</td>`).join("")}</tr></table>`;
  if (F === "tresd") h += `<p class="dica">Use o modelo 3D do RadioLab (Modelos 3D).</p>`;
  if (op.length) h += `<ol class="bq-alts" type="a">${op.map(i => `<li>${m(q.op[i])}</li>`).join("")}</ol>`;
  if (F === "calculo") h += `<p>Resposta: ____________ ${esc(q.resp.unid || "")}</p>`;
  if (F === "equacao") h += `<p>A = ______ &nbsp; Z = ______ &nbsp; Símbolo = ______</p>`;
  if (F === "serie" || F === "ordenacao") h += `<p>Itens: ${misturar(q.ordem, semente(q.id)).map(t => m(t)).join(" · ")}</p><p>Ordem: ________________________________</p>`;
  if (F === "associacao") { const d = misturar(q.pares.map(p => p[1]), semente(q.id)); h += `<table class="bq-tabg"><tr><td><ol>${q.pares.map(p => `<li>${m(p[0])} ( )</li>`).join("")}</ol></td><td><ol type="A">${d.map(x => `<li>${esc(x)}</li>`).join("")}</ol></td></tr></table>`; }
  if (F === "preenchimento") h += `<p>Resposta: ____________________</p>`;
  if (F === "discursiva") h += `<div class="bq-linhas" aria-hidden="true"></div>`;
  const gab = op.length ? `${String.fromCharCode(97 + op.indexOf(q.c))}) ${q.op[q.c]}` : gabarito(q);
  return { h: h + "</li>", gab: `<li><b>${n}.</b> ${m(esc(gab))}</li>` };
}
