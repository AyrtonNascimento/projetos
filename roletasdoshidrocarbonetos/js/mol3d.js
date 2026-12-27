/* =========================================================
   Roletas dos Hidrocarbonetos · moléculas em 3D, RA e RV
   Qualquer cadeia do jogo (sorteada, do capítulo ou do cotidiano) vira um modelo de esferas e varetas
   com a geometria real (geom3d.js). O palco, a RA, a RV e a foto/gravação (só administrador) vêm do
   palco 3D do Dominó Inorgânico (palco3d.js), que veio do Farm Atômico.
   Uso: botao3D(cad, titulo) devolve o HTML de um botão; ligar3D(raiz) faz os botões abrirem o visor.
   ========================================================= */
import { geometria, raio as raioDe, ANGULO, aromaticas } from "./geom3d.js?v=20261227g";
import * as Q from "./quimica.js?v=20261227g";
import { estruturaSVG, descrever as descrever2D } from "./desenho.js?v=20261227g";

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let P3 = null;
const carregar = () => P3 ? Promise.resolve(P3) : import("./palco3d.js?v=20261227g").then(m => (P3 = m));
const temWebGL = () => { try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { return false; } };
export const COR = { C: 0x3c444b, H: 0xe9edf0 };
const RAIO = { C: 0.36, H: 0.24 };

/* ---------- moléculas: cadeia do jogo (cad) ou estrutura pronta com anel ({ m, nome, classe }) ---------- */
const anel = (n, ords, ramos = []) => { const atomos = [], ligacoes = []; for (let i = 0; i < n; i++) { atomos.push({ el: "C" }); ligacoes.push({ a: i, b: (i + 1) % n, ordem: ords ? ords[i] : 1 }); }
  ramos.forEach(r => { atomos.push({ el: "C" }); ligacoes.push({ a: r, b: atomos.length - 1, ordem: 1 }); }); return { atomos, ligacoes }; };
const aberta = (n, ords, ramos = []) => { const atomos = [], ligacoes = []; for (let i = 0; i < n; i++) { atomos.push({ el: "C" }); if (i) ligacoes.push({ a: i - 1, b: i, ordem: ords[i - 1] }); }
  ramos.forEach(r => { atomos.push({ el: "C" }); ligacoes.push({ a: r, b: atomos.length - 1, ordem: 1 }); }); return { atomos, ligacoes }; };
/* estruturas que as roletas não sorteiam (anéis e duas duplas); os nomes são conferidos pelo teste com o motor do OrganiLab */
export const MOL = {
  ciclopropano: { m: anel(3), nome: "ciclopropano", classe: "cicloalcano" },
  cicloexano: { m: anel(6), nome: "ciclo-hexano", classe: "cicloalcano" },
  metilcicloexano: { m: anel(6, null, [0]), nome: "metilciclo-hexano", classe: "cicloalcano" },
  cicloexeno: { m: anel(6, [2, 1, 1, 1, 1, 1]), nome: "ciclo-hexeno", classe: "cicloalceno" },
  benzeno: { m: anel(6, [2, 1, 2, 1, 2, 1]), nome: "benzeno", classe: "aromático" },
  tolueno: { m: anel(6, [2, 1, 2, 1, 2, 1], [0]), nome: "metilbenzeno", classe: "aromático" },
  butadieno: { m: aberta(4, [2, 1, 2]), nome: "buta-1,3-dieno", classe: "alcadieno" },
  isopreno: { m: aberta(4, [2, 1, 2], [1]), nome: "2-metilbuta-1,3-dieno", classe: "alcadieno" }
};
const GERAL = { ...Q.FORMULA_GERAL, cicloalcano: "CₙH₂ₙ", cicloalceno: "CₙH₂ₙ₋₂", alcadieno: "CₙH₂ₙ₋₂", "aromático": "—" };
/* normaliza: { ok, m, nome, principal, nPrincipal, formula, classe, cad } */
export function molDe(spec) {
  if (spec && spec.m) return { ok: true, m: spec.m, nome: spec.nome, principal: [], nPrincipal: 0, formula: Q.formulaDe(spec.m), classe: spec.classe || "", cad: null };
  const c = Q.nomeCerto(spec);
  return c.ok ? { ...c, formula: Q.formulaDe(c.m), classe: Q.classe(spec), cad: spec } : { ok: false, motivo: c.motivo, m: Q.montar(spec), cad: spec };
}
/* classificação de cada carbono pelo número de carbonos vizinhos */
const TIPO = [["P", "primário", 0x4f8ef7, "#4f8ef7"], ["P", "primário", 0x4f8ef7, "#4f8ef7"], ["S", "secundário", 0x2fb35a, "#2fb35a"], ["T", "terciário", 0xe77b2e, "#e77b2e"], ["Q", "quaternário", 0xc2417f, "#c2417f"]];
const vizC = g => g.atomos.map((a, i) => a.el !== "C" ? 0 : g.ligacoes.filter(l => (l.a === i || l.b === i) && g.atomos[l.a].el === "C" && g.atomos[l.b].el === "C").length);
export const LEGENDA_TIPOS = `<ul class="m3d-legenda" aria-label="Legenda da classificação"><li><i style="background:#4f8ef7"></i> P · primário</li><li><i style="background:#2fb35a"></i> S · secundário</li><li><i style="background:#e77b2e"></i> T · terciário</li><li><i style="background:#c2417f"></i> Q · quaternário</li></ul>`;

