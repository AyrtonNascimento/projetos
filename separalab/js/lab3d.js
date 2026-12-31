/* SeparaLab 360° · ponte com o 3D, a RA e a RV do LABQUIM (vidrariasequipamentos).
   Nada é copiado: os modelos (modelos3d.js), o visor (visor3d.js) e a RA/RV (rarv.js) são importados
   da pasta do LABQUIM, então qualquer melhoria feita lá aparece aqui. O "three" vem do importmap do index.html.
   Os módulos só carregam quando o estudante pede o 3D (economia de dados no celular). */
import { esc } from "./util.js?v=20261226s";

const BASE = "../vidrariasequipamentos/";   // links e CSS (relativos ao index.html)
const MOD = new URL("../../vidrariasequipamentos/", import.meta.url).href;   // import() é relativo a este arquivo
const V = "?v=20261231a";
let mods = null;
async function carregar(){
  if (!mods) mods = Promise.all([
    import(MOD + "js/visor3d.js" + V), import(MOD + "js/rarv.js?v=20261226b"), import(MOD + "js/modelos3d.js" + V)
  ]).then(([v, r, m]) => ({ ...v, ...r, temModelo: m.temModelo, construir: m.construir }));
  return mods;
}
function cssRV(){   // estilos das telas de RA/RV do LABQUIM, só quando forem usadas
  if (document.getElementById("cssRarv")) return;
  const l = document.createElement("link"); l.id = "cssRarv"; l.rel = "stylesheet"; l.href = BASE + "rarv.css?v=20261226c"; document.head.appendChild(l);
}
export const ACERVO = () => window.LABQUIM_ACERVO || [];
export const itemLab = id => ACERVO().find(m => m.id === id);
export const nomeLab = id => (itemLab(id) || { nome: id }).nome;

/* Visor 3D com seletor das peças, RA e RV.
   ids: peças do LABQUIM (as que não existirem no acervo são ignoradas, sem botão falso). */
