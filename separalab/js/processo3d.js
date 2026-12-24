/* SeparaLab 360° · player das cenas 3D dos processos: passo a passo, narração, foto, vídeo, RA e RV.
   A cena (cenas3d.js) usa os modelos do LABQUIM; na RA e na RV ela entra como uma peça a mais do acervo,
   registrada só enquanto o estudante está na página. */
import * as THREE from "three";
import { esc, ler, reduzMov } from "./util.js";
import { carregarLab, gravador } from "./bequer3d.js?v=4";
import { kit, CENA_DE } from "./cenas3d.js?v=2";

const MOD = new URL("../../vidrariasequipamentos/", import.meta.url).href, V = "?v=20261220a";
let rv = null; const carregarRV = () => rv || (rv = import(MOD + "js/rarv.js" + V));
function cssRV(){ if (document.getElementById("cssRarv")) return; const l = document.createElement("link"); l.id = "cssRarv"; l.rel = "stylesheet"; l.href = "../vidrariasequipamentos/rarv.css" + V; document.head.appendChild(l); }
export const temCena = id => !!CENA_DE[id];

/* monta a cena, aplica o estado (passo s, progresso k) e anima os efeitos contínuos */
function instanciar(L, id, X){
  const K = kit(L), cena = CENA_DE[id](K, X);
  const aplicar = (s, k) => { for (let i = 0; i < s; i++) cena.passos[i][3](1); cena.passos[s][3](k); };
  aplicar(0, 0);
  return { K, cena, aplicar, tick: t => K.anims.forEach(f => f(t)) };
}

