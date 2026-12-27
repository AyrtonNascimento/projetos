/* =========================================================
   Roletas dos Hidrocarbonetos · moléculas em 3D, RA e RV
   Qualquer cadeia do jogo (sorteada, do capítulo ou do cotidiano) vira um modelo de esferas e varetas
   com a geometria real (geom3d.js). O palco, a RA, a RV e a foto/gravação (só administrador) vêm do
   palco 3D do Dominó Inorgânico (palco3d.js), que veio do Farm Atômico.
   Uso: botao3D(cad, titulo) devolve o HTML de um botão; ligar3D(raiz) faz os botões abrirem o visor.
   ========================================================= */
import { geometria, raio as raioDe, ANGULO } from "./geom3d.js?v=20261227c";
import * as Q from "./quimica.js?v=20261227c";
import { estruturaSVG, descrever as descrever2D } from "./desenho.js?v=20261227c";

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let P3 = null;
const carregar = () => P3 ? Promise.resolve(P3) : import("./palco3d.js?v=20261227c").then(m => (P3 = m));
const temWebGL = () => { try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { return false; } };
export const COR = { C: 0x3c444b, H: 0xe9edf0 };
const RAIO = { C: 0.36, H: 0.24 };

/* texto para leitor de tela e para a voz */
export function descrever(cad) {
  const c = Q.nomeCerto(cad); if (!c.ok) return "Modelo 3D de uma cadeia sem nome único.";
  const g = geometria(c.m), f = Q.formulaDe(c.m), hib = { sp3: 0, sp2: 0, sp: 0 };
  g.atomos.forEach(a => { if (a.el === "C") hib[a.hib]++; });
  const partes = [hib.sp3 && `${hib.sp3} carbono${hib.sp3 > 1 ? "s" : ""} tetraédrico${hib.sp3 > 1 ? "s" : ""} (sp³, ângulos de 109,5°)`, hib.sp2 && `${hib.sp2} carbonos trigonais planos (sp², 120°) na ligação dupla`, hib.sp && `${hib.sp} carbonos lineares (sp, 180°) na ligação tripla`].filter(Boolean);
  return `Modelo 3D de ${c.nome}, ${f.texto}: ${f.c} carbono${f.c > 1 ? "s" : ""} (esferas cinza-escuras) e ${f.h} hidrogênios (esferas brancas). ${partes.join("; ")}. A cadeia principal tem ${c.nPrincipal} carbono${c.nPrincipal > 1 ? "s" : ""}.`;
}

