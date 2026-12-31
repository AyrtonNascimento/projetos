/* RadioLab 3D · blocos das unidades da Jornada Nuclear (V4.0, seção 7). Cada passo de uma unidade é uma lista de blocos.
   Regras: números de nuclídeos (A, Z, meia-vida, modos) saem da base pelos marcadores [[...]], nunca escritos à mão;
   toda atividade confere por regra e explica o porquê; todo desenho tem texto equivalente.
   Marcadores no texto: [[n:u-238]] notação · [[nome:u-238]] nome · [[mv:c-14]] meia-vida · [[modos:bi-212]] modos com % */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { meiaVida, PROCESSOS, conferir } from "./motor.js";
import { nota } from "./partida.js";
import { simbolo, nomeElemento } from "./elementos.js";
import { diagrama, cadeiaTexto } from "./diagrama.js";

/* trilhas da seção 3: o nível decide o que aparece (blocos e questões com min ou max) */
export const TRILHAS = [
  { id: "fund", nome: "Ensino Fundamental (anos finais)", nivel: 0, desc: "Introdução: as ideias e os exemplos, com pouca conta." },
  { id: "medio", nome: "Ensino Médio", nivel: 1, desc: "Os conceitos, a notação nuclear e as equações." },
  { id: "tecnico", nome: "Técnico Integrado", nivel: 1, desc: "Como o Ensino Médio, com mais aplicações." },
  { id: "enem", nome: "ENEM e vestibulares", nivel: 2, desc: "Com contas, gráficos e as pegadinhas mais comuns." },
  { id: "superior", nome: "Ensino Superior", nivel: 3, desc: "Com neutrinos, constante de decaimento e energia de ligação." },
  { id: "prof", nome: "Formação de professores", nivel: 3, desc: "Tudo, com notas sobre concepções alternativas e como ensinar." }
];
export const nivelDe = t => (TRILHAS.find(x => x.id === t) || TRILHAS[1]).nivel;
export const vale = (x, nv) => !!x && (x.min === undefined || nv >= x.min) && (x.max === undefined || nv <= x.max);

const pct = p => (p >= 1 ? String(+p.toFixed(2)) : String(+p.toPrecision(3))).replace(".", ",") + " %";
/* troca os marcadores pelos dados da base; marcador sem nuclídeo vira "?" (e o teste acusa) */
export function marcar(D, s){
  return String(s).replace(/\[\[(n|nome|mv|modos|A|Z|N):([a-z0-9-]+)\]\]/g, (m, k, id) => {
    const n = D.porId.get(id); if (!n) return "?";
    if (k === "n") return nota(n); if (k === "nome") return n.nome; if (k === "A") return n.A; if (k === "Z") return n.Z; if (k === "N") return n.N;
    if (k === "mv") return meiaVida(n.meiaVida);
    return (n.modos || []).map(x => `${x.rotulo} (${pct(x.pct)})`).join(" e ") || "nenhum: estável";
  });
}
export const marcadores = s => [...String(s).matchAll(/\[\[(?:n|nome|mv|modos|A|Z|N):([a-z0-9-]+)\]\]/g)].map(m => m[1]);

/* núcleo esquemático: prótons e nêutrons em fileiras, para contar */
export function esquema(A, Z, { col = 15 } = {}){
  const N = A - Z, r = 4.2, g = 10.4, lado = (k, x0, cor) => { let s = ""; for (let i = 0; i < k; i++) s += `<circle cx="${x0 + (i % col) * g + r}" cy="${Math.floor(i / col) * g + r + 22}" r="${r}" fill="${cor}"/>`; return s; };
  const H = Math.ceil(Math.max(Z, N, 1) / col) * g + 30, W = col * g * 2 + 24;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Núcleo esquemático: ${Z} prótons e ${N} nêutrons."><text x="0" y="13" font-size="12" fill="#b3211c" font-weight="700">prótons: ${Z}</text><text x="${col * g + 24}" y="13" font-size="12" fill="#03658f" font-weight="700">nêutrons: ${N}</text>${lado(Z, 0, "#ef4444")}${lado(N, col * g + 24, "#00a9e0")}</svg>`;
}

/* o contexto de uma unidade: base, nível e o registro das atividades feitas */
export function novoC(ctx, nivel, aoFazer){ return { D: ctx.D, nv: nivel, feito: aoFazer || (() => {}), palcos: [], desmontar(){ this.palcos.forEach(p => p && p.destruir && p.destruir()); this.palcos = []; } }; }