export async function cena3D(el, id, { altura = 420, aoPasso } = {}){
  if (!CENA_DE[id]) { el.innerHTML = ""; return null; }
  el.innerHTML = `<p class="dica">Carregando a simulação 3D…</p>`;
  const [L, dest] = await Promise.all([carregarLab(), id.startsWith("destilacao") ? import("./destilacao.js?v=3") : Promise.resolve({})]).catch(() => [null]);
  if (!L || !L.suporta3D()) { el.innerHTML = `<p class="nota">Este aparelho não exibe 3D (WebGL). Os passos do processo aparecem em texto logo abaixo.</p>`; return null; }
  const X = { PLANO: dest.PLANO };
  let I = instanciar(L, id, X); const { cena } = I, N = cena.passos.length;
  el.innerHTML = `<div class="c3d">
    <div class="c3d-topo"><b>🎬 ${esc(cena.titulo)}</b><span class="dica">simulação 3D com as vidrarias do LABQUIM em tamanho real</span></div>
    <div class="b3d-palco c3d-palco" style="height:${altura}px"><div class="c3d-leg" aria-hidden="true"></div></div>
    <div class="c3d-barra" role="progressbar" aria-label="Progresso da simulação" aria-valuemin="0" aria-valuemax="${N}"><i></i></div>
    <div class="linha c3d-ctl">
      <button type="button" class="bt mini" data-a="ant" aria-label="Passo anterior">⏮</button>
      <button type="button" class="bt pri" data-a="play">▶ Ver o processo</button>
      <button type="button" class="bt mini" data-a="prox" aria-label="Próximo passo">⏭</button>
      <button type="button" class="bt mini" data-a="re">↺ Recomeçar</button>
      <button type="button" class="bt mini" data-a="voz" aria-pressed="false">🔊 Narrar</button>
      <button type="button" class="bt mini" data-a="foto">📷 Foto</button>
      <button type="button" class="bt mini" data-a="grav" hidden>⏺ Gravar vídeo</button>
    </div>
    <div class="linha c3d-ctl">
      <button type="button" class="bt mini" data-a="ra" hidden>📱 RA na mesa</button>
      <button type="button" class="bt mini" data-a="caixa">🥽 Óculos VR Box</button>
      <button type="button" class="bt mini" data-a="tela">📱 Bancada virtual</button>
      <button type="button" class="bt mini" data-a="xr" hidden>🕶️ Visor de RV</button>
    </div>
    <ol class="c3d-passos">${cena.passos.map((p, i) => `<li><button type="button" data-p="${i}"><b>${i + 1}</b> ${esc(p[0])}</button></li>`).join("")}</ol>
    <div class="c3d-agora" aria-live="polite"></div>
    <p class="dica c3d-msg" role="status"></p></div>`;
  const $q = s => el.querySelector(s), palco = $q(".c3d-palco");
  const visor = new L.Visor(palco, { autoGirar: false, foto: true });
  const box = new THREE.Box3(); I.K.g.updateMatrixWorld(true);
  I.K.g.children.forEach(o => { if (o.userData.semMedida || o.isSprite || o.isInstancedMesh || !o.visible) return; o.traverse(m => { if (m.isMesh && !m.isInstancedMesh && m.visible) box.expandByObject(m, false); }); });
  if (box.isEmpty()) box.setFromObject(I.K.g);
  const t3 = box.getSize(new THREE.Vector3()), cx = box.getCenter(new THREE.Vector3());
  I.K.g.userData.tamanho = { x: t3.x, y: t3.y, z: t3.z, max: Math.max(t3.x, t3.y, t3.z) };
  visor.mostrar("sl-cena", I.K.g); visor.controles.target.set(cx.x, cx.y, cx.z); visor.camera.position.x += cx.x; visor.camera.position.z += cx.z; visor.controles.update();
  let s = 0, k = 0, play = false, voz = false, hora = 0, ult = performance.now(), espera = 0;
  const mostrar = () => {
    const [tit, conc] = cena.passos[s];
    $q(".c3d-agora").innerHTML = `<p class="c3d-num">Passo ${s + 1} de ${N}</p><h3>${esc(tit)}</h3><p>${esc(conc)}</p>`;
    $q(".c3d-leg").textContent = `${s + 1}/${N} · ${tit}`;
    el.querySelectorAll("[data-p]").forEach((b, i) => { b.classList.toggle("feito", i < s); b.classList.toggle("atual", i === s); b.setAttribute("aria-current", i === s ? "step" : "false"); });
    if (voz) ler(`${tit}. ${conc}`);
  };
  const barra = () => { $q(".c3d-barra i").style.width = ((s + k) / N * 100) + "%"; $q(".c3d-barra").setAttribute("aria-valuenow", String(s + 1)); };
  const ir = (n, kk = 0) => { const antes = s; s = Math.max(0, Math.min(N - 1, n)); k = kk; I.aplicar(s, k); mostrar(); barra(); if (aoPasso && s !== antes) aoPasso(s); };
  const parar = () => { play = false; $q("[data-a=play]").textContent = s === N - 1 && k >= 1 ? "↺ Ver de novo" : "▶ Continuar"; };
  const q0 = visor.quadro;
  visor.quadro = () => {
    const agora = performance.now(), dt = Math.min(.1, (agora - ult) / 1000); ult = agora;
    if (!reduzMov() || play) hora += dt;
    if (play) {
      if (espera > 0) { espera -= dt; if (espera <= 0) { ir(s + 1); } }
      else { k = Math.min(1, k + dt / cena.passos[s][2]); I.aplicar(s, k); barra(); if (k >= 1) { if (s < N - 1) espera = voz ? 2.5 : .9; else parar(); } }
    }
    I.tick(hora); q0();
  };
  visor.renderer.setAnimationLoop(visor.quadro);
  const io = new IntersectionObserver(([en]) => visor.renderer.setAnimationLoop(en.isIntersecting ? visor.quadro : null)); io.observe(palco);
  const grav = gravador(visor.renderer.domElement, () => `${cena.titulo} · passo ${s + 1}: ${cena.passos[s][0]}`, "separalab-" + id);
  $q("[data-a=grav]").hidden = !grav.podeGravar();
  el.addEventListener("click", e => {
    const p = e.target.closest("[data-p]"); if (p) { play = false; ir(+p.dataset.p); parar(); return; }
    const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a;
    if (a === "play") { if (play) { parar(); return; } if (s === N - 1 && k >= 1) ir(0); play = true; espera = 0; b.textContent = "⏸ Pausar"; if (voz && k === 0) mostrar(); }
    if (a === "ant") { play = false; ir(k > .05 ? s : s - 1); parar(); }
    if (a === "prox") { play = false; ir(s, 1); if (s < N - 1) ir(s + 1); parar(); }
    if (a === "re") { play = false; ir(0); parar(); }
    if (a === "voz") { voz = !voz; b.setAttribute("aria-pressed", String(voz)); if (voz) mostrar(); else if ("speechSynthesis" in window) speechSynthesis.cancel(); }
    if (a === "foto") grav.foto();
    if (a === "grav") { const on = grav.gravar(); b.textContent = on ? "⏹ Parar e salvar o vídeo" : "⏺ Gravar vídeo"; b.classList.toggle("pri", on); if (on && !play) { ir(0); play = true; $q("[data-a=play]").textContent = "⏸ Pausar"; } }
    if (["ra", "caixa", "tela", "xr"].includes(a)) abrirRV(a);
  });
  /* RA e RV: a cena vira uma peça do acervo (temporária), com a animação rodando por conta própria */
  const ID = "sl-cena-" + id; let anima = 0;
  const registrar = () => {
    L.CONSTRUTORES[ID] = () => { const J = instanciar(L, id, X); J.aplicar(s, k); let tt = 0, ss = s, kk = k; clearInterval(anima);
      anima = setInterval(() => { tt += .033; if (kk < 1) { kk = Math.min(1, kk + .033 / cena.passos[ss][2]); } else if (ss < N - 1) { ss++; kk = 0; } else { ss = 0; kk = 0; } J.aplicar(ss, kk); J.tick(tt); }, 33);
      return J.K.g; };
    const A = window.LABQUIM_ACERVO; if (A && !A.some(m => m.id === ID)) A.push({ id: ID, nome: cena.titulo, categoria: "Processos de separação (SeparaLab)", modelo3d: "original" });
  };
  const desregistrar = () => { clearInterval(anima); delete L.CONSTRUTORES[ID]; const A = window.LABQUIM_ACERVO; if (A) { const i = A.findIndex(m => m.id === ID); if (i >= 0) A.splice(i, 1); } };
  async function abrirRV(modo){
    const R = await carregarRV().catch(() => null); if (!R) { $q(".c3d-msg").textContent = "Não foi possível carregar a RA/RV agora."; return; }
    cssRV(); registrar(); visor.renderer.setAnimationLoop(null);
    const volta = () => { clearInterval(anima); visor.renderer.setAnimationLoop(visor.quadro); };
    try { if (modo === "ra") await R.iniciarWebXR(ID, volta); else await R.iniciarRV([ID], ID, modo, volta); }
    catch (e) { $q(".c3d-msg").textContent = "A RA/RV não iniciou: " + (e.message || e); volta(); }
  }
  carregarRV().then(async R => { if (await R.suportaXR("immersive-ar")) $q("[data-a=ra]").hidden = false; if (await R.suportaXR("immersive-vr")) $q("[data-a=xr]").hidden = false; }).catch(() => {});
  ir(0); parar(); $q("[data-a=play]").textContent = "▶ Ver o processo";
  /* aula ao vivo: quem conduz muda a etapa e a turma acompanha (a etapa é tocada até o fim, sem pular para a próxima) */
  const irPara = n => { if (n === s) return; play = false; ir(n); parar(); if (!reduzMov()) { const t0 = performance.now(), dur = cena.passos[s][2] * 1000, alvo = s; const passo = () => { if (s !== alvo || play) return; k = Math.min(1, (performance.now() - t0) / dur); I.aplicar(s, k); barra(); if (k < 1) requestAnimationFrame(passo); }; requestAnimationFrame(passo); } else ir(n, 1); };
  return { total: N, passo: () => s, irPara, parar(){ io.disconnect(); clearInterval(anima); desregistrar(); if ("speechSynthesis" in window && voz) speechSynthesis.cancel(); visor.destruir(); } };
}
