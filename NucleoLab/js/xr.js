/* =========================================================
   NUCLEO LAB · visor 3D, Realidade Aumentada e Realidade Virtual
   Cenas: átomo (núcleo + eletrosfera), fusão D–T, fissão do U-235 e usina PWR.
   Sem WebGL, cada cena tem descrição em texto e o laboratório 2D correspondente.
   ========================================================= */
import { $, $$, esc, api, celebrar, ler, simples } from "./util.js";

const CENAS = [
  { id: "atomo", ic: "⚛️", nome: "Átomo e núcleo", lab: null },
  { id: "fusao", ic: "☀️", nome: "Fusão D–T", lab: "fusao" },
  { id: "fissao", ic: "💥", nome: "Fissão do ²³⁵U", lab: "fissao" },
  { id: "usina", ic: "🏭", nome: "Usina nuclear", lab: "usina" }
];
const ATOMOS = { h2: { nome: "Deutério (²H)", Z: 1, N: 1 }, he4: { nome: "Hélio-4 (⁴He)", Z: 2, N: 2 }, c12: { nome: "Carbono-12 (¹²C)", Z: 6, N: 6 }, o16: { nome: "Oxigênio-16 (¹⁶O)", Z: 8, N: 8 } };
const TEXTOS = {
  atomo: (a) => `${a.nome}: núcleo com ${a.Z} próton${a.Z > 1 ? "s" : ""} (vermelhos) e ${a.N} nêutron${a.N > 1 ? "s" : ""} (cinza), unidos pela força nuclear forte, e ${a.Z} elétron${a.Z > 1 ? "s" : ""} (azuis) em órbitas ao redor. Fora de escala: o núcleo real é cerca de 100 mil vezes menor que o átomo.`,
  fusao: () => "Um núcleo de deutério (1 próton e 1 nêutron) e um de trítio (1 próton e 2 nêutrons) se aproximam em alta velocidade, vencem a repulsão elétrica e se fundem num flash de energia. Saem um núcleo de hélio-4 e um nêutron rápido, com 17,6 MeV no total.",
  fissao: () => "Um nêutron lento atinge um núcleo grande de urânio-235. O núcleo vibra, se alonga e se divide em dois fragmentos menores, liberando 3 nêutrons e cerca de 200 MeV. Os novos nêutrons podem provocar outras fissões: é a reação em cadeia.",
  usina: () => "Usina PWR: dentro da cúpula de contenção, o reator aquece a água do circuito primário (vermelho), que passa pelo gerador de vapor. O vapor do circuito secundário gira a turbina ligada ao gerador elétrico, volta a ser água no condensador e é resfriado por água externa. A eletricidade segue pelas linhas de transmissão."
};

