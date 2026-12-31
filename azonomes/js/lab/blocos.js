/* Blocos que formam as unidades, as investigações e o Mundo real. O conteúdo fica em js/conteudo/; aqui só o desenho e a interação.
   C = { ctx, nivel, fez(chave), fim:[], morto } */
import { $, $$, esc, num, embaralhar } from "../../../geometriamolecular/js/util.js";
import { CATEGORIAS, FUNCOES, funcoes, preparar, plural } from "../../../organica/js/estrutura.js";
import { svg2D } from "../../../organica/js/desenho2d.js";
import { nomear } from "../../../organica/js/nomenclatura.js";
import { ATIVIDADES, tocavel, visor3D, retorno } from "../../../organica/js/atividades.js";
import { montarMecanismo } from "../../../organica/js/mecanismo.js";
import { linhas, barras, T } from "../../../organica/js/grafico.js";
import { ENSAIOS } from "../../../organica/js/ensaios.js";
import { ENSAIOS_N } from "./ensaios-n.js";
import { props, tempDe as temp, SERIES } from "../../../organica/js/propriedades.js";
import { pegar, desV, figura, ligarFiguras, galeria, ILUS, botaoOuvir, ligarOuvir, calarTudo, surgir } from "../../../organica/js/vivo.js";
import { retrato } from "./retrato.js";
import { CIENTISTAS, OUTROS_RETRATOS } from "./conteudo/cientistas.js";
const retratoDe = id => CIENTISTAS.find(c => c.id === id) || OUTROS_RETRATOS.find(c => c.id === id);

export const novoC = (ctx, nivel, fez = () => {}) => ({ ctx, nivel, fez, fim: [], morto: false, desmontar(){ this.morto = true; this.fim.forEach(f => { try { f(); } catch (e) { /* já encerrado */ } }); } });
export const des = (m, op = {}) => svg2D(m.d2, { maxEsc: 1.3, rotulo: `Estrutura: ${m.nome}`, ...op });
const destaque = (m, f) => funcoes(m.d2).filter(x => x.f && (!f || x.f === f));
const cor = m => { const f = destaque(m)[0]; return { ox: "#c2312b", n: "#2553c4", s: "#b58600" }[f && FUNCOES[f.f].cat] || "#6d7a83"; };

/* conjunto de blocos dentro de el */
export function montarBlocos(el, lista, C){
  (lista || []).forEach(b => {
    if (!b) return; const d = document.createElement("div"); d.className = "bl"; el.appendChild(d);
    if (typeof b === "string") { d.innerHTML = b.startsWith("<") ? b : `<p>${b}</p>`; return; }
    if (b.b === "sup") { if (C.nivel !== "vestibular") { d.remove(); return; } d.className = "bl sup"; d.innerHTML = `<h3>${b.t || "Para ir além"}</h3>`; montarBlocos(d, b.c, C); return; }
    if (b.b === "medio") { if (C.nivel === "vestibular") { d.remove(); return; } montarBlocos(d, b.c, C); return; }
    const f = BLOCOS[b.b] || ATIVIDADES[b.b] || ENSAIOS_N[b.b] || ENSAIOS[b.b];
    if (!f) throw new Error(`bloco desconhecido: ${b.b}`);
    if (b.t && !["par3d", "prever"].includes(b.b)) { d.innerHTML = `<h3>${b.t}</h3>`; const i = document.createElement("div"); d.appendChild(i); f(i, b, C); } else f(d, b, C);
  });
}