const ret = (ok, t) => `<div class="ret ${ok ? "ok" : "erro"}" role="status"><p>${ok ? "✔ " : ""}${t}</p></div>`;
const num = v => v === "" || v == null ? NaN : Number(String(v).replace(/\s/g, "").replace(",", "."));

/* ---------- os blocos ---------- */
const B = {
  txt: (x, C) => `${x.h ? `<h3>${esc(x.h)}</h3>` : ""}<div class="bl-txt">${marcar(C.D, x.t)}</div>`,
  lista: (x, C) => `${x.h ? `<h3>${esc(x.h)}</h3>` : ""}<ul class="bl-lista">${x.l.map(i => `<li>${marcar(C.D, i)}</li>`).join("")}</ul>`,
  obj: (x, C) => `<div class="bl-obj"><h3>Objetivos</h3><ul>${x.l.map(i => `<li>${marcar(C.D, i)}</li>`).join("")}</ul></div>`,
  tab: (x, C) => `${x.h ? `<h3>${esc(x.h)}</h3>` : ""}<div class="bl-tabw"><table class="bl-tab${x.cab.length >= 4 ? " larga" : ""}"><thead><tr>${x.cab.map(c => `<th scope="col">${marcar(C.D, c)}</th>`).join("")}</tr></thead><tbody>${x.l.map(r => `<tr>${r.map((c, i) => i ? `<td>${marcar(C.D, c)}</td>` : `<th scope="row">${marcar(C.D, c)}</th>`).join("")}</tr>`).join("")}</tbody></table></div>${x.nota ? `<p class="dica">${marcar(C.D, x.nota)}</p>` : ""}`,
  eq: (x, C) => `<div class="lousa bl-eq">${x.h ? `<h3>${esc(x.h)}</h3>` : ""}<ol>${x.l.map(e => `<li>${marcar(C.D, e)}</li>`).join("")}</ol>${x.nota ? `<p class="gama">${marcar(C.D, x.nota)}</p>` : ""}</div>`,
  ex: (x, C) => `<div class="bl-ex"><h3>${esc(x.h || "Exemplo resolvido")}</h3>${x.p ? `<p><b>${marcar(C.D, x.p)}</b></p>` : ""}<ol>${x.l.map(e => `<li>${marcar(C.D, e)}</li>`).join("")}</ol></div>`,
  curio: (x, C) => `<aside class="bl-curio"><b>Curiosidade</b><p>${marcar(C.D, x.t)}</p></aside>`,
  alerta: (x, C) => `<aside class="bl-alerta"><b>${esc(x.h || "Atenção")}</b><p>${marcar(C.D, x.t)}</p></aside>`,
  prof: (x, C) => `<aside class="bl-prof"><b>Para quem ensina</b><p>${marcar(C.D, x.t)}</p></aside>`,
  cards: (x, C) => `${x.h ? `<h3>${esc(x.h)}</h3>` : ""}<div class="bl-cards">${x.l.map(([t, d, ic]) => `<article class="bl-card"><h4>${ic ? `<span aria-hidden="true">${ic}</span> ` : ""}${esc(t)}</h4><p>${marcar(C.D, d)}</p></article>`).join("")}</div>`,
  mapa: (x, C) => `<div class="bl-mapa"><h3>${esc(x.h || "Mapa conceitual")}</h3><p class="bl-mapa-c">${marcar(C.D, x.c)}</p><ul>${x.l.map(([t, f]) => `<li><b>${marcar(C.D, t)}</b>${f ? `<span>${marcar(C.D, f)}</span>` : ""}</li>`).join("")}</ul></div>`,
  linha: (x, C) => `<div class="bl-linha"><h3>${esc(x.h || "Linha do tempo")}</h3><ol>${x.l.map(([a, t]) => `<li><b>${esc(a)}</b><span>${marcar(C.D, t)}</span></li>`).join("")}</ol></div>`,
  nuc: (x, C) => { const n = x.id ? C.D.porId.get(x.id) : { A: x.A, Z: x.Z, nome: `${nomeElemento(x.Z)}-${x.A}`, simbolo: simbolo(x.Z) };
    return `<figure class="bl-nuc">${esquema(n.A, n.Z)}<figcaption><b>${esc(n.nome)}</b> ${nota(n)}: Z = ${n.Z} prótons, N = ${n.A - n.Z} nêutrons, A = ${n.A}. Modelo esquemático, fora de escala.</figcaption></figure>`; },
  serie: (x, C) => `<figure class="diag">${x.h ? `<h3>${esc(x.h)}</h3>` : ""}<div style="overflow-x:auto">${diagrama(C.D, x.sid)}</div><figcaption>Vermelho e linha cheia: α. Azul e tracejado: β⁻. Toque num quadrado para abrir a ficha.</figcaption><details class="painel"><summary><b>A série em texto</b></summary>${cadeiaTexto(C.D, x.sid)}</details></figure>`,
  "3d": x => `<div class="c3d-slot bl-3d" data-cena="${x.cena}" data-id="${x.id || ""}" data-sid="${x.sid || ""}" data-tit="${esc(x.h || "")}"></div>`,
  link: (x, C) => `<p class="bl-link"><a class="btn${x.pri ? " pri" : ""}" href="${x.href}">${esc(x.t)}</a>${x.d ? ` <span class="dica">${marcar(C.D, x.d)}</span>` : ""}</p>`,
  /* atividades */
  anz: (x, C) => `<div class="bl-at" data-at="anz"><h3>${esc(x.h || "Conte prótons e nêutrons")}</h3><p class="dica">Preencha Z, N e A de cada nuclídeo. Lembre: A = Z + N.</p>${x.ids.map(id => { const n = C.D.porId.get(id); return `<div class="bl-anz" data-id="${id}"><span class="bl-anz-n">${nota(n)} <small>${esc(n.nome)}</small></span><label class="campo">Z<input inputmode="numeric" data-k="Z"></label><label class="campo">N<input inputmode="numeric" data-k="N"></label><label class="campo">A<input inputmode="numeric" data-k="A"></label></div>`; }).join("")}<button type="button" class="btn peq" data-ok>Conferir</button><div class="bl-r" aria-live="polite"></div></div>`,
  emitir: (x, C) => { const n = C.D.porId.get(x.id), p = PROCESSOS[x.em];
    return `<div class="bl-at" data-at="emitir" data-id="${x.id}" data-em="${x.em}"><h3>${esc(x.h || "Qual é o produto?")}</h3><p>${nota(n)} (${esc(n.nome)}) sofre <b>${p.nome}</b> (${p.rotulo}). Qual é o núcleo que se forma?</p><div class="resp-nuc"><label class="campo">A<input inputmode="numeric" data-k="A"></label><label class="campo">Z<input inputmode="numeric" data-k="Z"></label><label class="campo">Símbolo<input maxlength="3" data-k="s" autocapitalize="characters"></label><button type="button" class="btn peq" data-ok>Conferir</button></div><div class="bl-r" aria-live="polite"></div></div>`; },
  balanco: (x, C) => { const a = C.D.porId.get(x.de), b = C.D.porId.get(x.para);
    return `<div class="bl-at" data-at="balanco" data-de="${x.de}" data-para="${x.para}"><h3>${esc(x.h || "Quantas α e quantas β⁻?")}</h3><p>De ${nota(a)} até ${nota(b)}: quantas emissões α e β⁻?</p><div class="resp-nuc"><label class="campo">α<input inputmode="numeric" data-k="alfa"></label><label class="campo">β⁻<input inputmode="numeric" data-k="betaMenos"></label><button type="button" class="btn peq" data-ok>Conferir</button></div><div class="bl-r" aria-live="polite"></div></div>`; },
  classif: (x, C) => `<div class="bl-at" data-at="classif"><h3>${esc(x.h || "Classifique")}</h3>${x.t ? `<p>${x.t}</p>` : ""}<ol class="bl-cl">${x.l.map(([t], i) => `<li><span>${marcar(C.D, t)}</span><select data-i="${i}" aria-label="Categoria de: ${esc(marcar(C.D, t).replace(/<[^>]+>/g, ""))}"><option value="">— escolha —</option>${x.cats.map((c, k) => `<option value="${k}">${esc(c)}</option>`).join("")}</select></li>`).join("")}</ol><button type="button" class="btn peq" data-ok>Conferir</button><div class="bl-r" aria-live="polite"></div></div>`,
  ordenar: x => `<div class="bl-at" data-at="ordenar"><h3>${esc(x.h || "Coloque em ordem")}</h3>${x.t ? `<p>${x.t}</p>` : ""}<ol class="bl-ord"></ol><button type="button" class="btn peq" data-ok>Conferir</button><div class="bl-r" aria-live="polite"></div></div>`,
  calc: x => `<div class="bl-at" data-at="calc"><h3>${esc(x.h || "Calcule")}</h3><p>${x.p}</p><div class="resp-nuc"><label class="campo">${esc(x.rot || "Resposta")}<input inputmode="decimal" data-k="v"></label>${x.u ? `<span class="bl-u">${esc(x.u)}</span>` : ""}<button type="button" class="btn peq" data-ok>Conferir</button></div><div class="bl-r" aria-live="polite"></div></div>`,
  meiavida: x => `<div class="bl-at bl-mv" data-at="meiavida"><h3>${esc(x.h || "Simulação: o decaimento de muitos núcleos")}</h3><p>${x.t || "Cada quadradinho é um núcleo. A cada meia-vida, cada núcleo tem 50 % de chance de decair, de forma independente. Ninguém sabe qual vai decair; dá para prever só quantos, em média."}</p>
    <div class="linha"><button type="button" class="btn peq pri" data-mv="1">▶ Passar 1 meia-vida</button><button type="button" class="btn peq" data-mv="0">↺ Recomeçar com outro sorteio</button></div>
    <div class="bl-mv-g" aria-hidden="true"></div><p class="bl-mv-t" aria-live="polite"></p><div class="bl-mv-c"></div></div>`
};

