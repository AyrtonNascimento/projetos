/* =========================================================
   Construtor de moléculas orgânicas
   Toque num átomo para ligar outro a ele, ou arraste de um átomo a outro. O H entra sozinho.
   A estrutura errada pode ser desenhada (errar faz parte), mas nunca é aceita: fica marcada e explicada.
   ========================================================= */
import { $, $$, esc, toast, msgErro } from "../../geometriamolecular/js/util.js";
import { verificar, preparar, funcoes, formula, massaMolar, cadeia, FUNCOES, NOME_EL } from "./estrutura.js";
import { nomear } from "./nomenclatura.js";
import { pecas, limites, ESTILO_LIG, ESTILO_TXT, U } from "./desenho2d.js";
import { carregarOCL, arrumar2D, gerar3D, paraOCL, idcode } from "./quim3d.js";
import { suporta3D, controles, ligarControles, explicador } from "./molecula.js";
import { UNIDADES, carregarUnidade } from "./conteudo/indice.js";

const A60 = Math.PI / 3, copia = m => ({ atomos: m.atomos.map(a => ({ ...a })), ligacoes: m.ligacoes.map(l => ({ ...l })) });
export const cadeiaNormal = n => ({ atomos: Array.from({ length: n }, (_, i) => ({ el: "C", x: i * 0.866, y: i % 2 ? -0.5 : 0 })), ligacoes: Array.from({ length: n - 1 }, (_, i) => ({ a: i, b: i + 1, ordem: 1 })) });
const anel = (n, dup) => { const r = 0.5 / Math.sin(Math.PI / n); return { atomos: Array.from({ length: n }, (_, i) => ({ el: "C", x: r * Math.sin(2 * Math.PI * i / n), y: -r * Math.cos(2 * Math.PI * i / n) })), ligacoes: Array.from({ length: n }, (_, i) => ({ a: i, b: (i + 1) % n, ordem: dup && i % 2 === 0 ? 2 : 1 })) }; };

/* Grupos: átomos a partir do ponto de ligação. [elemento, ângulo relativo (graus), pai, ordem, carga] · pai -1 = átomo tocado */
const GRUPOS = {
  oh: ["–OH", "Hidroxila", [["O", 0, -1, 1]]], carbonila: ["C=O", "Carbonila: põe um O com ligação dupla no carbono tocado", [["O", 0, -1, 2]]],
  cho: ["–CHO", "Aldeído", [["C", 0, -1, 1], ["O", 60, 0, 2]]], cooh: ["–COOH", "Carboxila", [["C", 0, -1, 1], ["O", 60, 0, 2], ["O", -60, 0, 1]]],
  coo: ["–COO–CH₃", "Éster", [["C", 0, -1, 1], ["O", 60, 0, 2], ["O", -60, 0, 1], ["C", 0, 2, 1]]], o: ["–O–CH₃", "Éter", [["O", 0, -1, 1], ["C", 60, 0, 1]]],
  nh2: ["–NH₂", "Amina", [["N", 0, -1, 1]]], conh2: ["–CONH₂", "Amida", [["C", 0, -1, 1], ["O", 60, 0, 2], ["N", -60, 0, 1]]],
  cn: ["–C≡N", "Nitrila", [["C", 0, -1, 1], ["N", 0, 0, 3]]], no2: ["–NO₂", "Nitro", [["N", 0, -1, 1, 1], ["O", 60, 0, 2], ["O", -60, 0, 1, -1]]],
  sh: ["–SH", "Tiol", [["S", 0, -1, 1]]], s: ["–S–CH₃", "Sulfeto", [["S", 0, -1, 1], ["C", 60, 0, 1]]],
  so3h: ["–SO₃H", "Ácido sulfônico", [["S", 0, -1, 1], ["O", 90, 0, 2], ["O", -90, 0, 2], ["O", 0, 0, 1]]], ch3: ["–CH₃", "Metil (ramo)", [["C", 0, -1, 1]]], fenil: ["Fenil", "Anel benzênico", null]
};