/* a cena: construir(opções do palco) → { grupo, raio, cam, descricao, atualizar } */
export function construtor(cad, { hidrogenios = true, principal = true, numeros = true, girar = true } = {}) {
  return ({ estatico = false } = {}) => {
    const { THREE, matBola, esfera, rotulo } = P3;
    const c = Q.nomeCerto(cad), m = c.ok ? c.m : Q.montar(cad), g = geometria(m);
    const grupo = new THREE.Group(), mol = new THREE.Group(); grupo.add(mol);
    const pos = g.atomos.map(a => new THREE.Vector3(...a.p));
    const naPrincipal = new Map((c.ok ? c.principal : []).map((idx, k) => [idx, k + 1]));
    const destaque = principal && naPrincipal.size;
    g.atomos.forEach((a, i) => {
      if (a.el === "H" && !hidrogenios) return;
      const ouro = destaque && a.el === "C" && naPrincipal.has(i);
      const mat = matBola(new THREE.Color(COR[a.el]), a.el === "H" ? { roughness: 0.3 } : {});
      const b = new THREE.Mesh(esfera(RAIO[a.el], 36), mat); b.position.copy(pos[i]); mol.add(b);
      if (ouro) { const anel = new THREE.Mesh(esfera(RAIO.C * 1.38, 28), new THREE.MeshBasicMaterial({ color: 0xffc83d, transparent: true, opacity: 0.34, depthWrite: false })); anel.position.copy(pos[i]); mol.add(anel); }
      if (numeros && !estatico && destaque && naPrincipal.has(i)) { const s = rotulo(String(naPrincipal.get(i)), { tamanho: 0.42, fundo: "rgba(29,95,180,.92)", borda: "#ffffff" }); s.position.copy(pos[i]).add(new THREE.Vector3(0, 0.62, 0)); mol.add(s); }
    });
    const cinza = new THREE.MeshStandardMaterial({ color: 0x9aa5b1, roughness: 0.35, metalness: 0.1 });
    const cil = (a, b, r) => { const d = b.clone().sub(a), ci = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 16), cinza);
      ci.position.copy(a).add(b).multiplyScalar(0.5); ci.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); mol.add(ci); };
    g.ligacoes.forEach(l => {
      if (!hidrogenios && (g.atomos[l.a].el === "H" || g.atomos[l.b].el === "H")) return;
      const a = pos[l.a], b = pos[l.b], o = l.ordem;
      if (o === 1) return cil(a, b, 0.085);
      // dupla: as varetas ficam no plano dos substituintes (como a ligação pi); tripla: três varetas em volta do eixo
      const d = b.clone().sub(a).normalize();
      const vizA = g.ligacoes.filter(x => (x.a === l.a || x.b === l.a) && x !== l).map(x => pos[x.a === l.a ? x.b : x.a])[0];
      let perp = vizA ? vizA.clone().sub(a) : new THREE.Vector3(0, 0, 1);
      perp.sub(d.clone().multiplyScalar(perp.dot(d))); if (perp.lengthSq() < 1e-6) perp = new THREE.Vector3(0, 0, 1).cross(d); perp.normalize();
      const perp2 = d.clone().cross(perp).normalize();
      const offs = o === 2 ? [perp.clone().multiplyScalar(0.11), perp.clone().multiplyScalar(-0.11)] : [0, 120, 240].map(f => { const r = f * Math.PI / 180; return perp.clone().multiplyScalar(0.13 * Math.cos(r)).add(perp2.clone().multiplyScalar(0.13 * Math.sin(r))); });
      offs.forEach(off => cil(a.clone().add(off), b.clone().add(off), 0.055));
    });
    const R = raioDe(g) + 0.6;
    return { grupo, raio: R, cam: [0, R * 0.35, R * 2.7], descricao: descrever(cad),
      atualizar: estatico || !girar ? null : dt => { mol.rotation.y += dt * 0.35; } };
  };
}

/* ---------- botão em qualquer estrutura ---------- */
export const botao3D = (cad, titulo, rot = "🧊 3D · RA · RV") =>
  `<button type="button" class="bt mini m3d-bt" data-m3d='${esc(JSON.stringify({ n: cad.n, lig: cad.lig, pos: cad.pos || 0, ramos: cad.ramos || [] }))}' data-titulo="${esc(titulo)}" aria-label="Ver ${esc(titulo)} em 3D, Realidade Aumentada e Realidade Virtual">${rot}</button>`;

let ler = t => { try { window.GEPTEC_A11Y && GEPTEC_A11Y.ler ? GEPTEC_A11Y.ler(t) : speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(t), { lang: "pt-BR" })); } catch (e) { /* sem voz */ } };
export function configurar({ falar } = {}) { if (falar) ler = falar; }

/* uma vez: todo [data-m3d] da página abre o visor */
let ligado = false;
export function ligar3D() {
  if (ligado) return; ligado = true;
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-m3d]"); if (!b) return;
    let cad; try { cad = JSON.parse(b.dataset.m3d); } catch (x) { return; }
    abrir(cad, b.dataset.titulo || "Molécula", b);
  });
}