/* questão de múltipla escolha com explicação; devolve ok pelo callback */
export function pergunta(el, q, C, aoResponder){
  /* a ordem das alternativas sai do texto da questão: muda de uma questão para outra, mas é sempre a mesma para a mesma questão */
  let h = 7; for (const ch of String(q.p)) h = (h * 31 + ch.charCodeAt(0)) % 2147483646;
  const ordem = embaralhar(q.op.map((o, i) => i), h + 1);
  el.innerHTML = `<p class="q-p">${marcar(C.D, q.p)}</p><div class="ops" role="group">${ordem.map(i => `<button type="button" class="op" data-i="${i}">${marcar(C.D, q.op[i])}</button>`).join("")}</div><div class="bl-r" aria-live="polite"></div>`;
  let feito = false;
  $$(".op", el).forEach(b => b.onclick = () => {
    if (feito) return; feito = true; const i = +b.dataset.i, ok = i === q.c;
    $$(".op", el).forEach(x => { x.disabled = true; if (+x.dataset.i === q.c) x.classList.add("certa"); });
    if (!ok) b.classList.add("errada");
    $(".bl-r", el).innerHTML = ret(ok, `${ok ? "Certo. " : `Não é essa. A resposta é: ${marcar(C.D, q.op[q.c])}. `}${marcar(C.D, q.ex)}`);
    aoResponder(ok);
  });
}

