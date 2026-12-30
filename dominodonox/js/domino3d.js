/* DOMINOX Digital · a fileira de peças em 3D da página inicial: um toque derruba, outro levanta. */
import { semAnimar, tocar } from "./util.js";
import { PECAS } from "./pecas.js"; import { embaralhar } from "./motor.js"; import { pintar, fonte } from "./arte.js";
const tem3D = () => { try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { return false; } };
export async function fileira(el, { conj = "revisado", aoCair = () => {} } = {}){
  if (!tem3D()) return null; const T = await import("three"); await fonte; if (!el.isConnected) return null;
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; el.innerHTML = ""; el.appendChild(r.domElement); r.domElement.setAttribute("aria-hidden", "true");
  const C = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.1, 80); C.add(new T.HemisphereLight(0xffffff, 0xb9bfe0, 2.1)); const sol = new T.DirectionalLight(0xffffff, 2.2); sol.position.set(-7, 11, 7); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -10, right: 10, top: 9, bottom: -9 }); sol.shadow.radius = 5; C.add(sol);
  const chao = new T.Mesh(new T.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: 0.2 })); chao.receiveShadow = true; C.add(chao);
  const N = innerWidth < 700 ? 11 : 13, L = 1.28, A = 2.5, G = 0.3, D = 0.92, sel = embaralhar(PECAS.map(p => p.n)).slice(0, N), verso = new T.TextureLoader().load("pecas/verso.webp", () => desenhar()); verso.colorSpace = T.SRGBColorSpace;
  const lado = new T.MeshStandardMaterial({ color: 0x363435, roughness: 0.5 }), tras = new T.MeshStandardMaterial({ map: verso, roughness: 0.6 }), geo = new T.BoxGeometry(G, A, L);
  const P = sel.map((n, i) => { const t = new T.CanvasTexture(pintar(document.createElement("canvas"), n, conj, 256)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const m = new T.Mesh(geo, [tras, lado, lado, lado, lado, lado]); m.material[1] = new T.MeshStandardMaterial({ map: t, roughness: 0.42 }); m.position.set(-G / 2, A / 2, 0); m.castShadow = m.receiveShadow = true; const g = new T.Group(); g.add(m); // o eixo fica na aresta de baixo, do lado para onde a peça cai
    const u = i - (N - 1) / 2; g.position.set(u * D, 0, -u * u * 0.045); g.rotation.y = u * 0.085; C.add(g); return g; });
  const fimA = Math.PI / 2 - Math.atan(G / D), PASSO = 0.085, DUR = 0.42; let vivo = true, estado = "pe", quadro = 0;
  const pose = t => P.forEach((g, i) => { const x = Math.max(0, Math.min(1, (t - i * PASSO) / DUR)); g.children[0].parent.rotation.order = "YXZ"; g.rotation.z = -x * x * (i === N - 1 ? Math.PI / 2 : fimA); });
  const desenhar = () => { if (vivo) r.render(C, cam); };
  function medir(){ const w = el.clientWidth || 300, h = el.clientHeight || 300, e = w / h; r.setSize(w, h, false); cam.aspect = e; const d = e > 1.5 ? 14.4 : e > 1.25 ? 16 : 18.4; cam.position.set(-d * 0.5, d * 0.42, d * 0.76); cam.lookAt(-0.3, 0.75, -0.4); cam.updateProjectionMatrix(); desenhar(); }
  const ro = new ResizeObserver(medir); ro.observe(el); pose(0); medir();
  const total = N * PASSO + DUR;
  function mover(){
    if (estado === "indo") return; const cai = estado === "pe", acaba = () => { estado = cai ? "caida" : "pe"; pose(cai ? total : 0); desenhar(); if (cai) aoCair(); }; if (semAnimar()) return acaba(); estado = "indo"; let t0 = null, batidas = 0;
    const p = t => { if (!vivo) return; t0 ??= t; const s = (t - t0) / 1000 * (cai ? 1 : 1.5); if (s >= total) return acaba(); pose(cai ? s : total - s); if (cai && Math.floor((s - DUR * 0.7) / PASSO) >= batidas) { batidas++; tocar("tique"); } desenhar(); quadro = requestAnimationFrame(p); }; quadro = requestAnimationFrame(p); setTimeout(() => { if (vivo && estado === "indo") { cancelAnimationFrame(quadro); acaba(); } }, total * 1000 + 1500);
  }
  return { mover, renderer: r, camera: cam, get caida(){ return estado === "caida"; }, destruir(){ vivo = false; cancelAnimationFrame(quadro); ro.disconnect(); C.traverse(o => { o.geometry?.dispose(); if (o.material) [].concat(o.material).forEach(m => { m.map?.dispose(); m.dispose(); }); }); r.dispose(); r.forceContextLoss(); el.innerHTML = ""; } };
}