export async function montar(el, ctx, args){
  const atual = CENAS.find(c => c.id === args[0]) || CENAS[0];
  let atomo = ATOMOS[args[1]] ? args[1] : "he4";
  el.innerHTML = `
  <section class="painel">
    <span class="selo">🥽 Visor 3D · RA · RV · Linha 4: tecnologias imersivas</span>
    <h1>Visor nuclear 3D</h1>
    <p class="muted">${simples() ? "Gire com o dedo ou o mouse. Use os botões RA (sobre a câmera) e RV (com óculos de celular)." : "Arraste para girar, use pinça ou roda do mouse para aproximar. Os botões RA e RV abrem a mesma cena em Realidade Aumentada (WebXR, Quick Look ou câmera sobreposta) e em Realidade Virtual (óculos de celular ou visor WebXR)."}</p>
    <nav class="cenas-nav abas-sim" aria-label="Escolha a cena">
      ${CENAS.map(c => `<a class="btn ${c.id === atual.id ? "pri" : ""}" href="#/xr/${c.id}" ${c.id === atual.id ? 'aria-current="page"' : ""}>${c.ic} ${c.nome}</a>`).join("")}
    </nav>
  </section>
  <section class="painel">
    ${atual.id === "atomo" ? `<div class="btns" role="group" aria-label="Escolha o núcleo">${Object.entries(ATOMOS).map(([k, a]) => `<button type="button" class="btn peq" data-at="${k}" aria-pressed="${k === atomo}">${esc(a.nome)}</button>`).join("")}</div>` : ""}
    <div class="palco-box alto" id="xPalco"></div>
    <div id="xBarra"></div>
    <p id="xDesc" class="dica" aria-live="polite"></p>
    ${atual.lab ? `<p><a class="btn" href="#/laboratorios/${atual.lab}">🔬 Mexer nos números no laboratório</a></p>` : ""}
    <p class="formula">Os modelos são representações didáticas, fora de escala: núcleos e partículas não têm cor nem superfície de verdade.</p>
  </section>`;

  const desc = () => atual.id === "atomo" ? TEXTOS.atomo(ATOMOS[atomo]) : TEXTOS[atual.id]();
  $("#xDesc", el).textContent = desc();
  let usou = false;
  const registrar = async () => { if (usou) return; usou = true; try { celebrar(await api("simulador", { slug: "visor-nuclear-xr" })); } catch (e) { usou = false; } };

  if (!ctx.simAtivo("visor-nuclear-xr")) {
    $("#xPalco", el).outerHTML = `<div class="sem3d"><p>O visor 3D está desativado pelo administrador no momento.</p></div>`;
    return {};
  }
  const C3 = await import("./cena3d.js");
  if (!C3.suporta3D()) {
    $("#xPalco", el).outerHTML = `<div class="sem3d"><p><b>Este aparelho ou navegador não exibe 3D (WebGL).</b> A descrição da cena está abaixo, e os laboratórios 2D funcionam normalmente.</p></div>`;
    return {};
  }
  const palco = new C3.Palco($("#xPalco", el), { rotuloAria: desc(), autoGirar: atual.id === "atomo" });
  const construir = () => CONSTRUTORES[atual.id](C3, { atomo: ATOMOS[atomo] });
  palco.mostrar(construir());
  $("#xBarra", el).innerHTML = C3.barraPalco({});
  C3.ligarBarra($("#xBarra .palco-barra", el), palco, { construir, titulo: atual.nome, descrever: () => ler(desc()) });
  $("#xBarra", el).addEventListener("click", registrar);
  palco.renderer.domElement.addEventListener("pointerdown", registrar, { once: true });
  $$("[data-at]", el).forEach(b => b.onclick = () => {
    atomo = b.dataset.at;
    $$("[data-at]", el).forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    palco.mostrar(construir(), { manterCamera: true });
    $("#xDesc", el).textContent = desc();
    history.replaceState(null, "", `#/xr/atomo/${atomo}`);
    registrar();
  });
  return { desmontar(){ palco.destruir(); try { speechSynthesis.cancel(); } catch (e) {} } };
}

/* ---------- peças ---------- */
const COR = { p: 0xef4444, n: 0x9ca3af, e: 0x38bdf8, U: 0x22c55e, frag: 0xfb923c, He: 0xfb923c };
/* núcleo: Z prótons e N nêutrons empacotados numa esfera (espiral de Fibonacci) */
function nucleo(C3, Z, N, r = 0.32){
  const { THREE } = C3;
  const g = new THREE.Group();
  const A = Z + N, R = r * Math.cbrt(A) * 0.95;
  const tipos = []; for (let i = 0; i < A; i++) tipos.push(i % 2 === 0 ? (tipos.filter(t => t === "p").length < Z ? "p" : "n") : (tipos.filter(t => t === "n").length < N ? "n" : "p"));
  const mP = C3.matBola(COR.p), mN = C3.matBola(COR.n);
  for (let i = 0; i < A; i++) {
    const m = new THREE.Mesh(C3.esfera(r, 24), tipos[i] === "p" ? mP : mN);
    if (A > 1) {
      const y = 1 - (i / (A - 1)) * 2, raio = Math.sqrt(1 - y * y), th = i * 2.39996;
      const d = R * Math.cbrt((i + 0.5) / A) * 1.15;
      m.position.set(Math.cos(th) * raio * d, y * d, Math.sin(th) * raio * d);
    }
    g.add(m);
  }
  return g;
}
/* núcleo grande "resumido": esfera única com textura de pontos (U-235 teria 235 bolinhas) */
function nucleoGrande(C3, cor, raio){
  const { THREE } = C3;
  const m = new THREE.Mesh(C3.esfera(raio, 48), C3.matBola(cor, { roughness: 0.5, clearcoat: 0.4 }));
  return m;
}