const BLOCOS = {
  /* grupo funcional em destaque, com a fórmula geral */
  conceito(el, b, C){
    const F = FUNCOES[b.f], m = C.ctx.est(b.ex);
    el.innerHTML = `<div class="conceito cat-${F.cat}"><div class="cc-d">${des(m, { destaque: destaque(m, b.f), maxEsc: 2 })}<small>${esc(m.nome)}</small></div><div><p class="cc-g">${b.geral}</p><p>${b.def || F.def}</p>${b.car ? `<ul>${b.car.map(x => `<li>${x}</li>`).join("")}</ul>` : ""}</div></div>`;
  },
  /* estruturas lado a lado: [id, legenda, função em destaque?] */
  dif(el, b, C){ el.innerHTML = `<div class="difs">${b.l.map(([id, t, f]) => { const m = C.ctx.est(id); return `<figure>${des(m, { modo: b.modo || "linha", destaque: f === null ? [] : destaque(m, f), maxEsc: 1.5 })}<figcaption><b>${esc(m.nome)}</b><br>${t}</figcaption></figure>`; }).join("")}</div>`; },
  tab(el, b){ el.innerHTML = `<div class="rola"><table class="tab">${b.cab ? `<thead><tr>${b.cab.map(c => `<th scope="col">${c}</th>`).join("")}</tr></thead>` : ""}<tbody>${b.lin.map(l => `<tr>${l.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join("")}</tr>`).join("")}</tbody></table></div>${b.leg ? `<p class="dica">${b.leg}</p>` : ""}`; },
  props(el, b){ el.innerHTML = `<dl class="props">${b.l.map(([t, x]) => `<div><dt>${t}</dt><dd>${x}</dd></div>`).join("")}</dl>`; },
  /* cartões: [título, texto, id ou [ids]?]. Com moléculas, a figura vira 3D e os exemplos se trocam */
  cards(el, b, C){
    const ids = id => !id ? [] : Array.isArray(id) ? id : [id];
    el.innerHTML = `<div class="cartas" style="--n:${b.l.length === 4 ? 2 : Math.min(b.l.length, 3)}">${b.l.map(([t, x, id], i) => { const L = ids(id).map(k => pegar(C, k)), so = L.length === 1 && C.ctx.D.porId.has(L[0].id);
      return `<article class="carta ${L.length ? "com-m" : ""}" data-surge>${L.length ? `<div class="carta-m">${L.length > 1 ? `<div class="chips" role="group" aria-label="Exemplos de ${esc(String(t).replace(/<[^>]+>/g, ""))}">${L.map((m, k) => `<button type="button" data-p="${k}" aria-pressed="${!k}">${esc(m.nome)}</button>`).join("")}</div>` : ""}${L.map((m, k) => `<div data-q="${k}" ${k ? "hidden" : ""}>${figura(m, "", {}, C)}</div>`).join("")}</div>` : `<div class="carta-n" aria-hidden="true">${i + 1}</div>`}
        <div class="carta-t"><h4>${t}</h4><p>${x}</p><div class="linha">${botaoOuvir(`${t}. ${x}`)}${so ? `<a class="btn peq" href="#/molecula/${L[0].id}">Ficha de ${esc(L[0].nome)}</a>` : ""}</div></div></article>`; }).join("")}</div>`;
    $$(".carta", el).forEach(c => $$("[data-p]", c).forEach(p => p.onclick = () => { $$(".mfig", c).forEach(f => f._fechar && f._fechar()); $$("[data-p]", c).forEach(o => o.setAttribute("aria-pressed", String(o === p))); $$("[data-q]", c).forEach(q => q.hidden = q.dataset.q !== p.dataset.p); C.fez("cards"); }));
    ligarFiguras(el, C, () => C.fez("cards")); ligarOuvir(el); surgir(el);
  },
  /* linha do tempo: [data, texto, {c: cientista(s), m: molécula(s), fig: ilustração}?]. Uma data por vez, com retrato e química */
  tempo(el, b, C){
    const L = b.l, viu = new Set(), uid = "t" + Math.random().toString(36).slice(2, 7); let k = 0;
    el.innerHTML = `<div class="maq"><div class="maq-anos" role="tablist" aria-label="Datas da linha do tempo">${L.map(([a], i) => `<button type="button" role="tab" id="${uid}-${i}" aria-controls="${uid}-p" data-a="${i}"><b>${a}</b></button>`).join("")}<i class="maq-f" aria-hidden="true"></i></div>
      <div class="maq-c" id="${uid}-p" role="tabpanel" tabindex="-1"></div>
      <div class="maq-nav"><button type="button" class="btn peq" data-v="-1">← Antes</button><span class="maq-p" aria-live="polite"></span><button type="button" class="btn peq pri" data-v="1">Depois →</button></div></div>`;
    const ver = foco => {
      const [a, x, o = {}] = L[k], cs = [].concat(o.c || []).map(retratoDe).filter(Boolean), ms = [].concat(o.m || []); viu.add(k);
      $$("[data-a]", el).forEach(t => { const i = +t.dataset.a; t.setAttribute("aria-selected", String(i === k)); t.tabIndex = i === k ? 0 : -1; t.classList.toggle("viu", viu.has(i)); });
      $(".maq-f", el).style.setProperty("--p", L.length > 1 ? k / (L.length - 1) : 1);
      const p = $(".maq-c", el); p.setAttribute("aria-labelledby", `${uid}-${k}`);
      p.innerHTML = `<div class="maq-g ${cs.length ? "" : "sem-r"}">${cs.length ? `<div class="maq-r">${cs.map(c => `<div>${retrato(c)}<p><b>${esc(c.nome)}</b><small>${c.vida}</small></p></div>`).join("")}</div>` : ""}
        <div class="maq-t"><p class="maq-ano">${a}</p><p class="maq-x">${x}</p>${o.fig ? ILUS[o.fig](C) : ""}${ms.length ? galeria(C, ms) : ""}<div class="linha">${botaoOuvir(`${a}. ${x}`)}</div></div></div>`;
      $(".maq-p", el).textContent = `${k + 1} de ${L.length}${viu.size === L.length ? " · linha do tempo completa" : ""}`;
      $("[data-v='-1']", el).disabled = k === 0; $("[data-v='1']", el).disabled = k === L.length - 1;
      ligarFiguras(p, C, () => C.fez("tempo")); ligarOuvir(p); if (foco) $(`#${uid}-${k}`).focus();
      if (viu.size === L.length) C.fez("tempo");
    };
    $$("[data-a]", el).forEach(t => { t.onclick = () => { calarTudo(); k = +t.dataset.a; ver(); }; t.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1, Home: -k, End: L.length - 1 - k }[e.key]; if (d === undefined) return; e.preventDefault(); calarTudo(); k = Math.max(0, Math.min(L.length - 1, k + d)); ver(true); }; });
    $$("[data-v]", el).forEach(v => v.onclick = () => { calarTudo(); k = Math.max(0, Math.min(L.length - 1, k + +v.dataset.v)); ver(); });
    ver(); C.fim.push(calarTudo);
  },
  serie(el, b){ linhas(el, b.l, { agua: b.agua }); },
  mec(el, b, C){ montarMecanismo(el, C.ctx.E, b.k); },

  /* nomenclatura: regras e exemplos resolvidos, com os passos escritos pelo mesmo motor do construtor */
  nomes(el, b, C){
    let k = 0;
    el.innerHTML = `${b.regras ? `<ol class="regras">${b.regras.map(r => `<li>${r}</li>`).join("")}</ol>` : ""}<div class="ex"><div class="seg" role="group" aria-label="Exemplos resolvidos">${b.l.map((x, i) => `<button type="button" data-k="${i}">Exemplo ${i + 1}</button>`).join("")}</div><div data-x aria-live="polite"></div></div>`;
    const ver = () => {
      const m = C.ctx.est(b.l[k]), n = nomear(m.d2), man = (b.passos || {})[m.id], ps = n.ok ? n.passos : man || [];
      $$("[data-k]", el).forEach(x => x.setAttribute("aria-pressed", String(+x.dataset.k === k)));
      $("[data-x]", el).innerHTML = `<div class="ex-g"><div class="d2-cx">${des(m, { numeros: n.ok ? n.locantes : null, destaque: destaque(m), maxEsc: 1.8 })}</div><div><p>Qual é o nome desta molécula?</p><button type="button" class="btn peq" data-v>Ver a resolução</button><div data-r hidden><ol class="passos">${ps.map(p => `<li>${esc(p)}</li>`).join("")}</ol><p class="nome-g">${esc(m.iupac)}</p>${m.nome.toLowerCase() !== m.iupac.toLowerCase() ? `<p class="dica">Nome usual: ${esc(m.nome)}.</p>` : ""}${n.ok && n.avisos.length ? `<p class="dica">${n.avisos.map(esc).join(" ")}</p>` : ""}</div></div></div>`;
      $("[data-v]", el).onclick = e => { $("[data-r]", el).hidden = false; e.target.remove(); };
    };
    $$("[data-k]", el).forEach(x => x.onclick = () => { k = +x.dataset.k; ver(); }); ver();
  },

  /* as quatro representações e o 3D da mesma molécula */
  reps(el, b, C){
    let k = 0, visor = null; const E = C.ctx.E;
    el.innerHTML = `${b.l.length > 1 ? `<div class="seg" role="group" aria-label="Molécula">${b.l.map((id, i) => `<button type="button" data-k="${i}">${esc(C.ctx.est(id).nome)}</button>`).join("")}</div>` : ""}<div class="dois reps"><div data-3d></div><div data-f></div></div>`;
    const ver = () => {
      const m = C.ctx.est(b.l[k]), pl = E.planas[m.id], cond = C.ctx.cond(m);
      $$("[data-k]", el).forEach(x => x.setAttribute("aria-pressed", String(+x.dataset.k === k)));
      $("[data-f]", el).innerHTML = `<div class="rep"><h4>Molecular</h4><p class="formula">${m.formula}</p><small>Só diz quais átomos há e quantos.</small></div>
        ${pl ? `<div class="rep"><h4>Estrutural plana</h4>${svg2D(pl, { comH: true, maxEsc: 1.1, rotulo: `Fórmula estrutural plana: ${m.nome}, com todas as ligações` })}<small>Mostra todas as ligações.</small></div>` : ""}
        ${cond ? `<div class="rep"><h4>Condensada</h4><p class="formula">${cond}</p><small>Agrupa os hidrogênios de cada carbono.</small></div>` : ""}
        <div class="rep"><h4>Bastão</h4>${des(m, { maxEsc: 1.5 })}<small>Pontas e dobras são carbonos; os H ligados a eles ficam escondidos.</small></div>
        ${C.ctx.D.porId.has(m.id) ? `<p class="linha"><a class="btn peq" href="#/molecula/${m.id}">Ficha completa</a><a class="btn peq" href="#/ra/${m.id}">Ver em RA</a><a class="btn peq" href="#/rv/${m.id}">Ver em RV</a></p>` : ""}`;
      if (visor) { visor.mostrar(C.ctx.modelo(m)); visor.enquadrar(); }
    };
    $$("[data-k]", el).forEach(x => x.onclick = () => { k = +x.dataset.k; ver(); C.fez("reps"); }); ver();
    const m0 = C.ctx.est(b.l[0]); if (m0.d3) visor3D($("[data-3d]", el), m0, C).then(v => { visor = v; if (v && k) ver(); }); else $("[data-3d]", el).innerHTML = `<div class="palco d2-cx">${des(m0, { maxEsc: 2.4 })}</div>`;
  },

  /* previsão antes dos dados: qual tem o maior (ou menor) valor? */
  prever(el, b, C){
    const L = b.l.map(id => C.ctx.est(id)), pr = b.prop || "pe", v = m => temp(m, pr), certo = L.slice().sort((x, y) => (v(y) - v(x)) * (b.menor ? -1 : 1))[0];
    el.innerHTML = `<div class="ativ"><p><b>${b.t}</b></p><div class="ops est">${L.map(m => `<button type="button" class="op" data-id="${m.id}">${des(m, { maxEsc: 1.1 })}<span>${esc(m.nome)}<small>${num(m.massa, 0)} g/mol</small></span></button>`).join("")}</div><div data-r role="status"></div></div>`;
    $$("[data-id]", el).forEach(x => x.onclick = () => {
      const ok = x.dataset.id === certo.id; $$("[data-id]", el).forEach(y => { y.disabled = true; y.classList.toggle("certa", y.dataset.id === certo.id); y.classList.toggle("errada", y === x && !ok); });
      $("[data-r]", el).innerHTML = `<div class="estado ${ok ? "" : "aviso"}"><b>${ok ? "Sua previsão se confirmou." : `Os dados mostram outra coisa: é ${esc(certo.nome)}.`}</b></div>${barras(L.map(m => ({ nome: m.nome, v: v(m), cor: cor(m) })), pr === "pf" ? "Temperatura de fusão" : "Temperatura de ebulição")}<p>${b.ex}</p><p class="dica">Temperatura de ${pr === "pf" ? "fusão" : "ebulição"} a 1 atm, valores arredondados. Fonte: PubChem.</p>`; C.fez("prever");
    });
  },

  /* leva ao construtor com o desafio da unidade */
  constr(el, b, C){
    const feito = (C.ctx.progresso.dados.desafios || []).includes("u-" + b.u);
    el.innerHTML = `<div class="ativ"><h4>${b.d.t}</h4><p>${b.d.p}</p>${feito ? `<div class="estado"><b>Desafio concluído.</b> Você pode refazer quando quiser.</div>` : ""}<a class="btn pri" href="../organica/index.html#/construtor/u/${b.u}" target="_blank" rel="noopener">${feito ? "Montar de novo" : "Abrir no construtor do OrganiLab 3D"}</a><p class="dica">O construtor abre no OrganiLab 3D, a plataforma irmã. Para treinar com as cartas, abra os <a href="index.html#/desafios">Desafios</a>.</p></div>`;
  },

  /* uma pergunta no meio do texto */
  perg(el, b, C){ pergunta(el, b.q, C, ok => { if (ok) C.fez("perg"); }); el.classList.add("questao"); },

  /* tabela calculada pela estrutura: polaridade, forças e água */
  comparar(el, b, C){
    const L = b.l.map(id => C.ctx.est(id));
    el.innerHTML = `<div class="rola"><table class="tab"><thead><tr><th scope="col">Molécula</th><th scope="col">Polaridade</th><th scope="col">Forças entre as moléculas</th><th scope="col">Ebulição</th></tr></thead><tbody>${L.map(m => { const p = props(m), v = temp(m, "pe"); return `<tr><th scope="row">${esc(m.nome)}</th><td>${p.polaridade}</td><td>${p.forcas}</td><td>${v === null ? "—" : T(v)}</td></tr>`; }).join("")}</tbody></table></div>`;
  }
};

