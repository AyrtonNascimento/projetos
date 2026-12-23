/* SeparaLab 360° · ponte com o 3D, a RA e a RV do LABQUIM (vidrariasequipamentos).
   Nada é copiado: os modelos (modelos3d.js), o visor (visor3d.js) e a RA/RV (rarv.js) são importados
   da pasta do LABQUIM, então qualquer melhoria feita lá aparece aqui. O "three" vem do importmap do index.html.
   Os módulos só carregam quando o estudante pede o 3D (economia de dados no celular). */
import { esc } from "./util.js";

const BASE = "../vidrariasequipamentos/";   // links e CSS (relativos ao index.html)
const MOD = new URL("../../vidrariasequipamentos/", import.meta.url).href;   // import() é relativo a este arquivo
const V = "?v=20261220a";
let mods = null;
async function carregar(){
  if (!mods) mods = Promise.all([
    import(MOD + "js/visor3d.js" + V), import(MOD + "js/rarv.js" + V), import(MOD + "js/modelos3d.js" + V)
  ]).then(([v, r, m]) => ({ ...v, ...r, temModelo: m.temModelo }));
  return mods;
}
function cssRV(){   // estilos das telas de RA/RV do LABQUIM, só quando forem usadas
  if (document.getElementById("cssRarv")) return;
  const l = document.createElement("link"); l.id = "cssRarv"; l.rel = "stylesheet"; l.href = BASE + "rarv.css" + V; document.head.appendChild(l);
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
    visor = new m.Visor($q(".p3d-visor")); visor.aoMedir = () => { $q(".p3d-med").textContent = nomeLab(atual) + " · " + visor.medida(); };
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