/* texto para leitor de tela e para a voz */
export function descrever(spec, { tipos = false } = {}) {
  const c = molDe(spec); if (!c.ok) return "Modelo 3D de uma cadeia sem nome único.";
  const g = geometria(c.m), f = c.formula, hib = { sp3: 0, sp2: 0, sp: 0 };
  g.atomos.forEach(a => { if (a.el === "C") hib[a.hib]++; });
  const partes = [hib.sp3 && `${hib.sp3} carbono${hib.sp3 > 1 ? "s" : ""} tetraédrico${hib.sp3 > 1 ? "s" : ""} (sp³, ângulos de 109,5°)`, hib.sp2 && `${hib.sp2} carbonos trigonais planos (sp², 120°)`, hib.sp && `${hib.sp} carbonos lineares (sp, 180°) na ligação tripla`].filter(Boolean);
  const anelTxt = c.m.ligacoes.length >= c.m.atomos.length ? " Cadeia fechada (anel)." : "";
  let tiposTxt = "";
  if (tipos) { const n = [0, 0, 0, 0, 0]; vizC(g).forEach((v, i) => { if (g.atomos[i].el === "C") n[Math.max(1, v)]++; }); tiposTxt = " Carbonos: " + [1, 2, 3, 4].filter(k => n[k]).map(k => `${n[k]} ${TIPO[k][1]}${n[k] > 1 ? "s" : ""}`).join(", ") + "."; }
  return `Modelo 3D de ${c.nome}, ${f.texto}: ${f.c} carbono${f.c > 1 ? "s" : ""} (esferas cinza-escuras) e ${f.h} hidrogênios (esferas brancas). ${partes.join("; ")}.${anelTxt}${c.nPrincipal ? ` A cadeia principal tem ${c.nPrincipal} carbono${c.nPrincipal > 1 ? "s" : ""}.` : ""}${tiposTxt}`;
}

/* a cena: construir(opções do palco) → { grupo, raio, cam, descricao, atualizar }
   formar: os carbonos aparecem um a um com as ligações, depois os hidrogênios (sem isso com movimento reduzido) */