const ramificada = m => cadeia(m)[0] === "aberta" && cadeia(m)[1] === "ramificada", temF = (m, ...f) => funcoes(m).some(x => f.includes(x.f));
const soCH = m => m.atomos.every(a => a.el === "C" || a.el === "H"), nC = m => m.atomos.filter(a => a.el === "C").length;
/* Desafios: critérios conferidos na estrutura de verdade. A valência correta é sempre o primeiro. */
export const DESAFIOS = [
  { id: "seis", t: "Cadeia com seis carbonos", p: "Monte uma cadeia aberta com seis carbonos ligados em sequência, sem ramos e sem outros elementos.", c: [["Tem exatamente 6 carbonos", m => nC(m) === 6], ["Só tem C e H", soCH], ["A cadeia é aberta e normal", m => cadeia(m)[0] === "aberta" && cadeia(m)[1] === "normal"]] },
  { id: "alcool", t: "Álcool de cadeia normal", p: "Monte um álcool de cadeia normal com três carbonos ou mais.", c: [["Tem a função álcool, e só ela", m => temF(m, "alcool") && funcoes(m).every(f => f.f === "alcool")], ["Tem 3 carbonos ou mais", m => nC(m) >= 3], ["A cadeia é aberta e normal", m => cadeia(m)[0] === "aberta" && cadeia(m)[1] === "normal"]] },
  { id: "ramo", t: "De normal a ramificada", p: "O pentano está na lousa. Mude as ligações para obter um isômero: a mesma fórmula, C₅H₁₂, com cadeia ramificada.", ini: () => cadeiaNormal(5), c: [["A fórmula continua C₅H₁₂", m => formula(m) === "C₅H₁₂"], ["A cadeia é ramificada", ramificada]] },
  { id: "cetona", t: "Inserir uma cetona", p: "O butano está na lousa. Transforme-o em uma cetona de quatro carbonos. Lembre: a carbonila da cetona fica entre dois carbonos.", ini: () => cadeiaNormal(4), c: [["Tem a função cetona", m => temF(m, "cetona")], ["Tem 4 carbonos", m => nC(m) === 4]] },
  { id: "ester", t: "Montar um éster", p: "Monte um éster qualquer, com a carbonila ligada a um oxigênio que também se liga a outro carbono.", c: [["Tem a função éster", m => temF(m, "ester")]] },
  { id: "amina", t: "Amina secundária", p: "Monte uma amina em que o nitrogênio esteja ligado a exatamente dois carbonos.", c: [["Tem a função amina", m => temF(m, "amina")], ["O nitrogênio se liga a dois carbonos", m => funcoes(m).some(f => f.f === "amina" && f.classe === "Secundária")]] },
  { id: "mista", t: "Duas funções na mesma molécula", p: "Monte uma molécula que tenha, ao mesmo tempo, duas funções orgânicas diferentes.", c: [["Tem duas funções diferentes ou mais", m => new Set(funcoes(m).map(f => f.f).filter(Boolean)).size >= 2]] },
  { id: "erro", t: "Encontrar e corrigir o erro", p: "Esta estrutura tem um carbono com ligações demais. Encontre-o e corrija, sem apagar o oxigênio.", ini: () => ({ atomos: [...cadeiaNormal(4).atomos, { el: "O", x: 0.866, y: -1.5 }, { el: "C", x: 0, y: 1 }], ligacoes: [{ a: 0, b: 1, ordem: 2 }, { a: 1, b: 2, ordem: 1 }, { a: 2, b: 3, ordem: 1 }, { a: 1, b: 4, ordem: 2 }, { a: 0, b: 5, ordem: 1 }] }), c: [["O oxigênio continua na molécula", m => m.atomos.some(a => a.el === "O")], ["Continua com 5 carbonos", m => nC(m) === 5]] }
];
/* resultado de um desafio: [{texto, ok}] */
export function conferir(d, m){
  const ok = m.atomos.length > 0 && !verificar(m).some(e => e.nivel === "erro");
  return [["Todas as valências estão certas e a molécula é uma só", () => ok], ...d.c].map(([texto, f]) => ({ texto, ok: ok ? !!f(m) : false }));
}

let guardada = null; // a estrutura continua na lousa ao trocar de página