const CONSTRUTORES = {
  atomo(C3, { atomo }){
    const { THREE } = C3;
    const grupo = new THREE.Group();
    const nuc = nucleo(C3, atomo.Z, atomo.N); grupo.add(nuc);
    const eletrons = [];
    for (let i = 0; i < atomo.Z; i++) {
      const camada = i < 2 ? 0 : 1, raio = camada ? 4.2 : 2.6;
      const piv = new THREE.Group(); piv.rotation.set(Math.PI / 2 + (i * 0.9) % 1.4 - 0.7, i * 1.3, 0); grupo.add(piv);
      const anel = new THREE.Mesh(new THREE.TorusGeometry(raio, 0.012, 8, 120), new THREE.MeshBasicMaterial({ color: 0x38d5f0, transparent: true, opacity: 0.35 }));
      piv.add(anel);
      const e = new THREE.Mesh(C3.esfera(0.13, 16), C3.matBrilhante(COR.e, 1.4)); e.add(C3.brilho(0x38bdf8, 0.9, 0.8));
      piv.add(e); eletrons.push({ e, raio, fase: i * 2.1 + camada, vel: camada ? 0.9 : 1.4 });
    }
    const rot = C3.rotulo(atomo.nome, { tamanho: 0.3 }); rot.position.set(0, -2.2 - (atomo.Z > 2 ? 1.6 : 0), 0); grupo.add(rot);
    return { grupo, cam: [0, 1.5, 7.5], descricao: TEXTOS.atomo(atomo),
      atualizar(dt, t){ eletrons.forEach(o => o.e.position.set(Math.cos(t * o.vel + o.fase) * o.raio, Math.sin(t * o.vel + o.fase) * o.raio, 0)); nuc.rotation.y += dt * 0.3; } };
  },

  fusao(C3){
    const { THREE } = C3;
    const grupo = new THREE.Group();
    const D = nucleo(C3, 1, 1), T = nucleo(C3, 1, 2), He = nucleo(C3, 2, 2);
    const n = new THREE.Mesh(C3.esfera(0.32, 24), C3.matBola(COR.n));
    const flash = C3.brilho(0xffd27a, 6, 1);
    grupo.add(D, T, He, n, flash);
    const rD = C3.rotulo("²H deutério", { tamanho: 0.26 }), rT = C3.rotulo("³H trítio", { tamanho: 0.26 }), rHe = C3.rotulo("⁴He + 3,5 MeV", { tamanho: 0.26 }), rN = C3.rotulo("nêutron + 14,1 MeV", { tamanho: 0.26 });
    grupo.add(rD, rT, rHe, rN);
    const plasma = new THREE.Mesh(new THREE.TorusGeometry(5.2, 1.4, 24, 90), C3.matVidro(0xb79cff, 0.08)); plasma.rotation.x = Math.PI / 2; grupo.add(plasma);
    const CICLO = 5;
    return { grupo, cam: [0, 3, 12], descricao: TEXTOS.fusao(),
      atualizar(dt, t){
        const f = (t % CICLO) / CICLO;   // 0..1
        const aprox = Math.min(1, f / 0.4);
        const antes = f < 0.42;
        D.visible = T.visible = rD.visible = rT.visible = antes;
        He.visible = n.visible = rHe.visible = rN.visible = !antes;
        const x = 4.5 * (1 - aprox * aprox) + 0.3;
        D.position.set(-x, 0, 0); T.position.set(x, 0, 0); D.rotation.y += dt; T.rotation.y -= dt;
        rD.position.set(-x, 1.1, 0); rT.position.set(x, 1.2, 0);
        const s = Math.max(0, f - 0.42) / 0.58;
        He.position.set(-1.8 * s, 1.0 * s, 0); n.position.set(7 * s, -1.2 * s, 0);
        rHe.position.copy(He.position).add(new THREE.Vector3(0, 1.1, 0)); rN.position.copy(n.position).add(new THREE.Vector3(0, 0.8, 0));
        const fl = f > 0.38 && f < 0.6 ? 1 - Math.abs(f - 0.45) / 0.15 : 0;
        flash.material.opacity = Math.max(0, fl); flash.scale.setScalar(2 + fl * 6);
        plasma.rotation.z += dt * 0.2;
      } };
  },

  fissao(C3){
    const { THREE } = C3;
    const grupo = new THREE.Group();
    const U = nucleoGrande(C3, COR.U, 1.5);
    const f1 = nucleoGrande(C3, COR.frag, 1.1), f2 = nucleoGrande(C3, 0xfbbf24, 1.0);
    const nIn = new THREE.Mesh(C3.esfera(0.28, 20), C3.matBola(COR.n));
    const nOut = [0, 1, 2].map(() => new THREE.Mesh(C3.esfera(0.26, 20), C3.matBola(0xe5e7eb)));
    const flash = C3.brilho(0xffb057, 6, 1);
    grupo.add(U, f1, f2, nIn, flash, ...nOut);
    const rU = C3.rotulo("²³⁵U", { tamanho: 0.3 }), rN = C3.rotulo("nêutron lento", { tamanho: 0.24 }), rF1 = C3.rotulo("¹⁴¹Ba", { tamanho: 0.26 }), rF2 = C3.rotulo("⁹²Kr", { tamanho: 0.26 }), rE = C3.rotulo("≈ 200 MeV + 3 nêutrons", { tamanho: 0.28 });
    grupo.add(rU, rN, rF1, rF2, rE);
    const dirs = [new THREE.Vector3(0.3, 1, 0.4), new THREE.Vector3(-0.2, -1, 0.6), new THREE.Vector3(0.1, 0.2, -1)].map(v => v.normalize());
    const CICLO = 5.5;
    return { grupo, cam: [0, 2.5, 13], descricao: TEXTOS.fissao(),
      atualizar(dt, t){
        const f = (t % CICLO) / CICLO;
        const inteiro = f < 0.45;
        U.visible = rU.visible = inteiro; f1.visible = f2.visible = rF1.visible = rF2.visible = rE.visible = !inteiro;
        nIn.visible = rN.visible = f < 0.3; nOut.forEach(o => o.visible = !inteiro);
        const a = Math.min(1, f / 0.3);
        nIn.position.set(-7 + 5.5 * a, 0, 0); rN.position.set(nIn.position.x, 0.7, 0);
        // vibração e alongamento antes de dividir
        const vib = f > 0.3 && f < 0.45 ? (f - 0.3) / 0.15 : 0;
        U.scale.set(1 + vib * 0.5, 1 - vib * 0.25, 1 - vib * 0.25); U.position.x = Math.sin(t * 60) * 0.05 * vib;
        rU.position.set(0, 2, 0);
        const s = Math.max(0, f - 0.45) / 0.55;
        f1.position.set(-0.8 - 4 * s, 0.2 * s, 0); f2.position.set(0.8 + 4 * s, -0.2 * s, 0);
        rF1.position.copy(f1.position).add(new THREE.Vector3(0, 1.5, 0)); rF2.position.copy(f2.position).add(new THREE.Vector3(0, 1.4, 0));
        rE.position.set(0, -2.6, 0);
        nOut.forEach((o, i) => o.position.copy(dirs[i]).multiplyScalar(0.5 + 6 * s));
        const fl = f > 0.42 && f < 0.62 ? 1 - Math.abs(f - 0.48) / 0.14 : 0;
        flash.material.opacity = Math.max(0, fl); flash.scale.setScalar(2 + fl * 7);
      } };
  },

  usina(C3){
    const { THREE } = C3;
    const grupo = new THREE.Group();
    const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.2 });
    // contenção
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 3, 40, 1, true), C3.matVidro(0xbfe9ff, 0.12)); cup.position.set(-4, 1.5, 0);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.4, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), C3.matVidro(0xbfe9ff, 0.12)); dome.position.set(-4, 3, 0);
    // reator e núcleo brilhante
    const vaso = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 2.2, 32), C3.matMetal(0x64748b)); vaso.position.set(-4.9, 1.2, 0);
    const nucleoR = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.2, 24), C3.matBrilhante(0x38d5f0, 1.8)); nucleoR.position.set(-4.9, 1, 0.01); nucleoR.scale.set(1.01, 1, 1.01);
    const gv = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 2.6, 24), mat(0x94a3b8)); gv.position.set(-3.1, 1.4, 0);
    // turbina e gerador
    const turb = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.8, 2.4, 24), C3.matMetal(0x94a3b8)); turb.rotation.z = Math.PI / 2; turb.position.set(0.6, 0.9, 0);
    const pas = new THREE.Group(); for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.3, 0.25), C3.matMetal(0xe2e8f0)); p.rotation.x = i * Math.PI / 3; pas.add(p); } pas.position.set(-0.75, 0.9, 0);
    const ger = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.2, 1.2), mat(0xfbbf24)); ger.position.set(2.5, 0.75, 0);
    // condensador e torre/mar
    const cond = new THREE.Mesh(new THREE.BoxGeometry(2, 0.6, 1.2), mat(0x0f766e)); cond.position.set(0.6, -0.4, 0);
    const mar = new THREE.Mesh(new THREE.BoxGeometry(5, 0.1, 3), new THREE.MeshStandardMaterial({ color: 0x0369a1, transparent: true, opacity: 0.6 })); mar.position.set(1.5, -1.1, 2.5);
    // linhas de transmissão
    const torre = new THREE.Group();
    for (let i = 0; i < 2; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, 3, 6), C3.matMetal(0xcbd5e1)); t.position.set(4.5 + i * 2, 1.5, 0); torre.add(t); const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.05), C3.matMetal(0xcbd5e1)); b.position.set(4.5 + i * 2, 2.8, 0); torre.add(b); }
    const casa = new THREE.Group(); const corpo = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.9), mat(0xf1f5f9)); const tel = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.5, 4), mat(0xb91c1c)); tel.position.y = 0.6; tel.rotation.y = Math.PI / 4; casa.add(corpo, tel); casa.position.set(8, 0.35, 0);
    grupo.add(cup, dome, vaso, nucleoR, gv, turb, pas, ger, cond, mar, torre, casa);
    // fluxos (partículas ao longo de caminhos)
    const caminho = (pts, cor, qtd) => {
      const curva = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), true);
      const linha = new THREE.Mesh(new THREE.TubeGeometry(curva, 80, 0.04, 6, true), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.45 }));
      grupo.add(linha);
      const bolas = Array.from({ length: qtd }, (_, i) => { const b = new THREE.Mesh(C3.esfera(0.09, 10), C3.matBrilhante(cor, 1.5)); grupo.add(b); return { b, u: i / qtd }; });
      return v => bolas.forEach(o => { o.u = (o.u + v) % 1; o.b.position.copy(curva.getPointAt(o.u)); });
    };
    const prim = caminho([[-4.9, 2.4, 0], [-3.1, 2.8, 0], [-3.1, 0.2, 0], [-4.9, 0, 0]], 0xfb7185, 10);
    const sec = caminho([[-3.1, 2.6, 0.3], [-0.9, 1.6, 0.3], [0.6, -0.1, 0.3], [-3.1, 0.3, 0.3]], 0x7dd3fc, 12);
    const elet = caminho([[2.5, 1.4, 0], [4.5, 2.8, 0], [6.5, 2.8, 0], [8, 0.8, 0], [6.5, 2.75, 0.05], [4.5, 2.75, 0.05]], 0xfde047, 10);
    const rot = (t, x, y, z = 0) => { const r = C3.rotulo(t, { tamanho: 0.24 }); r.position.set(x, y, z); grupo.add(r); };
    rot("Reator", -4.9, 3.6, 0.6); rot("Gerador de vapor", -3.1, 3.2, -0.6); rot("Turbina", 0.2, 2.1); rot("Gerador", 2.5, 1.9); rot("Condensador", 0.6, -0.9, 0.8); rot("Rede elétrica", 5.5, 3.5); rot("Casas", 8, 1.5);
    return { grupo, cam: [1.5, 5, 14], alvo: [1.5, 0.8, 0], descricao: TEXTOS.usina(),
      atualizar(dt, t){ pas.rotation.x += dt * 6; prim(dt * 0.18); sec(dt * 0.12); elet(dt * 0.2); nucleoR.material.emissiveIntensity = 1.5 + Math.sin(t * 3) * 0.3; } };
  }
};