export function construtor(spec, { hidrogenios = true, principal = true, numeros = true, girar = true, tipos = false, formar = true } = {}) {
  return ({ estatico = false } = {}) => {
    const { THREE, matBola, esfera, rotulo } = P3;
    const c = molDe(spec), g = geometria(c.m);
    const grupo = new THREE.Group(), mol = new THREE.Group(); grupo.add(mol);
    const pos = g.atomos.map(a => new THREE.Vector3(...a.p));
    const naPrincipal = new Map((c.ok ? c.principal : []).map((idx, k) => [idx, k + 1]));
    const destaque = principal && naPrincipal.size && !tipos, nv = vizC(g);
    const animar = formar && !estatico && !P3.semMovimento();
    // ordem de chegada: carbonos pela cadeia (busca a partir do 0), depois os hidrogênios na ordem dos seus carbonos
    const ordem = [], visto = new Set([0]), fila = [0];
    while (fila.length) { const i = fila.shift(); ordem.push(i); g.ligacoes.forEach(l => { const o = l.a === i ? l.b : l.b === i ? l.a : -1; if (o >= 0 && g.atomos[o].el === "C" && !visto.has(o)) { visto.add(o); fila.push(o); } }); }
    const passoC = Math.min(0.28, 1.6 / Math.max(1, ordem.length)), passoH = Math.min(0.12, 0.8 / Math.max(1, ordem.length));
    const tC = new Map(ordem.map((i, k) => [i, k * passoC])), fimC = ordem.length * passoC;
    const quando = i => g.atomos[i].el === "C" ? tC.get(i) : fimC + ordem.indexOf(g.atomos[i].de) * passoH;
    const itens = [];
    const por = (obj, t0) => { if (animar) { obj.scale.setScalar(0.0001); itens.push({ obj, t0 }); } mol.add(obj); };
    g.atomos.forEach((a, i) => {
      if (a.el === "H" && !hidrogenios) return;
      const t0 = quando(i);
      const b = new THREE.Mesh(esfera(RAIO[a.el], 36), matBola(new THREE.Color(COR[a.el]), a.el === "H" ? { roughness: 0.3 } : {})); b.position.copy(pos[i]); por(b, t0);
      const halo = (cor, op) => { const h = new THREE.Mesh(esfera(RAIO.C * 1.38, 28), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: op, depthWrite: false })); h.position.copy(pos[i]); por(h, t0); };
      if (a.el === "C" && tipos) { const tp = TIPO[Math.max(1, nv[i])]; halo(tp[2], 0.45); if (!estatico) { const s = rotulo(tp[0], { tamanho: 0.42, fundo: tp[3], borda: "#ffffff" }); s.position.copy(pos[i]).add(new THREE.Vector3(0, 0.62, 0)); por(s, t0); } }
      else if (destaque && a.el === "C" && naPrincipal.has(i)) { halo(0xffc83d, 0.34); if (numeros && !estatico) { const s = rotulo(String(naPrincipal.get(i)), { tamanho: 0.42, fundo: "rgba(29,95,180,.92)", borda: "#ffffff" }); s.position.copy(pos[i]).add(new THREE.Vector3(0, 0.62, 0)); por(s, t0); } }
    });
    const cinza = new THREE.MeshStandardMaterial({ color: 0x9aa5b1, roughness: 0.35, metalness: 0.1 });
    const arom = aromaticas(g.atomos, g.ligacoes);
    const centro = arom.size ? [...arom].reduce((s, l) => s.add(pos[l.a]).add(pos[l.b]), new THREE.Vector3()).multiplyScalar(1 / (2 * arom.size)) : null;
    const cil = (a, b, r, t0, mat = cinza) => { const d = b.clone().sub(a), ci = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 16), mat);
      ci.position.copy(a).add(b).multiplyScalar(0.5); ci.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); por(ci, t0); };
    g.ligacoes.forEach(l => {
      if (!hidrogenios && (g.atomos[l.a].el === "H" || g.atomos[l.b].el === "H")) return;
      const a = pos[l.a], b = pos[l.b], o = l.ordem, t0 = Math.max(quando(l.a), quando(l.b));
      if (arom.has(l)) {   // anel benzênico: uma vareta cheia e outra tracejada para dentro (elétrons deslocalizados)
        cil(a, b, 0.085, t0);
        const dentro = a.clone().add(b).multiplyScalar(0.5).sub(centro).multiplyScalar(-0.22);
        const tr = new THREE.MeshStandardMaterial({ color: 0xffc83d, roughness: 0.5, transparent: true, opacity: 0.85 });
        const a2 = a.clone().lerp(b, 0.18).add(dentro), b2 = a.clone().lerp(b, 0.82).add(dentro);
        for (let k = 0; k < 3; k++) cil(a2.clone().lerp(b2, k / 3), a2.clone().lerp(b2, k / 3 + 0.2), 0.04, t0, tr);
        return;
      }
      if (o === 1) return cil(a, b, 0.085, t0);
      // dupla: as varetas ficam no plano dos substituintes (como a ligação pi); tripla: três varetas em volta do eixo
      const d = b.clone().sub(a).normalize();
      const vizA = g.ligacoes.filter(x => (x.a === l.a || x.b === l.a) && x !== l).map(x => pos[x.a === l.a ? x.b : x.a])[0];
      let perp = vizA ? vizA.clone().sub(a) : new THREE.Vector3(0, 0, 1);
      perp.sub(d.clone().multiplyScalar(perp.dot(d))); if (perp.lengthSq() < 1e-6) perp = new THREE.Vector3(0, 0, 1).cross(d); perp.normalize();
      const perp2 = d.clone().cross(perp).normalize();
      const offs = o === 2 ? [perp.clone().multiplyScalar(0.11), perp.clone().multiplyScalar(-0.11)] : [0, 120, 240].map(f => { const r = f * Math.PI / 180; return perp.clone().multiplyScalar(0.13 * Math.cos(r)).add(perp2.clone().multiplyScalar(0.13 * Math.sin(r))); });
      offs.forEach(off => cil(a.clone().add(off), b.clone().add(off), 0.055, t0));
    });
    const R = raioDe(g) + 0.6;
    let tt = 0, inicio = null;
    return { grupo, raio: R, cam: [0, R * 0.35, R * 2.7], descricao: descrever(spec, { tipos }),
      atualizar: estatico ? null : dt => {
        // relógio real: a formação termina no tempo certo mesmo com quadros lentos
        if (inicio === null) inicio = performance.now();
        tt = (performance.now() - inicio) / 1000;
        if (itens.length) for (let k = itens.length - 1; k >= 0; k--) { const it = itens[k], s = Math.min(1, Math.max(0, (tt - it.t0) / 0.35)); it.obj.scale.setScalar(Math.max(0.0001, 1 - (1 - s) ** 3)); if (s >= 1) itens.splice(k, 1); }
        if (girar) mol.rotation.y += dt * 0.35;
      } };
  };
}