/* ---------- o visor (janela por cima da tela) ---------- */
let aberto = null;
export function fechar() { if (aberto) aberto(); }
export async function abrir(cad, titulo, volta) {
  fechar();
  const c = Q.nomeCerto(cad), so2D = !temWebGL();
  const nome = c.ok ? c.nome : titulo, f = c.ok ? Q.formulaDe(c.m) : null;
  const ov = document.createElement("div"); ov.className = "m3d-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", `${titulo} em 3D`);
  const op = { hidrogenios: true, principal: true, numeros: true };
  ov.innerHTML = `<div class="m3d-caixa">
    <header class="m3d-topo"><h2>🧊 ${esc(titulo)}${c.ok && !titulo.toLowerCase().includes(nome.toLowerCase()) ? ` <small>${esc(nome)}</small>` : ""}</h2><button type="button" class="bt mini m3d-sair">✕ Sair</button></header>
    <div class="m3d-palco" ${so2D ? "hidden" : ""}></div>
    <figure class="m3d-2d previa" ${so2D ? "" : "hidden"}>${c.ok ? estruturaSVG(cad, { principal: c.principal, numerar: true, titulo: nome }) : ""}<figcaption class="sr">${esc(descrever2D(cad))}</figcaption></figure>
    <div class="m3d-barra"></div>
    <div class="opcoes m3d-op" role="group" aria-label="O que mostrar">
      <label><input type="checkbox" data-o="hidrogenios" checked> Hidrogênios</label>
      <label><input type="checkbox" data-o="principal" checked> Cadeia principal em dourado</label>
      <label><input type="checkbox" data-o="numeros" checked> Numeração</label>
      ${so2D ? "" : `<button type="button" class="bt mini m3d-2dbt" aria-pressed="false">🖼 Ver em 2D</button>`}
    </div>
    <div class="m3d-info">${c.ok ? `<p><b>${esc(nome)}</b> · ${f.texto} · ${esc(Q.classe(cad))} (${Q.FORMULA_GERAL[Q.classe(cad)]})</p>
      <p>${esc(descrever(cad))}</p>
      <ul class="m3d-legenda" aria-label="Legenda"><li><i style="background:#3c444b"></i> C · carbono</li><li><i style="background:#e9edf0"></i> H · hidrogênio</li><li><i style="background:#ffc83d"></i> halo dourado: cadeia principal</li><li><i style="background:#1d5fb4"></i> número do carbono</li></ul>
      <p class="linha"><button type="button" class="bt mini m3d-ouvir">🔊 Ouvir a descrição</button></p>` : `<p>${esc(c.motivo || "")}</p>`}</div>
    ${so2D ? `<p class="aviso">Este aparelho não mostra 3D (WebGL desligado): ficou o desenho 2D. A RA e a RV também precisam de 3D.</p>` : ""}
  </div>`;
  document.body.appendChild(ov); document.body.classList.add("m3d-aberto");
  let palco = null;
  const sair = () => { if (palco) palco.destruir(); palco = null; ov.remove(); document.body.classList.remove("m3d-aberto"); document.removeEventListener("keydown", tecla); aberto = null; volta && volta.focus && volta.focus(); };
  const tecla = e => { if (e.key === "Escape" && !document.querySelector(".imv, .imv-escolha")) sair(); };
  document.addEventListener("keydown", tecla); aberto = sair;
  ov.querySelector(".m3d-sair").addEventListener("click", sair);
  ov.addEventListener("click", e => { if (e.target === ov) sair(); });
  ov.querySelector(".m3d-sair").focus();
  const ouvir = ov.querySelector(".m3d-ouvir"); ouvir && ouvir.addEventListener("click", () => ler(descrever(cad)));
  if (so2D || !c.ok) return;
  const pd = ov.querySelector(".m3d-palco"), barra = ov.querySelector(".m3d-barra"), d2 = ov.querySelector(".m3d-2d");
  try {
    await carregar();
    if (!ov.isConnected) return;
    palco = new P3.Palco(pd, { estrelas: false, rotuloAria: descrever(cad) });
    barra.innerHTML = P3.barraPalco({ ra: true, rv: true, falar: true });
    P3.ligarBarra(barra.firstElementChild, palco, { construir: o => construtor(cad, op)(o), titulo: () => nome, descrever: () => ler(descrever(cad)) });
    palco.mostrar(construtor(cad, op)());
  } catch (x) { pd.hidden = true; d2.hidden = false; ov.querySelector(".m3d-info").insertAdjacentHTML("beforeend", `<p class="aviso">⚠️ O 3D não abriu (${esc(x.message)}): ficou o desenho 2D.</p>`); return; }
  ov.querySelectorAll("[data-o]").forEach(i => i.addEventListener("change", () => { op[i.dataset.o] = i.checked; palco && palco.mostrar(construtor(cad, op)(), { manterCamera: true }); }));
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
  return `<div class="grade galeria3d">${COTIDIANO.map(x => { const c = Q.nomeCerto(x.cad), f = c.ok ? Q.formulaDe(c.m) : null; return `<article class="cartao g3d">
    <h3>${x.emoji} ${esc(x.titulo)}</h3><p class="suave">${c.ok ? `${esc(c.nome)} · ${f.texto}` : ""}</p>
    <figure class="previa">${c.ok ? estruturaSVG(x.cad, { titulo: x.titulo }) : ""}<figcaption class="sr">${esc(descrever2D(x.cad))}</figcaption></figure>
    <p>🌍 ${esc(x.uso)}</p>${botao3D(x.cad, x.titulo)}</article>`; }).join("")}</div>`;
}
export { ANGULO };