/* ---------- perguntas ----------
   {p, op:[certa, …], ex, m?: estrutura mostrada, n?: "superior"}  a primeira alternativa é a certa (a ordem é sorteada)
   {t:"est", p, op:[ids], ex}  escolher entre estruturas        {t:"achar", m, f, p?, ex}  tocar na função dentro da estrutura */
export function pergunta(el, q, C, resp, i = null){
  const aoResponder = ok => { document.dispatchEvent(new CustomEvent("qo:resposta", { detail: !!ok })); resp(ok); }; // o mascote e os sons reagem
  const lim = t => String(t).replace(/<[^>]+>/g, ""), LET = "ABCDEF";
  const cab = q2 => `<div class="q-cab">${i !== null ? `<p class="q-n"><span>${i + 1}</span> Questão ${i + 1}</p>` : ""}${botaoOuvir(q2, "Ouvir a questão")}</div>`;
  if (q.t === "achar") {
    const m = C.ctx.est(q.m), fs = funcoes(m.d2).filter(f => f.f === q.f), G = preparar(m.d2), alvo = new Set(fs.flatMap(f => f.atomos.filter(a => a === f.centro || G.el[a] !== "C"))); let fim = false;
    el.innerHTML = `${cab(lim(q.p || "Toque no átomo da função pedida."))}<p class="q-p">${q.p || `Toque em um átomo que faça parte da função <b>${FUNCOES[q.f].nome.toLowerCase()}</b>.`}</p><div data-m class="d2-cx"></div><div data-r role="status"></div>`;
    const pinta = (dest, marcas) => tocavel($("[data-m]", el), m.d2, { destaque: dest, marcas, quais: (x, g) => !fim && g.el[x] !== "H", aoTocar: a => { if (fim) return; fim = true; const ok = alvo.has(a); pinta(fs, ok ? {} : { [a]: "#a3231d" }); $("[data-r]", el).innerHTML = retorno(ok, `${q.ex}${ok ? "" : " A função está destacada na estrutura."}`); aoResponder(ok); } });
    pinta([], {}); ligarOuvir(el); return;
  }
  const est = q.t === "est", ops = embaralhar(q.op.map((x, k) => ({ x, ok: k === 0 })));
  const m = q.m && C.ctx.est(q.m);
  const fala = `${lim(q.p)} ${est ? "Escolha uma das estruturas." : ops.map((o, k) => `${LET[k]}: ${lim(o.x)}.`).join(" ")}`;
  el.innerHTML = `${cab(fala)}<p class="q-p">${q.p}</p>${q.fig ? ILUS[q.fig](C) : ""}${m ? `<div class="d2-cx">${desV(m, { modo: q.modo || "linha", rotulo: `Estrutura com fórmula ${m.formula}`, maxEsc: 1.6 }, C)}</div>` : ""}<div class="ops ${est ? "est" : ""}">${ops.map((o, k) => `<button type="button" class="op" data-o="${k}"><span class="op-l" aria-hidden="true">${LET[k]}</span>${est ? desV(C.ctx.est(o.x), { maxEsc: 1.1, rotulo: `Opção ${LET[k]}: estrutura ${C.ctx.cond(C.ctx.est(o.x)) || C.ctx.est(o.x).formula}` }, C) : `<span>${o.x}</span>`}</button>`).join("")}</div><div data-r role="status"></div>`;
  ligarOuvir(el);
  $$("[data-o]", el).forEach(b => b.onclick = () => {
    const o = ops[+b.dataset.o], certa = ops.find(x => x.ok);
    $$("[data-o]", el).forEach((y, k) => { y.disabled = true; y.classList.toggle("certa", ops[k].ok); y.classList.toggle("errada", y === b && !o.ok); });
    if (est) $$("[data-o]", el).forEach((y, k) => { const x = C.ctx.est(ops[k].x); y.insertAdjacentHTML("beforeend", `<span>${esc(x.nome)}</span>`); });
    $("[data-r]", el).innerHTML = `<div class="estado ${o.ok ? "" : "erro"}"><b>${o.ok ? "Certo." : `Não é esta. A resposta é: ${est ? esc(C.ctx.est(certa.x).nome) : certa.x.replace(/\.$/, "")}.`}</b> ${q.ex}</div>${q.ver || est ? galeria(C, q.ver || q.op, q.verT || "Gire as moléculas em 3D") : ""}`; ligarFiguras($("[data-r]", el), C); aoResponder(o.ok);
  });
}
export { CATEGORIAS, plural, SERIES };