/* ---------- botão em qualquer estrutura ---------- */
const specJSON = s => esc(JSON.stringify(s.m ? s : { n: s.n, lig: s.lig, pos: s.pos || 0, ramos: s.ramos || [] }));
export const botao3D = (spec, titulo, rot = "🧊 3D · RA · RV", op = {}) =>
  `<button type="button" class="bt mini m3d-bt" data-m3d='${specJSON(spec)}' data-op='${esc(JSON.stringify(op))}' data-titulo="${esc(titulo)}" aria-label="Ver ${esc(titulo)} em 3D, Realidade Aumentada e Realidade Virtual">${rot}</button>`;

let ler = t => { try { window.GEPTEC_A11Y && GEPTEC_A11Y.ler ? GEPTEC_A11Y.ler(t) : speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(t), { lang: "pt-BR" })); } catch (e) { /* sem voz */ } };
export function configurar({ falar } = {}) { if (falar) ler = falar; }
const ler2 = (el, nome) => { try { return JSON.parse(el.dataset[nome] || "{}"); } catch (x) { return {}; } };

/* ---------- exemplo vivo: a molécula já aparece na página, se formando em 3D, com RA, RV e Ampliar ---------- */
export function exemplo3D(spec, titulo, texto = "", op = {}) {
  const c = molDe(spec);
  return `<figure class="ex3d" data-ex3d='${specJSON(spec)}' data-op='${esc(JSON.stringify(op))}' data-titulo="${esc(titulo)}">
    <div class="ex3d-palco" role="img" aria-label="${esc(descrever(spec, op))}">${c.cad ? `<div class="ex3d-2d">${estruturaSVG(c.cad, { titulo })}</div>` : `<p class="ex3d-txt">${esc(c.formula ? c.formula.texto : "")}</p>`}</div>
    <figcaption><b>${esc(titulo)}</b>${c.ok && c.nome && !titulo.toLowerCase().includes(c.nome.toLowerCase()) ? ` <small>(${esc(c.nome)})</small>` : ""} <span class="suave">${c.ok ? c.formula.texto : ""}</span>${texto ? `<br>${texto}` : ""}</figcaption>
    <div class="ex3d-bts" role="group" aria-label="${esc(titulo)}: controles"><button type="button" class="bt mini" data-x="formar" aria-label="Formar de novo ${esc(titulo)}">↻ Formar</button><button type="button" class="bt mini pri" data-p="ra" aria-label="${esc(titulo)} em Realidade Aumentada">🕶️ RA</button><button type="button" class="bt mini pri" data-p="rv" aria-label="${esc(titulo)} em Realidade Virtual">🥽 RV</button><button type="button" class="bt mini" data-x="abrir" aria-label="Ampliar ${esc(titulo)}">⛶ Ampliar</button></div>
  </figure>`;
}
/* galeria de exemplos lado a lado */
export const exemplos3D = (...itens) => `<div class="ex3d-grade">${itens.map(([s, t, x, o]) => exemplo3D(s, t, x, o)).join("")}</div>`;