/* ligar as atividades depois de pôr o HTML */
function ligar(el, x, C, chave){
  const at = x.b, r = t => { $(".bl-r", el).innerHTML = t; }, ok = $("[data-ok]", el), v = k => ($(`[data-k="${k}"]`, el) || {}).value;
  if (at === "anz") ok.onclick = () => {
    let erros = [];
    $$(".bl-anz", el).forEach(d => { const n = C.D.porId.get(d.dataset.id), g = k => num($(`[data-k="${k}"]`, d).value);
      if (g("Z") !== n.Z) erros.push(`${n.nome}: Z é o número atômico do ${n.simbolo} (${n.Z})`);
      else if (g("A") !== n.A) erros.push(`${n.nome}: A é o número escrito em cima (${n.A})`);
      else if (g("N") !== n.N) erros.push(`${n.nome}: N = A − Z = ${n.A} − ${n.Z}`); });
    if (!erros.length) C.feito(chave);
    r(ret(!erros.length, erros.length ? `Reveja: ${erros.join("; ")}.` : "Tudo certo: em todos, A = Z + N."));
  };
  if (at === "emitir") ok.onclick = () => {
    const n = C.D.porId.get(x.id), p = PROCESSOS[x.em], A = n.A + p.dA, Z = n.Z + p.dZ, s = simbolo(Z);
    const ga = num(v("A")), gz = num(v("Z")), gs = String(v("s") || "").trim();
    let t = "";
    if (ga !== A) t = `A: a ${p.nome} ${p.dA ? `tira ${-p.dA}` : "não muda o A"}${p.dA ? ` (${n.A} − ${-p.dA} = ${A})` : ""}.`;
    else if (gz !== Z) t = `Z: a ${p.nome} ${p.dZ > 0 ? `soma ${p.dZ}` : `tira ${-p.dZ}`} (${n.Z} ${p.dZ > 0 ? "+" : "−"} ${Math.abs(p.dZ)} = ${Z}).`;
    else if (gs.toLowerCase() !== s.toLowerCase()) t = `A e Z certos. O símbolo vem do Z: Z = ${Z} é o ${String(nomeElemento(Z)).toLowerCase()}, ${s}.`;
    if (!t) C.feito(chave);
    r(ret(!t, t || `${nota(n)} → ${nota({ A, Z, simbolo: s })} + ${p.rotulo}. A e a carga se conservam.`));
  };
  if (at === "balanco") ok.onclick = () => {
    const a = C.D.porId.get(x.de), b = C.D.porId.get(x.para), c = conferir(a, b, { alfa: v("alfa"), betaMenos: v("betaMenos") });
    if (c.certo) C.feito(chave);
    r(ret(c.certo, c.certo ? `${c.balanco.alfa} α e ${c.balanco.betaMenos} β⁻. ${c.balanco.passos.join(" · ")}` : c.dica));
  };
  if (at === "classif") ok.onclick = () => {
    const sels = $$("select", el), err = [];
    sels.forEach(s => { const [t, k, ex] = x.l[+s.dataset.i]; s.classList.remove("certa", "errada"); if (s.value === "") return err.push(null); const bom = +s.value === k; s.classList.add(bom ? "certa" : "errada"); if (!bom) err.push(`${marcar(C.D, t).replace(/<[^>]+>/g, "")}: ${x.cats[k]}${ex ? ` (${ex})` : ""}`); });
    if (err.includes(null)) return r(ret(false, "Escolha uma categoria para cada item."));
    if (!err.length) C.feito(chave);
    r(ret(!err.length, err.length ? `Quase. ${err.join("; ")}.` : x.ok || "Tudo certo."));
  };
  if (at === "ordenar") {
    const lista = $(".bl-ord", el), certa = x.l.map((t, i) => i);
    let ord = embaralhar(certa, x.l.length * 7 + 3);
    const pintar = () => { lista.innerHTML = ord.map((i, p) => `<li><span>${marcar(C.D, x.l[i])}</span><span class="bl-ord-b"><button type="button" class="btn peq" data-s="${p}" aria-label="Subir"${p ? "" : " disabled"}>↑</button><button type="button" class="btn peq" data-d="${p}" aria-label="Descer"${p < ord.length - 1 ? "" : " disabled"}>↓</button></span></li>`).join("");
      $$("[data-s]", lista).forEach(b => b.onclick = () => { const p = +b.dataset.s; [ord[p - 1], ord[p]] = [ord[p], ord[p - 1]]; pintar(); $(`[data-s="${p - 1}"]`, lista)?.focus(); });
      $$("[data-d]", lista).forEach(b => b.onclick = () => { const p = +b.dataset.d; [ord[p + 1], ord[p]] = [ord[p], ord[p + 1]]; pintar(); $(`[data-d="${p + 1}"]`, lista)?.focus(); }); };
    pintar();
    ok.onclick = () => { const bom = ord.every((i, p) => i === p), n = ord.filter((i, p) => i === p).length; if (bom) C.feito(chave); r(ret(bom, bom ? (x.ok || "Ordem certa.") : `${n} de ${ord.length} no lugar certo. ${x.dica || ""}`)); };
  }
  if (at === "calc") ok.onclick = () => {
    const g = num(v("v")), bom = Number.isFinite(g) && Math.abs(g - x.r) <= (x.tol ?? 0);
    if (bom) C.feito(chave);
    r(ret(bom, bom ? marcar(C.D, x.ex) : Number.isFinite(g) ? `${marcar(C.D, x.dica || "Confira a conta.")}` : "Escreva um número."));
  };
  if (at === "meiavida") {
    const N0 = x.n || 100, g = $(".bl-mv-g", el), tx = $(".bl-mv-t", el), cv = $(".bl-mv-c", el);
    let semente = 7, vivos, hist, rnd;
    const novo = () => { let s = (semente = (semente * 48271) % 2147483647); rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; vivos = Array(N0).fill(true); hist = [N0]; pintar(); };
    const pintar = () => {
      g.innerHTML = vivos.map(v => `<i class="${v ? "v" : "d"}"></i>`).join("");
      const k = hist.length - 1, esp = N0 / 2 ** k;
      tx.innerHTML = `Depois de <b>${k}</b> ${k === 1 ? "meia-vida" : "meias-vidas"}: restam <b>${hist[k]}</b> de ${N0} núcleos sem decair. O esperado em média seria ${String(+esp.toFixed(1)).replace(".", ",")}.`;
      const W = 320, H = 150, M = 26, sx = i => M + i * (W - M - 8) / 8, sy = v => H - M - v / N0 * (H - M - 10);
      const teo = Array.from({ length: 9 }, (_, i) => `${sx(i)},${sy(N0 / 2 ** i)}`).join(" "), sim = hist.map((v, i) => `${sx(i)},${sy(v)}`).join(" ");
      cv.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico: núcleos restantes por meia-vida. Simulado: ${hist.join(", ")}."><line x1="${M}" y1="${H - M}" x2="${W - 6}" y2="${H - M}" stroke="#8796a8"/><line x1="${M}" y1="8" x2="${M}" y2="${H - M}" stroke="#8796a8"/>
        <polyline points="${teo}" fill="none" stroke="#8796a8" stroke-dasharray="4 4" stroke-width="2"/><polyline points="${sim}" fill="none" stroke="#b3211c" stroke-width="2.6"/>${hist.map((v, i) => `<circle cx="${sx(i)}" cy="${sy(v)}" r="3.5" fill="#b3211c"/>`).join("")}
        <text x="${W / 2}" y="${H - 6}" text-anchor="middle" font-size="11" fill="#47566a">meias-vidas</text><text x="4" y="14" font-size="11" fill="#47566a">${N0}</text></svg><p class="dica">Linha vermelha: a sua simulação. Tracejado cinza: N₀ ÷ 2ⁿ, a média esperada.</p>`;
    };
    $$("[data-mv]", el).forEach(b => b.onclick = () => {
      if (b.dataset.mv === "0") { semente += 101; return novo(); }
      if (hist.length > 8) { tx.innerHTML += " Chega de meias-vidas por aqui: recomece com outro sorteio."; return; }
      vivos = vivos.map(v => v && rnd() >= 0.5); hist.push(vivos.filter(Boolean).length); pintar();
      if (hist.length >= 4) C.feito(chave);
    });
    novo();
  }
}
function embaralhar(l, s){ const a = l.slice(); let x = s; for (let i = a.length - 1; i > 0; i--) { x = (x * 16807) % 2147483647; const j = x % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } if (a.every((v, i) => v === i) && a.length > 1) [a[0], a[1]] = [a[1], a[0]]; return a; }

/* põe uma lista de blocos num elemento; o 3D carrega quando aparece */
export function montarBlocos(el, lista, C, prefixo = "b"){
  const bl = (lista || []).filter(x => vale(x, C.nv));
  el.innerHTML = bl.map((x, i) => `<section class="bl blk-${x.b}" data-k="${i}">${(B[x.b] || (() => `<p class="vazio">Bloco desconhecido: ${esc(x.b)}</p>`))(x, C)}</section>`).join("");
  bl.forEach((x, i) => { const s = el.querySelector(`[data-k="${i}"]`); if (s.querySelector("[data-ok], [data-mv], .bl-ord")) ligar(s, x, C, `${prefixo}${i}`); });
  const slots = $$(".bl-3d", el);
  if (slots.length) Promise.all([import("./palco3d.js"), import("./cenas3d.js")]).then(([Pc, Cn]) => {
    for (const s of slots) {
      if (!s.isConnected) continue;
      const cena = s.dataset.cena, D = C.D, id = s.dataset.id, sid = s.dataset.sid;
      const itens = cena === "serie" ? [{ rot: D.series.find(z => z.id === sid).nome, f: Cn.cSerie, a: { D, sid } }]
        : cena === "carta" ? [{ rot: "Todos", f: Cn.cCarta, a: { D } }]
        : id.split(",").filter(k => D.porId.has(k)).map(k => ({ rot: D.porId.get(k).nome, f: Cn.cNucleo, a: { D, id: k } }));
      C.palcos.push(Pc.montarCena(s, { titulo: s.dataset.tit || (cena === "serie" ? "A série em 3D" : cena === "carta" ? "A carta dos nuclídeos em 3D" : "O núcleo e as emissões em 3D"), itens }));
    }
  }).catch(e => slots.forEach(s => { s.innerHTML = `<p class="vazio">O 3D não carregou neste aparelho (${esc(e.message)}). O desenho e o texto acima trazem a mesma informação.</p>`; }));
  return bl.filter(x => ["anz", "emitir", "balanco", "classif", "ordenar", "calc", "meiavida"].includes(x.b)).length;
}
export const ATIVIDADES = ["anz", "emitir", "balanco", "classif", "ordenar", "calc", "meiavida"];