export function painel3D(el, ids, { titulo = "Peças em 3D, RA e RV", aberto = false } = {}){
  const lista = [...new Set(ids)].filter(itemLab);
  if (!lista.length) { el.innerHTML = ""; return { parar(){} }; }
  el.innerHTML = `<div class="p3d">
    <div class="linha"><b>🧊 ${esc(titulo)}</b><span class="dica">Modelos do LABQUIM (Vidrarias e Equipamentos)</span></div>
    <div class="chips p3d-chips" role="group" aria-label="Escolha a peça">${lista.map((id, i) => `<button type="button" class="chip" data-p="${id}" aria-pressed="${i === 0}">${esc(nomeLab(id))}</button>`).join("")}</div>
    <div class="p3d-palco" hidden><div class="p3d-visor" aria-label="Modelo 3D"></div><p class="p3d-med dica" aria-live="polite"></p></div>
    <div class="linha p3d-bts">
      <button type="button" class="bt" data-a="ver">🧊 Ver em 3D</button>
      <button type="button" class="bt mini" data-a="ra" hidden>📱 RA na mesa</button>
      <button type="button" class="bt mini" data-a="caixa">🥽 Óculos VR Box</button>
      <button type="button" class="bt mini" data-a="xr" hidden>🕶️ Visor de RV</button>
      <button type="button" class="bt mini" data-a="tela">📱 Bancada virtual</button>
      <a class="bt mini" data-a="mais" target="_blank" rel="noopener">Mais modos (iPhone, câmera, cartão QR)</a>
      <a class="bt mini" data-a="ficha" target="_blank" rel="noopener">📄 Ficha</a>
    </div>
    <p class="dica p3d-msg" role="status"></p></div>`;
  let atual = lista[0], visor = null;
  const $q = s => el.querySelector(s), msg = t => { $q(".p3d-msg").textContent = t; };
  const links = () => { $q("[data-a=mais]").href = BASE + "ra.html?m=" + encodeURIComponent(atual); $q("[data-a=ficha]").href = BASE + "index.html?m=" + encodeURIComponent(atual); };
  links();
  el.querySelectorAll("[data-p]").forEach(b => b.onclick = () => {
    atual = b.dataset.p; el.querySelectorAll("[data-p]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); links();
    if (visor) { visor.mostrar(atual); $q(".p3d-med").textContent = nomeLab(atual) + (visor.medida() ? " · " + visor.medida() : ""); }
  });
  const ver = async () => {
    const m = await carregar().catch(() => null);
    if (!m) { msg("Não foi possível carregar os modelos 3D agora. Verifique a conexão."); return; }
    if (!m.suporta3D()) { msg("Este aparelho ou navegador não exibe 3D (WebGL). Use a ficha do LABQUIM, com foto e descrição."); return; }
    $q(".p3d-palco").hidden = false; $q("[data-a=ver]").hidden = true;
    visor = new m.Visor($q(".p3d-visor"), { foto: true }); visor.aoMedir = () => { $q(".p3d-med").textContent = nomeLab(atual) + " · " + visor.medida(); };
    visor.mostrar(atual); $q(".p3d-med").textContent = nomeLab(atual) + (visor.medida() ? " · " + visor.medida() : "");
  };
  $q("[data-a=ver]").onclick = ver;
  // recursos que dependem do aparelho: só aparecem se funcionarem
  carregar().then(async m => {
    if (await m.suportaXR("immersive-ar")) $q("[data-a=ra]").hidden = false;
    if (await m.suportaXR("immersive-vr")) $q("[data-a=xr]").hidden = false;
  }).catch(() => {});
  $q("[data-a=ra]").onclick = async () => { const m = await carregar(); cssRV(); m.iniciarWebXR(atual, () => {}).catch(e => msg("A RA não iniciou: " + (e.message || e))); };
  ["caixa", "xr", "tela"].forEach(modo => $q(`[data-a=${modo}]`).onclick = async () => {
    const m = await carregar(); cssRV(); if (visor) visor.renderer.setAnimationLoop(null);
    try { await m.iniciarRV(lista, atual, modo, () => { if (visor) visor.renderer.setAnimationLoop(visor.quadro); }); }
    catch (e) { msg("A RV não iniciou: " + (e.message || e)); if (visor) visor.renderer.setAnimationLoop(visor.quadro); }
  });
  if (aberto) ver();
  return { parar(){ if (visor) { visor.destruir(); visor = null; } } };
}

/* Montagem 3D com peças do LABQUIM em tamanho real.
   plano: [{ id, passo, pos: T => ({ x, y, z, rz, ry }) }] — T[id] é o tamanho (m) de cada peça já construída.
   Devolve { ate(n): mostra as peças com passo <= n, destacar(id), parar() } ou null se não houver 3D. */
export async function montagem3D(el, plano, { altura = 380 } = {}){
  const m = await carregar().catch(() => null);
  if (!m || !m.suporta3D()) { el.innerHTML = `<p class="nota">Este aparelho não exibe 3D (WebGL). A montagem segue em texto.</p>`; return null; }
  const THREE = await import("three");
  el.innerHTML = `<div class="p3d-visor" style="height:${altura}px" aria-label="Montagem em 3D com as peças do LABQUIM"></div><p class="dica">Arraste para girar; pinça ou roda do mouse para aproximar. Peças do LABQUIM em tamanho real.</p>`;
  const visor = new m.Visor(el.firstElementChild, { autoGirar: false, foto: true });
  const g = new THREE.Group(), pecas = {}, T = {};
  for (const p of plano) { const o = m.construir(p.id); if (!o) continue; pecas[p.id] = o; if (o.userData.pronto) await o.userData.pronto.catch(() => {}); T[p.id] = o.userData.tamanho; }
  for (const p of plano) { const o = pecas[p.id]; if (!o) continue; const q = p.pos(T); o.position.set(q.x || 0, q.y || 0, q.z || 0); o.rotation.set(0, q.ry || 0, q.rz || 0); o.userData.passo = p.passo; g.add(o); }
  const medir = () => { const b = new THREE.Box3().setFromObject(g), t = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()); g.children.forEach(o => { o.position.x -= c.x; o.position.z -= c.z; }); g.userData.tamanho = { x: t.x, y: t.y, z: t.z, max: Math.max(t.x, t.y, t.z) }; };
  medir();
  /* antes de montar, as peças esperam separadas na frente da bancada, em duas fileiras (as compridas, deitadas) */
  const ordem = plano.map(p => pecas[p.id]).filter(Boolean), COL = 4, DX = .17;
  ordem.forEach((o, k) => { o.userData.montada = { p: o.position.clone(), r: o.rotation.clone() };
    const t = o.userData.tamanho || {}, deitar = (t.y || 0) > .3 && k > 0, c = k % COL, l = Math.floor(k / COL), n = Math.min(COL, ordem.length - l * COL);
    o.userData.separada = { p: new THREE.Vector3((c - (n - 1) / 2) * DX, deitar ? .02 : 0, .2 + l * .17 + (deitar ? (t.y || 0) / 2 : 0)), r: new THREE.Euler(deitar ? -Math.PI / 2 : 0, 0, 0) }; });
  g.userData.tamanho = { ...g.userData.tamanho, z: Math.max(g.userData.tamanho.z || 0, .5) };
  visor.mostrar("montagem", g);
  let caixa = null;   // contorno da peça em destaque (os materiais do LABQUIM são compartilhados: não se mexe neles)
  return {
    ate(n){ g.children.forEach(o => { const m = (o.userData.passo ?? 0) <= n, q = m ? o.userData.montada : o.userData.separada; o.visible = true; if (q) { o.position.copy(q.p); o.rotation.copy(q.r); } }); if (caixa) caixa.update(); },
    destacar(id){
      if (caixa) { visor.cena.remove(caixa); caixa = null; }
      const o = pecas[id]; if (!o || !o.visible) return;
      caixa = new THREE.BoxHelper(o, 0x12a37a); visor.cena.add(caixa);
    },
    parar(){ visor.destruir(); }
  };
}