const MAX_VIVOS = 6;   // cada exemplo vivo usa um contexto WebGL; os que saem da tela são desmontados
const vivos = new Set();
function montarVivo(fig) {
  if (fig._palco || !temWebGL()) return;
  if (vivos.size >= MAX_VIVOS) { const longe = [...vivos].find(f => !f._visivel); if (longe) desmontarVivo(longe); else return; }
  const spec = ler2(fig, "ex3d"), op = ler2(fig, "op"), titulo = fig.dataset.titulo, pd = fig.querySelector(".ex3d-palco");
  fig._palco = "carregando"; vivos.add(fig);
  carregar().then(() => {
    if (fig._palco !== "carregando" || !fig.isConnected) { if (fig._palco === "carregando") fig._palco = null; vivos.delete(fig); return; }
    pd.innerHTML = ""; const palco = new P3.Palco(pd, { estrelas: false, rotuloAria: descrever(spec, op) });
    fig._palco = palco;
    const bts = fig.querySelector(".ex3d-bts");
    P3.ligarBarra(bts, palco, { construir: o => construtor(spec, op)(o), titulo: () => titulo, descrever: () => ler(descrever(spec, op)) });
    palco.pausado = false;   // os exemplos vivos não usam o botão Pausar; com movimento reduzido a molécula já vem pronta e parada
    palco.mostrar(construtor(spec, { ...op, girar: !P3.semMovimento() })());
  }).catch(() => { fig._palco = null; vivos.delete(fig); });
}
function desmontarVivo(fig) {
  vivos.delete(fig); const p = fig._palco; fig._palco = null;
  const bts = fig.querySelector(".ex3d-bts"); if (bts) bts.replaceWith(bts.cloneNode(true));   // tira os ouvintes da RA/RV desse palco
  if (p && p.destruir) { p.destruir(); const pd = fig.querySelector(".ex3d-palco"); const c = molDe(ler2(fig, "ex3d")); pd.innerHTML = c.cad ? `<div class="ex3d-2d">${estruturaSVG(c.cad, { titulo: fig.dataset.titulo })}</div>` : ""; }
}
let obs = null;
function observar(raiz = document) {
  if (!obs) obs = new IntersectionObserver(es => es.forEach(e => { const f = e.target; f._visivel = e.isIntersecting; if (e.isIntersecting) montarVivo(f); }), { rootMargin: "150px 0px" });
  raiz.querySelectorAll(".ex3d:not([data-obs])").forEach(f => { f.dataset.obs = "1"; obs.observe(f); });
}

