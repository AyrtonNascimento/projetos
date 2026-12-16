/* GEPTEC Publicações · visor de modelos .stl com a three.js que já está no site (sem importmap: endereços completos). */
export async function verSTL(el, url, alt){
  const T = await import("../../FarmAtomico/lib/three/three.module.min.js"), b = await (await fetch(url)).arrayBuffer(), v = new DataView(b), n = b.byteLength > 84 ? v.getUint32(80, true) : 0, pos = [];
  if (n && 84 + n * 50 === b.byteLength) for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) pos.push(v.getFloat32(84 + i * 50 + 12 + k * 4, true));
  else for (const m of new TextDecoder().decode(b).matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g)) pos.push(+m[1], +m[2], +m[3]);
  if (pos.length < 9) throw new Error("STL vazio");
  el.innerHTML = `<canvas class="pb-3d" tabindex="0" role="img"></canvas><p class="pb-nota">Arraste ou use as setas para girar; use + e − para aproximar.</p>`;
  const c = el.firstElementChild; c.setAttribute("aria-label", alt); const w = c.clientWidth, h = c.clientHeight, r = new T.WebGLRenderer({ canvas: c, antialias: true }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.setSize(w, h, false);
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.center(); g.computeBoundingSphere(); const R = g.boundingSphere.radius || 1;
  const s = new T.Scene(); s.background = new T.Color(0xe9eef4); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0x257de0, roughness: .6, side: T.DoubleSide })); m.rotation.x = -1.1; s.add(m, new T.HemisphereLight(0xffffff, 0x667788, 2.2)); const l = new T.DirectionalLight(0xffffff, 1.6); l.position.set(1, 2, 3); s.add(l);
  const cam = new T.PerspectiveCamera(40, w / h, R / 50, R * 30); let d = R * 3.4; const pinta = () => { cam.position.z = d; r.render(s, cam); }; pinta();
  let p = null; c.onpointerdown = e => { p = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); }; c.onpointerup = () => p = null; c.onpointermove = e => { if (!p) return; m.rotation.y += (e.clientX - p[0]) * .01; m.rotation.x += (e.clientY - p[1]) * .01; p = [e.clientX, e.clientY]; pinta(); };
  const zoom = k => { d = Math.min(R * 12, Math.max(R * 1.3, d * k)); pinta(); }; c.addEventListener("wheel", e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.1 : .9); }, { passive: false });
  c.onkeydown = e => { const a = { ArrowLeft: ["y", -.15], ArrowRight: ["y", .15], ArrowUp: ["x", -.15], ArrowDown: ["x", .15] }[e.key]; if (a) { e.preventDefault(); m.rotation[a[0]] += a[1]; pinta(); } else if (e.key === "+" || e.key === "=") zoom(.9); else if (e.key === "-") zoom(1.1); };
}