/* emb = construtor dentro da aula ao vivo: { m, aoMudar(m) }. Sem cabeçalho nem lista de desafios; devolve também definir(m) e atual() */
export async function montar(el, ctx, [id, un], emb = null){
  let m = emb ? copia(emb.m) : guardada || { atomos: [], ligacoes: [] }, hist = [], fut = [], elem = "C", ordem = 1, modo = "ligar", grupo = null, nome = null, dest = null, desafio = null, vista = [-200, -140, 400, 280], visor = null, carregando = false, foraDoAr = false;
  if (id && ctx.D.porId.has(id)) m = copia(ctx.D.porId.get(id).d2);
  // #/construtor/u/<unidade>: abre já no desafio da unidade de estudo
  const info = id === "u" ? UNIDADES.find(u => u.id === un) : null, dU = info && (await carregarUnidade(un)).desafio;
  if (dU) { await ctx.estruturas(); desafio = { ...dU, id: "u-" + un, volta: `#/unidade/${un}/5`, ini: dU.ini && (() => copia(ctx.est(dU.ini).d2)) }; m = desafio.ini ? desafio.ini() : { atomos: [], ligacoes: [] }; }
  const tem3D = suporta3D();
  const bt = (d, v, t, tit, cls = "") => `<button type="button" class="ferr ${cls}" data-${d}="${v}" title="${esc(tit)}" aria-label="${esc(tit)}">${t}</button>`;
  el.innerHTML = `${emb ? "" : `<div class="cab"><h1>Construtor</h1><p>Escolha um elemento e toque na lousa. Depois, toque em um átomo para ligar outro a ele, ou arraste de um átomo até outro. Os hidrogênios que faltam entram sozinhos.</p></div>`}
  <div class="ct"><div>
    <div class="ct-barra" role="group" aria-label="Elemento"><span class="rot">Elemento</span>${["C", "H", "O", "N", "S"].map(e => bt("el", e, e, NOME_EL[e][0].toUpperCase() + NOME_EL[e].slice(1), "el el-" + e)).join("")}
      ${bt("or", 1, "Simples", "Ligação simples")}${bt("or", 2, "Dupla", "Ligação dupla")}${bt("or", 3, "Tripla", "Ligação tripla")}</div>
    <div class="ct-barra" role="group" aria-label="Ferramenta"><span class="rot">Ação</span>${bt("mo", "ligar", "Ligar", "Ligar átomos")}${bt("mo", "trocar", "Trocar", "Trocar o elemento do átomo tocado")}${bt("mo", "mover", "Mover", "Arrastar átomos")}${bt("mo", "apagar", "Apagar", "Apagar átomo ou ligação")}
      <button type="button" class="ferr" id="ctV" title="Desfazer (Ctrl+Z)">Desfazer</button><button type="button" class="ferr" id="ctR" title="Refazer (Ctrl+Y)">Refazer</button><button type="button" class="ferr" id="ctL">Limpar</button></div>
    <div class="lousa"><svg id="ctS" role="group" aria-label="Lousa do construtor"></svg><div class="vazia" id="ctE"><p>A lousa está vazia.<br>Toque aqui para pôr o primeiro átomo, ou comece por uma cadeia pronta.</p></div>
      <div class="ct-zoom"><button type="button" class="ferr" id="ctM" aria-label="Afastar">−</button><button type="button" class="ferr" id="ctP" aria-label="Aproximar">+</button><button type="button" class="ferr" id="ctA" title="Redesenhar com ângulos e distâncias regulares">Arrumar</button></div></div>
    <p class="dica" id="ctD" role="status" style="margin:8px 0 12px"></p>
    <div class="ct-barra" role="group" aria-label="Grupos"><span class="rot">Grupos</span>${Object.entries(GRUPOS).map(([k, g]) => bt("gr", k, g[0], g[1])).join("")}</div>
    <div class="ct-barra" role="group" aria-label="Cadeias prontas"><span class="rot">Começar</span><label class="sr" for="ctN">Número de carbonos da cadeia</label><select id="ctN" class="ferr">${[2, 3, 4, 5, 6, 7, 8].map(n => `<option value="${n}" ${n === 4 ? "selected" : ""}>${n} carbonos</option>`).join("")}</select><button type="button" class="ferr" data-ini="cadeia">Cadeia normal</button><button type="button" class="ferr" data-ini="benzeno">Benzeno</button><button type="button" class="ferr" data-ini="ciclo">Cicloexano</button></div>
    <section class="painel" id="ct3" style="margin-top:16px" hidden><h2 style="margin-bottom:10px">Modelo 3D da sua molécula</h2><div class="palco" id="ctPal"><div class="visor" id="ctVis"></div></div>${controles()}${emb ? "" : `<p class="linha"><a class="btn" href="#/ra/minha">Ver em RA</a><a class="btn" href="#/rv/minha">Ver em RV</a></p>`}</section>
  </div>
  <div class="lado">
    <section class="painel" aria-live="polite"><h2>Conferência</h2><div id="ctC"></div><dl class="dados" id="ctF"></dl><p class="linha" style="margin:14px 0 0"><button type="button" class="btn pri" id="ctB3">Ver em 3D</button><button type="button" class="btn" id="ctBN">Pedir o nome</button></p></section>
    <section class="painel" id="ctNp" aria-live="polite" hidden><h2>Nome</h2><div id="ctNt"></div></section>
    ${emb ? "" : `<section class="painel"><h2>Desafios</h2><div id="ctX"></div></section>`}
  </div></div>`;

  const S = $("#ctS"), valido = () => m.atomos.length > 0 && !verificar(m).some(e => e.nivel === "erro");
  const mudar = f => { const antes = copia(m); if (f() === false) { m = antes; return; } hist.push(antes); if (hist.length > 80) hist.shift(); fut = []; depois(); };
  const guardar = () => { if (emb) emb.aoMudar(copia(m)); else guardada = m; };
  const depois = () => { nome = null; dest = null; guardar(); ctx.minha = null; $("#ct3").hidden = true; $("#ctNp").hidden = true; seguir(); desenhar(); painel(); };
  const seguir = () => { const b = limites(m, 24); if (b[0] < vista[0] || b[1] < vista[1] || b[0] + b[2] > vista[0] + vista[2] || b[1] + b[3] > vista[1] + vista[3]) enquadrar(); }; // a molécula nunca cresce para fora da lousa

  /* ---------- geometria do desenho ---------- */
  const px = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(S.getScreenCTM().inverse()); return [p.x / U, p.y / U]; };
  function anguloLivre(i){ // direção mais vazia em volta do átomo; numa ponta, faz zigue-zague de 120°
    const G = preparar(m), v = G.viz[i].map(x => Math.atan2(m.atomos[x.j].y - m.atomos[i].y, m.atomos[x.j].x - m.atomos[i].x));
    if (!v.length) return -A60 / 2;
    if (v.length === 1) {
      const x = G.viz[i][0], reta = x.ordem === 3 || ordem === 3 || (x.ordem === 2 && ordem === 2);
      if (reta) return v[0] + Math.PI;
      const viz2 = G.viz[x.j].find(y => y.j !== i), op = [v[0] + 2 * A60, v[0] - 2 * A60];
      if (!viz2) return Math.cos(op[0]) >= Math.cos(op[1]) ? op[0] : op[1];
      const longe = a => Math.hypot(m.atomos[i].x + Math.cos(a) - m.atomos[viz2.j].x, m.atomos[i].y + Math.sin(a) - m.atomos[viz2.j].y);
      return longe(op[0]) > longe(op[1]) ? op[0] : op[1];
    }
    v.sort((a, b) => a - b); let melhor = 0, larg = -1;
    v.forEach((a, k) => { const b = k + 1 < v.length ? v[k + 1] : v[0] + 2 * Math.PI; if (b - a > larg + 1e-6) { larg = b - a; melhor = (a + b) / 2; } });
    return melhor;
  }
  const lig = (a, b) => m.ligacoes.find(l => (l.a === a && l.b === b) || (l.a === b && l.b === a));
  const perto = (x, y, d = 0.35) => m.atomos.findIndex(a => Math.hypot(a.x - x, a.y - y) < d);
  function crescer(i, ang = anguloLivre(i), e = elem, o = e === "H" ? 1 : ordem){
    const a = m.atomos[i]; let x = a.x + Math.cos(ang), y = a.y + Math.sin(ang);
    for (let t = 0; t < 8 && perto(x, y) >= 0; t++) { const g = ang + (t % 2 ? 1 : -1) * (Math.floor(t / 2) + 1) * Math.PI / 6; x = a.x + Math.cos(g); y = a.y + Math.sin(g); }
    m.atomos.push({ el: e, x, y }); m.ligacoes.push({ a: i, b: m.atomos.length - 1, ordem: o }); return m.atomos.length - 1;
  }
  function porGrupo(k, i){
    const base = i === null ? null : m.atomos[i];
    if (k === "fenil") {
      const ang = base ? anguloLivre(i) : 0, r = anel(6, true), cx = base ? base.x + 2 * Math.cos(ang) : 0, cy = base ? base.y + 2 * Math.sin(ang) : 0, n0 = m.atomos.length, giro = ang - Math.PI / 2; // o átomo 0 do anel fica virado para a cadeia
      r.atomos.forEach(a => m.atomos.push({ el: "C", x: cx + a.x * Math.cos(giro) - a.y * Math.sin(giro), y: cy + a.x * Math.sin(giro) + a.y * Math.cos(giro) }));
      r.ligacoes.forEach(l => m.ligacoes.push({ a: l.a + n0, b: l.b + n0, ordem: l.ordem }));
      if (base) { const p = m.atomos.slice(n0).map((a, j) => [Math.hypot(a.x - base.x, a.y - base.y), j + n0]).sort((a, b) => a[0] - b[0])[0][1]; m.ligacoes.push({ a: i, b: p, ordem: 1 }); }
      return;
    }
    const ang0 = base ? anguloLivre(i) : 0, ids = [], angs = [];
    GRUPOS[k][2].forEach(([e, g, pai, o, q]) => {
      const p = pai < 0 ? i : ids[pai], de = pai < 0 ? ang0 : angs[pai] + g * Math.PI / 180;
      const a = p === null ? { x: 0, y: 0 } : m.atomos[p];
      m.atomos.push({ el: e, x: p === null ? 0 : a.x + Math.cos(de), y: p === null ? 0 : a.y + Math.sin(de), ...(q ? { q } : {}) });
      ids.push(m.atomos.length - 1); angs.push(de);
      if (p !== null) m.ligacoes.push({ a: p, b: m.atomos.length - 1, ordem: o });
    });
  }
  function apagarAtomo(i){
    const n = preparar(m);
    if (n.q[i]) { // o grupo nitro só existe inteiro
      const N = n.q[i] > 0 ? i : n.viz[i].find(x => n.q[x.j] > 0)?.j, s = N === undefined ? [i] : [N, ...n.viz[N].filter(x => n.el[x.j] === "O").map(x => x.j)];
      return tirar(new Set(s));
    }
    const s = new Set([i]); n.viz[i].forEach(x => { if (n.el[x.j] === "H") s.add(x.j); }); tirar(s);
  }
  function tirar(s){
    const novo = new Map(); let k = 0; m.atomos.forEach((_, i) => { if (!s.has(i)) novo.set(i, k++); });
    m = { atomos: m.atomos.filter((_, i) => !s.has(i)), ligacoes: m.ligacoes.filter(l => !s.has(l.a) && !s.has(l.b)).map(l => ({ ...l, a: novo.get(l.a), b: novo.get(l.b) })) };
  }

  /* ---------- ações ---------- */
  function tocarAtomo(i){
    if (modo === "apagar") return mudar(() => apagarAtomo(i));
    if (modo === "grupo") return mudar(() => porGrupo(grupo, i));
    if (modo === "trocar") { if (m.atomos[i].q) return toast("Este átomo faz parte do grupo nitro. Apague o grupo para trocar.", "erro"); return m.atomos[i].el === elem ? null : mudar(() => { m.atomos[i].el = elem; }); }
    if (modo === "ligar") mudar(() => { crescer(i); });
  }
  function tocarLigacao(k){
    const l = m.ligacoes[k];
    if (modo === "apagar") return mudar(() => { m.ligacoes.splice(k, 1); });
    if (m.atomos[l.a].q || m.atomos[l.b].q) { if (m.atomos[l.a].q && m.atomos[l.b].q || l.ordem === 2) return toast("As ligações do grupo nitro são fixas.", "info"); }
    mudar(() => { l.ordem = l.ordem === ordem ? l.ordem % 3 + 1 : ordem; });
  }
  function tocarVazio(x, y){
    if (modo === "ligar" || modo === "trocar") return mudar(() => { m.atomos.push({ el: elem, x, y }); });
    if (modo === "grupo") { if (m.atomos.length) return toast("Toque em um átomo da molécula para ligar o grupo a ele.", "info"); mudar(() => porGrupo(grupo, null)); }
  }

  /* ---------- desenho ---------- */
  function enquadrar(){
    if (!S.clientWidth || !S.clientHeight) return; // fora da tela
    const b = limites(m, 70), larg = Math.max(S.clientWidth * 0.62, 260), k = Math.max(b[2] / larg, b[3] / (larg * S.clientHeight / S.clientWidth), 1), w = larg * k, h = w * S.clientHeight / (S.clientWidth || 1);
    vista = [b[0] + b[2] / 2 - w / 2, b[1] + b[3] / 2 - h / 2, w, h];
  }
  function desenhar(fio = null){
    const ers = verificar(m), maus = new Set(ers.filter(e => e.nivel === "erro").flatMap(e => e.atomos)), G = preparar(m);
    const p = pecas(m, { destaque: dest || [], numeros: nome && nome.ok ? nome.locantes : null, comH: m.atomos.length < 2 });
    const foco = document.activeElement && S.contains(document.activeElement) ? document.activeElement.getAttribute("data-k") : null;
    S.setAttribute("viewBox", vista.map(x => x.toFixed(1)).join(" "));
    const X = i => (m.atomos[i].x * U).toFixed(1), Y = i => (m.atomos[i].y * U).toFixed(1);
    S.innerHTML = p.fundo + `<g ${ESTILO_LIG}>${p.ligacoes}</g><g ${ESTILO_TXT}>${p.atomos}</g>` + [...maus].map(i => `<circle class="mau" cx="${X(i)}" cy="${Y(i)}" r="18"/>`).join("")
      + m.ligacoes.map((l, k) => `<line class="alvo-l" data-l="${k}" data-k="l${k}" tabindex="0" role="button" aria-label="Ligação ${["", "simples", "dupla", "tripla"][l.ordem]} entre ${NOME_EL[G.el[l.a]]} ${l.a + 1} e ${NOME_EL[G.el[l.b]]} ${l.b + 1}" x1="${X(l.a)}" y1="${Y(l.a)}" x2="${X(l.b)}" y2="${Y(l.b)}"/>`).join("")
      + m.atomos.map((a, i) => `<circle class="alvo" data-a="${i}" data-k="a${i}" tabindex="0" role="button" aria-label="${NOME_EL[a.el]} ${i + 1}, ${G.h[i]} H, ${G.soma[i] + G.hImp[i]} ligações${maus.has(i) ? ", com erro de valência" : ""}" cx="${X(i)}" cy="${Y(i)}" r="16"/>`).join("")
      + (fio ? `<line class="fio" x1="${fio[0] * U}" y1="${fio[1] * U}" x2="${fio[2] * U}" y2="${fio[3] * U}"/>` : "");
    if (foco) S.querySelector(`[data-k="${foco}"]`)?.focus();
    $("#ctE").hidden = m.atomos.length > 0;
    $$("[data-el]", el).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.el === elem)));
    $$("[data-or]", el).forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.or === ordem)));
    $$("[data-mo]", el).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.mo === modo)));
    $$("[data-gr]", el).forEach(b => b.setAttribute("aria-pressed", String(modo === "grupo" && b.dataset.gr === grupo)));
    $("#ctV").disabled = !hist.length; $("#ctR").disabled = !fut.length; $("#ctL").disabled = !m.atomos.length;
    $("#ctD").textContent = { ligar: `Ligar: toque em um átomo para acrescentar ${NOME_EL[elem]} com ligação ${["", "simples", "dupla", "tripla"][elem === "H" ? 1 : ordem]}. Toque em uma ligação para mudar o tipo dela.`, trocar: `Trocar: toque em um átomo para transformá-lo em ${NOME_EL[elem]}.`, mover: "Mover: arraste um átomo, ou o fundo para deslocar tudo.", apagar: "Apagar: toque em um átomo ou em uma ligação.", grupo: grupo ? `${GRUPOS[grupo][1]}: toque no átomo que vai receber o grupo.` : "" }[modo];
  }
  function painel(){
    const ers = verificar(m), er = ers.filter(e => e.nivel === "erro"), av = ers.filter(e => e.nivel === "aviso"), C = $("#ctC");
    $("#ctB3").disabled = $("#ctBN").disabled = !m.atomos.length || er.length > 0; $("#ctB3").hidden = !tem3D;
    if (!m.atomos.length) { C.innerHTML = `<div class="estado neutro">Monte uma estrutura para ver a conferência.</div>`; $("#ctF").innerHTML = ""; return; }
    C.innerHTML = er.length ? er.slice(0, 3).map(e => `<div class="estado erro"><b>${esc(e.texto)}</b><p>${esc(e.dica)}</p></div>`).join("") + (er.length > 3 ? `<p class="dica">E mais ${er.length - 3}.</p>` : "")
      : `<div class="estado"><b>Estrutura válida.</b> Todas as valências estão completas.</div>` + av.map(e => `<div class="estado aviso"><b>${esc(e.texto)}</b><p>${esc(e.dica)}</p></div>`).join("");
    if (er.length) { $("#ctF").innerHTML = ""; return; }
    const fs = funcoes(m), ids = [...new Set(fs.map(f => f.f).filter(Boolean))], semF = fs.filter(f => !f.f);
    $("#ctF").innerHTML = `<dt>Fórmula</dt><dd>${formula(m)}</dd><dt>Massa molar</dt><dd>${massaMolar(m).toFixed(2).replace(".", ",")} g/mol</dd><dt>Cadeia</dt><dd>${m.atomos.some(a => a.el === "C") ? cadeia(m).join(", ") : "não há"}</dd>
      <dt>Funções</dt><dd>${ids.length ? `<span class="fs-l" style="margin:0">${ids.map(f => { const cl = [...new Set(fs.filter(x => x.f === f && x.classe).map(x => x.classe.toLowerCase()))]; return `<button type="button" class="fn cat-${FUNCOES[f].cat}" data-df="${f}" aria-pressed="${!!(dest && dest[0] && dest[0].f === f)}">${FUNCOES[f].nome}${cl.length ? ` (${cl.join(", ")})` : ""}</button>`; }).join("")}</span>` : soCH(m) ? "hidrocarboneto (só C e H)" : "nenhuma das estudadas aqui"}${semF.length ? `<span class="dica" style="display:block">Há também: ${[...new Set(semF.map(f => f.texto))].join(", ")}.</span>` : ""}</dd>`;
    $$("[data-df]", el).forEach(b => b.onclick = () => { const f = b.dataset.df; dest = dest && dest[0] && dest[0].f === f ? null : funcoes(m).filter(x => x.f === f); desenhar(); painel(); });
  }

  /* ---------- eventos da lousa ---------- */
  const dedos = new Map(); let ini = null, pinca = null;
  S.addEventListener("pointerdown", e => {
    if (e.button) return; e.preventDefault(); S.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (dedos.size === 2) { const [a, b] = [...dedos.values()]; pinca = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), v: [...vista], c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; if (ini && ini.base) m = ini.base; ini = null; desenhar(); return; }
    const t = e.target, [x, y] = px(e);
    ini = { a: t.dataset.a !== undefined ? +t.dataset.a : null, l: t.dataset.l !== undefined ? +t.dataset.l : null, x, y, cx: e.clientX, cy: e.clientY, mov: false, v: [...vista] };
  });
  S.addEventListener("pointermove", e => {
    if (dedos.has(e.pointerId)) dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinca && dedos.size === 2) { const [a, b] = [...dedos.values()], k = Math.min(4, Math.max(0.25, pinca.d / (Math.hypot(a[0] - b[0], a[1] - b[1]) || 1))), f = pinca.v[2] / S.clientWidth, dx = ((a[0] + b[0]) / 2 - pinca.c[0]) * f * k, dy = ((a[1] + b[1]) / 2 - pinca.c[1]) * f * k; vista = [pinca.v[0] + pinca.v[2] * (1 - k) / 2 - dx, pinca.v[1] + pinca.v[3] * (1 - k) / 2 - dy, pinca.v[2] * k, pinca.v[3] * k]; desenhar(); return; }
    if (!ini) return;
    if (!ini.mov && Math.hypot(e.clientX - ini.cx, e.clientY - ini.cy) < 8) return;
    ini.mov = true; const [x, y] = px(e);
    if (modo === "mover" && ini.a !== null) { if (!ini.base) ini.base = copia(m); m.atomos[ini.a].x = x; m.atomos[ini.a].y = y; desenhar(); }
    else if (ini.a !== null && modo === "ligar") { const o = perto(x, y, 0.42), a = m.atomos[ini.a]; desenhar(o >= 0 && o !== ini.a ? [a.x, a.y, m.atomos[o].x, m.atomos[o].y] : [a.x, a.y, x, y]); }
    else if (ini.a === null && (modo === "mover" || ini.l === null)) { const f = vista[2] / S.clientWidth; vista = [ini.v[0] - (e.clientX - ini.cx) * f, ini.v[1] - (e.clientY - ini.cy) * f, vista[2], vista[3]]; desenhar(); }
  });
  const solta = e => {
    dedos.delete(e.pointerId); if (pinca) { if (!dedos.size) pinca = null; ini = null; return; }
    const q = ini; ini = null; if (!q) return;
    if (e.type === "pointercancel") { if (q.base) m = q.base; desenhar(); return; }
    const [x, y] = px(e);
    if (q.mov) {
      if (modo === "mover" && q.base) { hist.push(q.base); fut = []; guardar(); desenhar(); }
      else if (modo === "ligar" && q.a !== null) {
        const o = perto(x, y, 0.42);
        if (o === q.a) desenhar();
        else if (o >= 0) mudar(() => { const l = lig(q.a, o), or = m.atomos[q.a].el === "H" || m.atomos[o].el === "H" ? 1 : ordem; if (l) { if (m.atomos[l.a].q && m.atomos[l.b].q) return false; l.ordem = or; } else m.ligacoes.push({ a: q.a, b: o, ordem: or }); });
        else { const ang = Math.round(Math.atan2(y - m.atomos[q.a].y, x - m.atomos[q.a].x) / (Math.PI / 12)) * Math.PI / 12; mudar(() => { crescer(q.a, ang); }); }
      }
      return;
    }
    if (q.a !== null) tocarAtomo(q.a); else if (q.l !== null && modo !== "mover") tocarLigacao(q.l); else if (q.l === null) tocarVazio(x, y);
  };
  S.addEventListener("pointerup", solta); S.addEventListener("pointercancel", solta);
  S.addEventListener("wheel", e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.12 : 0.89); }, { passive: false });
  S.addEventListener("keydown", e => {
    const a = e.target.dataset.a, l = e.target.dataset.l; if (a === undefined && l === undefined) return;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); a !== undefined ? tocarAtomo(+a) : tocarLigacao(+l); }
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); mudar(() => { a !== undefined ? apagarAtomo(+a) : m.ligacoes.splice(+l, 1); }); }
  });
  const zoom = k => { const w = Math.min(2400, Math.max(120, vista[2] * k)), r = w / vista[2]; vista = [vista[0] + vista[2] * (1 - r) / 2, vista[1] + vista[3] * (1 - r) / 2, w, vista[3] * r]; desenhar(); };
  $("#ctP").onclick = () => zoom(0.8); $("#ctM").onclick = () => zoom(1.25);

  // arrastar um elemento da barra para a lousa
  $$("[data-el]", el).forEach(b => {
    b.onclick = () => { elem = b.dataset.el; if (!["ligar", "trocar"].includes(modo)) modo = "ligar"; desenhar(); };
    b.addEventListener("pointerdown", e => { b.setPointerCapture(e.pointerId); b._ini = [e.clientX, e.clientY]; });
    b.addEventListener("pointerup", e => {
      if (!b._ini || Math.hypot(e.clientX - b._ini[0], e.clientY - b._ini[1]) < 12) return;
      const r = S.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      elem = b.dataset.el; const [x, y] = px(e), alvo = perto(x, y, 0.6);
      mudar(() => { if (alvo >= 0) crescer(alvo); else m.atomos.push({ el: elem, x, y }); });
    });
  });
  $$("[data-or]", el).forEach(b => b.onclick = () => { ordem = +b.dataset.or; if (modo !== "ligar") modo = "ligar"; desenhar(); });
  $$("[data-mo]", el).forEach(b => b.onclick = () => { modo = b.dataset.mo; desenhar(); });
  $$("[data-gr]", el).forEach(b => b.onclick = () => { modo = "grupo"; grupo = b.dataset.gr; if (!m.atomos.length) { mudar(() => porGrupo(grupo, null)); enquadrar(); } desenhar(); });
  $$("[data-ini]", el).forEach(b => b.onclick = () => { const k = b.dataset.ini; mudar(() => { m = k === "cadeia" ? cadeiaNormal(+$("#ctN").value) : anel(6, k === "benzeno"); }); modo = "ligar"; enquadrar(); desenhar(); });
  const voltar = (de, para) => { if (!de.length) return; para.push(copia(m)); m = de.pop(); depois(); };
  $("#ctV").onclick = () => voltar(hist, fut); $("#ctR").onclick = () => voltar(fut, hist);
  $("#ctL").onclick = () => { mudar(() => { m = { atomos: [], ligacoes: [] }; }); enquadrar(); desenhar(); };
  const tecla = e => { if (!(e.ctrlKey || e.metaKey) || e.target.matches("input,select,textarea")) return; const k = e.key.toLowerCase(); if (k === "z" && !e.shiftKey) { e.preventDefault(); voltar(hist, fut); } else if (k === "y" || (k === "z" && e.shiftKey)) { e.preventDefault(); voltar(fut, hist); } };
  document.addEventListener("keydown", tecla);

  /* biblioteca de química: só baixa quando precisa */
  async function quim(){
    if (!carregando) { carregando = true; toast("Carregando o cálculo de estruturas…", "info", 2500); }
    return carregarOCL();
  }
  $("#ctA").onclick = async () => {
    if (!m.atomos.length) return;
    const base = m;
    try { const OCL = await quim(); if (foraDoAr || base !== m) return; mudar(() => { m = arrumar2D(OCL, m); }); enquadrar(); desenhar(); } catch (e) { msgErro(e); }
  };
  $("#ctB3").onclick = async () => {
    const b = $("#ctB3"), base = m; b.disabled = true; b.textContent = "Calculando…";
    try {
      const OCL = await quim(), mv = await import("./visor.js"); await new Promise(r => setTimeout(r, 30));
      if (foraDoAr || base !== m) return;
      const d3 = gerar3D(OCL, paraOCL(OCL, m).M), n = nomear(m), igual = ctx.D.moleculas.find(x => x.idcode === idcode(OCL, m));
      const mol = { ...d3, id: "minha", nome: igual ? igual.nome : n.ok ? n.nome : "Minha molécula", iupac: n.ok ? n.nome : igual ? igual.iupac : "", formula: formula(m), cadeia: cadeia(m) }; mol.funcoes = funcoes(mol);
      ctx.minha = { id: "minha", nome: mol.nome, iupac: mol.iupac, formula: mol.formula, funcoes: [...new Set(mol.funcoes.map(f => f.f).filter(Boolean))], cadeia: mol.cadeia, usos: "", _3d: mol };
      $("#ct3").hidden = false;
      if (!visor) { visor = new mv.Visor($("#ctVis")); ligarControles($("#ct3"), visor); explicador($("#ctPal"), visor, mv.angulosDe); mv.capturarVisor($("#ctPal"), visor, () => "organica-minha-3d"); }
      visor.mostrar(mol); visor.redimensionar(); visor.enquadrar(); $("#ct3").scrollIntoView({ block: "nearest" });
    } catch (e) { msgErro(new Error("Não foi possível montar o 3D: " + e.message)); }
    finally { if (!foraDoAr) { b.textContent = "Ver em 3D"; painel(); } }
  };
  $("#ctBN").onclick = async () => {
    nome = nomear(m); dest = null; const t = $("#ctNt"), base = m; $("#ctNp").hidden = false;
    t.innerHTML = nome.ok ? `<p class="nome-g">${esc(nome.nome)}</p><p class="dica">Nome sistemático (IUPAC). Os números verdes na lousa são os da cadeia principal.</p><ol class="passos">${nome.passos.map(p => `<li>${esc(p)}</li>`).join("")}</ol>${nome.avisos.map(a => `<div class="estado aviso" style="margin:10px 0 0">${esc(a)}</div>`).join("")}`
      : `<div class="estado aviso"><b>Não vou arriscar um nome aqui.</b><p>${esc(nome.motivo)}</p></div>`;
    desenhar();
    try { // a molécula está no catálogo?
      const OCL = await quim(); if (foraDoAr || base !== m) return; const c = idcode(OCL, m), x = ctx.D.moleculas.find(y => y.idcode === c);
      if (x) t.insertAdjacentHTML("beforeend", `<p style="margin:12px 0 0">${nome.ok ? "Você montou" : `Esta molécula está no catálogo. O nome sistemático dela é <b>${esc(x.iupac)}</b>:`} <a href="#/molecula/${x.id}" ${emb ? `target="_blank"` : ""}><b>${esc(x.nome)}</b></a>.</p>`);
    } catch (e) { /* sem a biblioteca, o nome continua valendo */ }
  };

  /* ---------- desafios ---------- */
  function desafios(res = null){
    if (emb) return;
    const X = $("#ctX"), feitos = ctx.progresso.dados.desafios.filter(d => !d.startsWith("u-"));
    if (!desafio) {
      X.innerHTML = `<p class="dica">${feitos.length} de ${DESAFIOS.length} concluídos.</p><ul class="desafios">${DESAFIOS.map(d => `<li><button type="button" data-d="${d.id}"><span>${d.t}</span>${feitos.includes(d.id) ? `<span class="fez">Concluído</span>` : ""}</button></li>`).join("")}</ul>`;
      $$("[data-d]", X).forEach(b => b.onclick = () => { desafio = DESAFIOS.find(d => d.id === b.dataset.d); mudar(() => { m = desafio.ini ? desafio.ini() : { atomos: [], ligacoes: [] }; }); modo = "ligar"; enquadrar(); desenhar(); desafios(); });
      return;
    }
    const tudo = res && res.every(r => r.ok);
    X.innerHTML = `<h3>${desafio.t}</h3><p style="margin:6px 0 10px">${desafio.p}</p>${res ? `<ul class="crit">${res.map(r => `<li class="${r.ok ? "sim" : "nao"}">${r.ok ? "✓" : "✗"} ${r.texto}</li>`).join("")}</ul>` : ""}
      ${tudo ? `<div class="estado"><b>Desafio concluído.</b> ${formula(m)}${nomear(m).ok ? ", " + esc(nomear(m).nome) : ""}.</div>` : res && !res[0].ok && m.atomos.length ? `<p class="dica">Comece pelo erro explicado na conferência.</p>` : ""}
      <p class="linha" style="margin:0">${tudo ? "" : `<button type="button" class="btn pri" id="dC">Conferir</button>`}${desafio.volta ? `<a class="btn ${tudo ? "pri" : ""}" href="${desafio.volta}">Voltar à unidade ${info.t}</a>` : ""}<button type="button" class="btn" id="dV">${desafio.volta ? "Ver todos os desafios" : tudo ? "Escolher outro desafio" : "Voltar à lista"}</button></p>`;
    if ($("#dC")) $("#dC").onclick = () => { const r = conferir(desafio, m); if (r.every(x => x.ok)) ctx.progresso.marcar("desafios", desafio.id); desafios(r); };
    $("#dV").onclick = () => { desafio = null; desafios(); };
  }
  const aoProg = () => { if (!desafio) desafios(); }; document.addEventListener("qo:progresso", aoProg);

  enquadrar(); desenhar(); painel(); desafios();
  const ro = new ResizeObserver(() => { enquadrar(); desenhar(); }); ro.observe(S);
  return { atual: () => copia(m), definir(x){ m = copia(x); hist = []; fut = []; nome = dest = null; $("#ct3").hidden = $("#ctNp").hidden = true; seguir(); desenhar(); painel(); }, desmontar(){ foraDoAr = true; ro.disconnect(); document.removeEventListener("keydown", tecla); document.removeEventListener("qo:progresso", aoProg); if (visor) visor.destruir(); } };
}