/* uma vez: todo [data-m3d] da página abre o visor; todo .ex3d vira exemplo vivo quando aparece */
let ligado = false;
export function ligar3D() {
  if (ligado) return; ligado = true;
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-m3d]");
    if (b) return abrir(ler2(b, "m3d"), b.dataset.titulo || "Molécula", b, ler2(b, "op"));
    const x = e.target.closest(".ex3d [data-x]"); if (!x) return;
    const fig = x.closest(".ex3d");
    if (x.dataset.x === "abrir") abrir(ler2(fig, "ex3d"), fig.dataset.titulo, x, ler2(fig, "op"));
    if (x.dataset.x === "formar") { if (fig._palco && fig._palco.mostrar) fig._palco.mostrar(construtor(ler2(fig, "ex3d"), { ...ler2(fig, "op"), girar: !P3.semMovimento() })(), { manterCamera: true }); else montarVivo(fig); }
  });
  // exemplos vivos entram com as telas; ao sair da página, os contextos 3D são liberados
  new MutationObserver(() => { vivos.forEach(f => { if (!f.isConnected) desmontarVivo(f); }); if (document.querySelector(".ex3d:not([data-obs])")) observar(); }).observe(document.body, { childList: true, subtree: true });
  observar();
}

/* ---------- o visor (janela por cima da tela) ---------- */
let aberto = null;
export function fechar() { if (aberto) aberto(); }
export async function abrir(spec, titulo, volta, opIni = {}) {
  fechar();
  const c = molDe(spec), so2D = !temWebGL(), cad = c.cad;
  const nome = c.ok ? c.nome : titulo, f = c.ok ? c.formula : null, tipos = !!opIni.tipos;
  const ov = document.createElement("div"); ov.className = "m3d-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", `${titulo} em 3D`);
  const op = { hidrogenios: true, principal: true, numeros: true, tipos };
  const temPrincipal = c.ok && c.nPrincipal > 0;
  ov.innerHTML = `<div class="m3d-caixa">
    <header class="m3d-topo"><h2>🧊 ${esc(titulo)}${c.ok && !titulo.toLowerCase().includes(nome.toLowerCase()) ? ` <small>${esc(nome)}</small>` : ""}</h2><button type="button" class="bt mini m3d-sair">✕ Sair</button></header>
    <div class="m3d-palco" ${so2D ? "hidden" : ""}></div>
    <figure class="m3d-2d previa" ${so2D ? "" : "hidden"}>${cad && c.ok ? estruturaSVG(cad, { principal: c.principal, numerar: true, titulo: nome }) : ""}<figcaption class="sr">${esc(cad ? descrever2D(cad) : descrever(spec))}</figcaption></figure>
    <div class="m3d-barra"></div>
    <div class="opcoes m3d-op" role="group" aria-label="O que mostrar">
      <label><input type="checkbox" data-o="hidrogenios" checked> Hidrogênios</label>
      ${temPrincipal ? `<label><input type="checkbox" data-o="principal" checked> Cadeia principal em dourado</label><label><input type="checkbox" data-o="numeros" checked> Numeração</label>` : ""}
      <label><input type="checkbox" data-o="tipos" ${tipos ? "checked" : ""}> Carbonos P, S, T e Q</label>
      ${so2D || !cad ? "" : `<button type="button" class="bt mini m3d-2dbt" aria-pressed="false">🖼 Ver em 2D</button>`}
    </div>
    <div class="m3d-info">${c.ok ? `<p><b>${esc(nome)}</b> · ${f.texto} · ${esc(c.classe)}${GERAL[c.classe] && GERAL[c.classe] !== "—" ? ` (${GERAL[c.classe]})` : ""}</p>
      <p class="m3d-desc">${esc(descrever(spec, op))}</p>
      <ul class="m3d-legenda" aria-label="Legenda"><li><i style="background:#3c444b"></i> C · carbono</li><li><i style="background:#e9edf0"></i> H · hidrogênio</li>${temPrincipal ? `<li><i style="background:#ffc83d"></i> halo dourado: cadeia principal</li><li><i style="background:#1d5fb4"></i> número do carbono</li>` : ""}</ul>
      <div class="m3d-legtipos" ${tipos ? "" : "hidden"}>${LEGENDA_TIPOS}</div>
      <p class="linha"><button type="button" class="bt mini m3d-ouvir">🔊 Ouvir a descrição</button></p>` : `<p>${esc(c.motivo || "")}</p>`}</div>
    ${so2D ? `<p class="aviso">Este aparelho não mostra 3D (WebGL desligado)${cad ? ": ficou o desenho 2D" : ""}. A RA e a RV também precisam de 3D.</p>` : ""}
  </div>`;
  document.body.appendChild(ov); document.body.classList.add("m3d-aberto");
  let palco = null;
  const sair = () => { if (palco) palco.destruir(); palco = null; ov.remove(); document.body.classList.remove("m3d-aberto"); document.removeEventListener("keydown", tecla); aberto = null; volta && volta.focus && volta.focus(); };
  const tecla = e => { if (e.key === "Escape" && !document.querySelector(".imv, .imv-escolha")) sair(); };
  document.addEventListener("keydown", tecla); aberto = sair;
  ov.querySelector(".m3d-sair").addEventListener("click", sair);
  ov.addEventListener("click", e => { if (e.target === ov) sair(); });
  ov.querySelector(".m3d-sair").focus();
  const ouvir = ov.querySelector(".m3d-ouvir"); ouvir && ouvir.addEventListener("click", () => ler(descrever(spec, op)));
  if (so2D || !c.ok) return;
  const pd = ov.querySelector(".m3d-palco"), barra = ov.querySelector(".m3d-barra"), d2 = ov.querySelector(".m3d-2d");
  try {
    await carregar();
    if (!ov.isConnected) return;
    palco = new P3.Palco(pd, { estrelas: false, rotuloAria: descrever(spec, op) });
    barra.innerHTML = P3.barraPalco({ ra: true, rv: true, falar: true });
    P3.ligarBarra(barra.firstElementChild, palco, { construir: o => construtor(spec, op)(o), titulo: () => nome, descrever: () => ler(descrever(spec, op)) });
    palco.mostrar(construtor(spec, op)());
  } catch (x) { pd.hidden = true; d2.hidden = false; ov.querySelector(".m3d-info").insertAdjacentHTML("beforeend", `<p class="aviso">⚠️ O 3D não abriu (${esc(x.message)}).</p>`); return; }
  ov.querySelectorAll("[data-o]").forEach(i => i.addEventListener("change", () => {
    op[i.dataset.o] = i.checked; palco && palco.mostrar(construtor(spec, { ...op, formar: false })(), { manterCamera: true });
    ov.querySelector(".m3d-desc").textContent = descrever(spec, op); ov.querySelector(".m3d-legtipos").hidden = !op.tipos;
  }));
  const b2 = ov.querySelector(".m3d-2dbt");
  b2 && b2.addEventListener("click", () => { const em2d = d2.hidden; d2.hidden = !em2d; pd.hidden = em2d; barra.hidden = em2d; b2.setAttribute("aria-pressed", String(em2d)); b2.textContent = em2d ? "🧊 Ver em 3D" : "🖼 Ver em 2D"; });
}

/* ---------- moléculas do cotidiano (galeria) ---------- */
export const COTIDIANO = [
  { id: "metano", cad: { n: 1, lig: "an" }, titulo: "Metano", uso: "Principal gás do gás natural (GNV) e do biogás; também sai dos pântanos e da digestão do gado.", emoji: "🔥" },
  { id: "etano", cad: { n: 2, lig: "an" }, titulo: "Etano", uso: "Segundo gás do gás natural; a indústria o transforma em eteno para fazer plásticos.", emoji: "🏭" },
  { id: "propano", cad: { n: 3, lig: "an" }, titulo: "Propano", uso: "Um dos gases do botijão de cozinha (GLP), junto com o butano.", emoji: "🍳" },
  { id: "butano", cad: { n: 4, lig: "an" }, titulo: "Butano", uso: "Gás do botijão (GLP) e dos isqueiros: sob pressão ele fica líquido.", emoji: "🔥" },
  { id: "isobutano", cad: { n: 3, lig: "an", ramos: [{ pos: 2, tam: 1 }] }, titulo: "Isobutano (metilpropano)", uso: "Gás de geladeiras modernas (R-600a), que não agride a camada de ozônio.", emoji: "🧊" },
  { id: "neopentano", cad: { n: 3, lig: "an", ramos: [{ pos: 2, tam: 1 }, { pos: 2, tam: 1 }] }, titulo: "Neopentano (dimetilpropano)", uso: "A Questão 4 do capítulo: mesmo C₅H₁₂ do pentano, mas em forma de bola; por isso ferve mais baixo.", emoji: "⚽" },
  { id: "hexano", cad: { n: 6, lig: "an" }, titulo: "Hexano", uso: "Solvente que extrai o óleo da soja nas indústrias.", emoji: "🫘" },
  { id: "isooctano", cad: { n: 5, lig: "an", ramos: [{ pos: 2, tam: 1 }, { pos: 2, tam: 1 }, { pos: 4, tam: 1 }] }, titulo: "Isoctano (2,2,4-trimetilpentano)", uso: "O padrão da gasolina: “octanagem 100” quer dizer que ela resiste à detonação como o isoctano.", emoji: "⛽" },
  { id: "eteno", cad: { n: 2, lig: "en", pos: 1 }, titulo: "Eteno (etileno)", uso: "Hormônio que amadurece as frutas e matéria-prima do polietileno das sacolas.", emoji: "🍌" },
  { id: "propeno", cad: { n: 3, lig: "en", pos: 1 }, titulo: "Propeno", uso: "Matéria-prima do polipropileno de potes, tampas e para-choques.", emoji: "🥡" },
  { id: "etino", cad: { n: 2, lig: "in", pos: 1 }, titulo: "Etino (acetileno)", uso: "O gás do maçarico de solda oxiacetilênica, que passa de 3000 °C.", emoji: "🔧" },
  { id: "exemplo", cad: { n: 6, lig: "an", ramos: [{ pos: 2, tam: 1 }, { pos: 4, tam: 3 }] }, titulo: "Exemplo do capítulo", uso: "Hexano com metil e propil vira 4-etil-2-metil-heptano: a cadeia principal muda de lugar.", emoji: "🎡" }
];
export function galeriaHTML() {
  return `<div class="grade galeria3d">${COTIDIANO.map(x => { const c = molDe(x.cad), f = c.ok ? c.formula : null; return `<article class="cartao g3d">
    <h3>${x.emoji} ${esc(x.titulo)}</h3><p class="suave">${c.ok ? `${esc(c.nome)} · ${f.texto}` : ""}</p>
    <figure class="previa">${c.ok ? estruturaSVG(x.cad, { titulo: x.titulo }) : ""}<figcaption class="sr">${esc(descrever2D(x.cad))}</figcaption></figure>
    <p>🌍 ${esc(x.uso)}</p>${botao3D(x.cad, x.titulo)}</article>`; }).join("")}</div>`;
}
export { ANGULO };
