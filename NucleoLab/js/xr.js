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
  usina: () => "Do núcleo do átomo à tomada da sua casa: a fissão do urânio-235 aquece a água do circuito primário (vermelho) no reator; no gerador de vapor, a água do secundário vira vapor e gira a turbina ligada ao gerador elétrico; o condensador, resfriado pela água do mar (verde), devolve o vapor ao estado líquido; o transformador eleva a tensão e as torres levam a eletricidade (amarelo) até o poste e a casa, onde a luminária acende na tomada. O passeio passa por 7 etapas."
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
  const C3 = await import("./cena3d.js" + new URL(import.meta.url).search);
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

  /* Usina completa: do núcleo do átomo à tomada da casa, com passeio guiado em 7 etapas.
     O passeio avança sozinho a cada DUR segundos; irEtapa(i) pula para uma parte (botões, toque, controle). */
  usina(C3, opts = {}){
    const { THREE } = C3;
    const grupo = new THREE.Group();
    const OFF = -1.6;                          // centraliza a maquete (x de -10,4 a 13,6)
    const cena = new THREE.Group(); cena.position.x = OFF; grupo.add(cena);
    const mat = (c, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0.15, ...x });
    const pos = (m, x, y, z = 0, pai = cena) => { m.position.set(x, y, z); pai.add(m); return m; };
    const cil = (rt, rb, h, seg = 24) => new THREE.CylinderGeometry(rt, rb, h, seg);
    const caixa = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const barra = (a, b, r, m, pai = cena) => {   // cilindro de a até b
      const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va);
      const me = new THREE.Mesh(cil(r, r, d.length(), 6), m);
      me.position.copy(va).add(vb).multiplyScalar(0.5);
      me.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); pai.add(me); return me;
    };
    const vao = (a, b, sag, n = 8) => Array.from({ length: n }, (_, i) => { const t = (i + 1) / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; });
    const rot = (t, x, y, z = 0) => { const r = C3.rotulo(t, { tamanho: 0.26 }); r.position.set(x, y, z); cena.add(r); return r; };

    /* terreno e mar */
    pos(new THREE.Mesh(caixa(24, 0.2, 8), mat(0x1e293b)), 1.6, -0.1);
    pos(new THREE.Mesh(caixa(7, 0.06, 2.6), mat(0x0369a1, { transparent: true, opacity: 0.8, emissive: 0x075985, emissiveIntensity: 0.4 })), -2.2, 0.03, 2.65);

    /* 1 · contenção, reator, varetas e barras de controle */
    pos(new THREE.Mesh(cil(2.2, 2.2, 2.8, 40), C3.matVidro(0xbfe9ff, 0.1)), -7, 1.4);
    pos(new THREE.Mesh(new THREE.SphereGeometry(2.2, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), C3.matVidro(0xbfe9ff, 0.1)), -7, 2.8);
    pos(new THREE.Mesh(cil(0.66, 0.66, 2.2, 32), C3.matVidro(0x94a3b8, 0.3)), -7.8, 1.2);
    pos(new THREE.Mesh(cil(0.72, 0.72, 0.16, 32), C3.matMetal(0x64748b)), -7.8, 2.36);
    pos(new THREE.Mesh(cil(0.72, 0.72, 0.16, 32), C3.matMetal(0x64748b)), -7.8, 0.06);
    const mVareta = C3.matBrilhante(0x38d5f0, 1.6);
    for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) pos(new THREE.Mesh(cil(0.06, 0.06, 1.4, 8), mVareta), -7.8 + i * 0.2, 1.0, k * 0.2);
    const controle = new THREE.Group(); pos(controle, -7.8, 0, 0);
    [[-0.1, -0.1], [0.1, 0.1], [-0.1, 0.1], [0.1, -0.1]].forEach(([x, z]) => pos(new THREE.Mesh(cil(0.04, 0.04, 1.3, 8), mat(0x111827)), x, 1.95, z, controle));
    const brilhoNucleo = pos(C3.brilho(0x38d5f0, 2.4, 0.6), -7.8, 1.0, 0);
    pos(new THREE.Mesh(cil(0.24, 0.24, 1.3, 20), C3.matMetal(0x94a3b8)), -7, 1.0, -1.1);           // pressurizador
    /* 2 · gerador de vapor */
    pos(new THREE.Mesh(cil(0.42, 0.52, 2.6), C3.matMetal(0x94a3b8)), -6.1, 1.4);
    pos(new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), C3.matMetal(0x94a3b8)), -6.1, 2.7);

    /* 0 · lupa no núcleo: fissão do U-235 em miniatura acima da contenção */
    const lupa = new THREE.Group(); pos(lupa, -7.8, 6.5, 0);
    lupa.add(new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.03, 8, 80), new THREE.MeshBasicMaterial({ color: 0x38d5f0, transparent: true, opacity: 0.7 })));
    const mU = new THREE.Mesh(C3.esfera(0.38, 32), C3.matBola(0x22c55e));
    const fr1 = new THREE.Mesh(C3.esfera(0.27, 24), C3.matBola(0xfb923c)), fr2 = new THREE.Mesh(C3.esfera(0.25, 24), C3.matBola(0xfbbf24));
    const nEnt = new THREE.Mesh(C3.esfera(0.09, 12), C3.matBola(0x9ca3af));
    const nSai = [0, 1, 2].map(() => new THREE.Mesh(C3.esfera(0.08, 12), C3.matBola(0xe5e7eb)));
    const flashU = C3.brilho(0xffb057, 1.5, 0);
    lupa.add(mU, fr1, fr2, nEnt, flashU, ...nSai);
    const dirsN = [[0.5, 0.8, 0.3], [-0.3, -0.9, 0.4], [0.4, -0.2, -0.9]].map(v => new THREE.Vector3(...v).normalize());
    const traco = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-7.8, 5.45, 0), new THREE.Vector3(-7.8, 1.8, 0)]), new THREE.LineDashedMaterial({ color: 0x38d5f0, dashSize: 0.15, gapSize: 0.12 }));
    traco.computeLineDistances(); cena.add(traco);

    /* 3 · turbina (sobre o condensador) e gerador elétrico */
    pos(new THREE.Mesh(caixa(2.6, 0.9, 1.4), mat(0x0f766e)), -2.2, 0.45);                               // 4 · condensador
    pos(new THREE.Mesh(cil(0.55, 0.85, 2.4, 32), C3.matVidro(0xcbd5e1, 0.22)), -2.2, 1.6).rotation.z = Math.PI / 2;
    const pas = new THREE.Group(); pos(pas, -2.2, 1.6, 0);
    const mPa = C3.matMetal(0xe2e8f0);
    [-0.8, 0, 0.8].forEach((x, k) => { const r = 0.5 + k * 0.13; for (let i = 0; i < 8; i++) { const p = new THREE.Mesh(caixa(0.05, r * 1.7, 0.16), mPa); p.position.x = x; p.rotation.x = i * Math.PI / 8; pas.add(p); } });
    barra([-3.5, 1.6, 0], [0.9, 1.6, 0], 0.07, C3.matMetal(0x475569));                                   // eixo
    pos(new THREE.Mesh(caixa(1.3, 0.9, 1.2), mat(0x334155)), 0.2, 0.45);
    pos(new THREE.Mesh(cil(0.6, 0.6, 1.3, 32), mat(0xfbbf24, { metalness: 0.4 })), 0.2, 1.6).rotation.z = Math.PI / 2;

    /* 5 · transformador elevador, torres, poste */
    pos(new THREE.Mesh(caixa(1.0, 0.9, 0.8), mat(0x64748b)), 2.6, 0.45);
    for (let i = 0; i < 5; i++) pos(new THREE.Mesh(caixa(0.04, 0.7, 0.25), mat(0x475569)), 2.1 - 0.03, 0.45, -0.32 + i * 0.16);
    [-0.25, 0, 0.25].forEach(z => pos(new THREE.Mesh(cil(0.06, 0.08, 0.5, 10), mat(0xb45309)), 2.6, 1.15, z));
    const mTorre = C3.matMetal(0xcbd5e1);
    const torre = x => {
      const pes = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
      pes.forEach(([a, b]) => barra([x + a, 0, b], [x + a * 0.15, 3.2, b * 0.15], 0.035, mTorre));
      for (let i = 0; i < 4; i++) { const [a, b] = pes[i], [c, d] = pes[(i + 1) % 4]; barra([x + a * 0.75, 0.8, b * 0.75], [x + c * 0.45, 2.0, d * 0.45], 0.02, mTorre); }
      pos(new THREE.Mesh(caixa(0.06, 0.06, 1.8), mTorre), x, 3.0, 0); pos(new THREE.Mesh(caixa(0.06, 0.06, 1.2), mTorre), x, 2.55, 0);
    };
    torre(4.6); torre(7.2);
    pos(new THREE.Mesh(cil(0.06, 0.09, 2.6, 10), mat(0x78716c)), 9.4, 1.3);
    pos(new THREE.Mesh(caixa(0.06, 0.06, 0.9), mat(0x78716c)), 9.4, 2.45);
    pos(new THREE.Mesh(cil(0.18, 0.18, 0.45, 16), mat(0x64748b)), 9.4, 1.9, 0.2);
    // cabos laterais (cinza) entre as torres
    const mCabo = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
    [-0.85, 0.85].forEach(z => {
      const pts = [[2.6, 1.4, z * 0.3], ...vao([2.6, 1.4, z * 0.3], [4.6, 3.0, z], 0.2), ...vao([4.6, 3.0, z], [7.2, 3.0, z], 0.5), ...vao([7.2, 3.0, z], [9.4, 2.45, z * 0.5], 0.35)];
      cena.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 80, 0.018, 4), mCabo));
    });

    /* 6 · casa, tomada e luminária */
    pos(new THREE.Mesh(caixa(1.8, 1.2, 1.6), mat(0xf1f5f9)), 11.3, 0.6);
    const telhado = pos(new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.8, 4), mat(0xb91c1c)), 11.3, 1.6); telhado.rotation.y = Math.PI / 4;
    pos(new THREE.Mesh(caixa(0.36, 0.62, 0.03), mat(0x7c2d12)), 10.8, 0.31, 0.81);
    const janela = pos(new THREE.Mesh(caixa(0.42, 0.34, 0.03), C3.matBrilhante(0xfde68a, 0.3)), 11.4, 0.85, 0.81);
    pos(new THREE.Mesh(caixa(0.46, 0.46, 0.04), mat(0xffffff, { roughness: 0.3 })), 11.85, 0.42, 0.82);    // espelho da tomada (padrão brasileiro, 3 furos)
    const mFuro = mat(0x0f172a);
    [[-0.08, 0.03], [0.08, 0.03], [0, -0.09]].forEach(([x, y]) => { const f = pos(new THREE.Mesh(cil(0.035, 0.035, 0.03, 12), mFuro), 11.85 + x, 0.42 + y, 0.845); f.rotation.x = Math.PI / 2; });
    pos(new THREE.Mesh(cil(0.04, 0.12, 0.7, 12), mat(0x334155)), 12.7, 0.35, 1.5);
    pos(new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.28, 20, 1, true), mat(0xf59e0b, { side: THREE.DoubleSide })), 12.7, 0.85, 1.5);
    const lampada = pos(new THREE.Mesh(C3.esfera(0.1, 16), C3.matBrilhante(0xfff1b8, 0.4)), 12.7, 0.74, 1.5);
    const luz = pos(C3.brilho(0xfde68a, 1.4, 0.2), 12.7, 0.74, 1.5);
    const fio = new THREE.CatmullRomCurve3([[11.85, 0.42, 0.9], [12.1, 0.05, 1.1], [12.6, 0.05, 1.5], [12.7, 0.05, 1.5]].map(p => new THREE.Vector3(...p)));
    cena.add(new THREE.Mesh(new THREE.TubeGeometry(fio, 30, 0.02, 5), mat(0x111827)));

    /* fluxos: partículas ao longo dos circuitos */
    const caminho = (pts, cor, qtd, fechado = true, raio = 0.045) => {
      const curva = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), fechado);
      cena.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 160, raio, 6, fechado), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.4 })));
      const bolas = Array.from({ length: qtd }, (_, i) => { const b = new THREE.Mesh(C3.esfera(0.09, 10), C3.matBrilhante(cor, 1.5)); cena.add(b); return { b, u: i / qtd }; });
      const mover = v => bolas.forEach(o => { o.u = (o.u + v) % 1; o.b.position.copy(curva.getPointAt(o.u)); });
      mover(0); return mover;
    };
    const prim = caminho([[-7.8, 1.9, 0], [-7.3, 2.25, 0.2], [-6.6, 2.25, 0.2], [-6.1, 2.0, 0], [-6.1, 0.7, 0], [-6.6, 0.4, 0.2], [-7.3, 0.4, 0.2], [-7.8, 0.6, 0]], 0xfb7185, 12);
    const sec = caminho([[-6.1, 2.8, 0], [-4.9, 3.4, 0], [-3.8, 2.6, 0], [-3.4, 1.6, 0], [-2.2, 1.6, 0], [-1.0, 1.6, 0], [-0.9, 1.0, 0.75], [-2.2, 0.5, 0.78], [-3.6, 0.45, 0.6], [-5.2, 0.4, 0.4], [-6.1, 0.4, 0.3]], 0xe0f2fe, 16);
    const fria = caminho([[-2.2, 0.4, 0.72], [-1.6, 0.15, 1.6], [-1.2, 0.09, 2.6], [-2.2, 0.09, 3.5], [-3.2, 0.09, 2.6], [-2.8, 0.15, 1.6]], 0x34d399, 10);
    const eletPts = [[0.9, 1.6, 0], [1.8, 1.4, 0], [2.6, 1.4, 0], ...vao([2.6, 1.4, 0], [4.6, 3.0, 0], 0.2), ...vao([4.6, 3.0, 0], [7.2, 3.0, 0], 0.5), ...vao([7.2, 3.0, 0], [9.4, 2.45, 0], 0.35),
      ...vao([9.4, 2.45, 0], [10.6, 1.25, 0.5], 0.15, 4), [11.85, 1.0, 0.86], [11.85, 0.45, 0.86], [12.1, 0.08, 1.1], [12.6, 0.08, 1.5], [12.7, 0.6, 1.5]];
    const elet = caminho(eletPts, 0xfde047, 22, false, 0.03);

    /* rótulos fixos */
    rot("Contenção", -7, 0.25, 2.4); rot("Reator", -8.6, 2.7, 0.6); rot("Gerador de vapor", -5.6, 3.3, -0.6); rot("Turbina", -2.4, 2.6); rot("Gerador elétrico", 0.3, 2.4);
    rot("Condensador", -2.2, 0.3, 1.2); rot("Água do mar", -2.2, 0.5, 3.6); rot("Transformador", 2.6, 1.8, 0.6); rot("Linhas de transmissão", 5.9, 3.8); rot("Poste", 9.4, 3.0); rot("Casa", 11.3, 2.4); rot("Tomada", 11.85, 0.95, 1.2);

    /* passeio guiado: anel, brilho e legenda grande na parte atual */
    const anel = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 80), new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.9 }));
    anel.rotation.x = Math.PI / 2; cena.add(anel);
    const halo = C3.brilho(0xfbbf24, 2, 0.35); cena.add(halo);
    let legenda = null, idx = -1, tempo = 0;
    const DUR = 8, tour = !opts.estatico && opts.tour !== false;
    const api = {
      grupo, cam: [0, 8, 21], alvo: [0, 1.2, 0], raio: 9, descricao: TEXTOS.usina(),
      etapas: ETAPAS_USINA.map(e => ({ ...e, mundo: [e.pos[0] + OFF, e.pos[1], e.pos[2]] })),
      get etapaAtual(){ return idx; }, aoMudar: null,
      irEtapa(i, manual = true){
        idx = (i + ETAPAS_USINA.length) % ETAPAS_USINA.length; tempo = 0;
        const e = ETAPAS_USINA[idx];
        anel.scale.setScalar(e.anel); anel.position.set(e.pos[0], idx === 0 ? e.pos[1] : 0.06, e.pos[2]);
        anel.rotation.x = idx === 0 ? 0 : Math.PI / 2;
        halo.position.set(...e.pos);
        if (legenda) { cena.remove(legenda); legenda.material.map.dispose(); legenda.material.dispose(); }
        legenda = C3.rotulo(`${idx === 0 ? "⚛" : idx}. ${e.titulo}`, { tamanho: 0.46, borda: "rgba(251,191,36,.95)", fundo: "rgba(40,24,4,.92)" });
        legenda.renderOrder = 30; legenda.position.set(e.pos[0], e.pos[1] + e.capY, e.pos[2]); cena.add(legenda);
        if (api.aoMudar) api.aoMudar(idx, e, manual);
      },
      atualizar(dt, t){
        pas.rotation.x += dt * 6; prim(dt * 0.16); sec(dt * 0.1); fria(dt * 0.12); elet(dt * 0.09);
        mVareta.emissiveIntensity = 1.4 + Math.sin(t * 3) * 0.4; brilhoNucleo.material.opacity = 0.5 + Math.sin(t * 3) * 0.15;
        controle.position.y = Math.sin(t * 0.5) * 0.12;
        // fissão em miniatura (ciclo de 3 s)
        const f = (t % 3) / 3, inteiro = f < 0.45, s = Math.max(0, f - 0.45) / 0.55;
        mU.visible = inteiro; fr1.visible = fr2.visible = !inteiro; nEnt.visible = f < 0.3; nSai.forEach(o => o.visible = !inteiro);
        nEnt.position.set(-1 + Math.min(1, f / 0.3) * 0.6, 0, 0);
        const vib = f > 0.3 && f < 0.45 ? (f - 0.3) / 0.15 : 0; mU.scale.set(1 + vib * 0.4, 1 - vib * 0.2, 1 - vib * 0.2);
        fr1.position.set(-0.2 - 0.6 * s, 0.05 * s, 0); fr2.position.set(0.2 + 0.6 * s, -0.05 * s, 0);
        nSai.forEach((o, i) => o.position.copy(dirsN[i]).multiplyScalar(0.2 + 0.85 * s));
        const fl = f > 0.42 && f < 0.62 ? 1 - Math.abs(f - 0.48) / 0.14 : 0; flashU.material.opacity = Math.max(0, fl); flashU.scale.setScalar(0.6 + fl * 1.6);
        lupa.rotation.y = Math.sin(t * 0.4) * 0.5;
        // a lâmpada acende quando a energia chega
        const acende = 0.75 + Math.sin(t * 2) * 0.1;
        lampada.material.emissiveIntensity = 1.6 * acende; luz.material.opacity = 0.7 * acende; janela.material.emissiveIntensity = 0.9;
        // destaque pulsando e passeio automático
        const p = 1 + Math.sin(t * 4) * 0.06; anel.scale.setScalar(ETAPAS_USINA[idx].anel * p); halo.scale.setScalar(ETAPAS_USINA[idx].anel * 2.2 * p);
        if (tour) { tempo += dt; if (tempo > DUR) api.irEtapa(idx + 1, false); }
      }
    };
    api.irEtapa(opts.etapa || 0, false);
    if (opts.estatico) { anel.visible = halo.visible = false; }
    api.atualizar(0, 0.5);
    return api;
  }
};
export const ETAPAS_USINA = [
  { id: "nucleo", curto: "⚛️ Núcleo", titulo: "Fissão no núcleo do ²³⁵U", pos: [-7.8, 6.5, 0], anel: 1.05, capY: 1.5, dist: 5,
    texto: "Nas pastilhas de dióxido de urânio, um nêutron lento atinge um núcleo de urânio-235, que se divide em dois fragmentos, solta 2 ou 3 nêutrons e libera cerca de 200 MeV. Os fragmentos freiam dentro do combustível e essa energia vira calor." },
  { id: "reator", curto: "1 Reator", titulo: "Reator: nuclear → térmica", pos: [-7.8, 1.2, 0], anel: 1.0, capY: 2.0, dist: 6.5,
    texto: "As varetas de combustível ficam no vaso do reator. As barras de controle (escuras) absorvem nêutrons e regulam a reação em cadeia. O calor aquece a água do circuito primário (vermelho) a cerca de 320 °C, sem ferver, por causa da pressão de 155 atm." },
  { id: "vapor", curto: "2 Vapor", titulo: "Gerador de vapor", pos: [-6.1, 1.5, 0], anel: 0.8, capY: 2.4, dist: 6.5,
    texto: "A água quente do primário passa por milhares de tubos e entrega calor à água do circuito secundário, que ferve e vira vapor. As duas águas nunca se misturam: a radioatividade fica dentro da contenção." },
  { id: "turbina", curto: "3 Turbina", titulo: "Turbina + gerador: térmica → elétrica", pos: [-1.2, 1.6, 0], anel: 2.3, capY: 1.9, dist: 8,
    texto: "O vapor a alta pressão gira as pás da turbina (energia mecânica). O mesmo eixo gira o gerador, que produz corrente elétrica por indução eletromagnética." },
  { id: "condensador", curto: "4 Condensador", titulo: "Condensador e água do mar", pos: [-2.2, 0.5, 1.6], anel: 2.0, capY: 1.6, dist: 7.5,
    texto: "Depois da turbina, o vapor passa pelo condensador, resfriado por água do mar (verde), e volta a ser líquido para recomeçar o ciclo. Cerca de 2/3 do calor do reator saem por aqui." },
  { id: "rede", curto: "5 Rede", titulo: "Transformador e linhas de transmissão", pos: [5.8, 2.0, 0], anel: 3.6, capY: 2.4, dist: 11,
    texto: "O transformador eleva a tensão a centenas de milhares de volts para a energia viajar longe pelas torres com menos perdas. Perto da cidade, subestações e o transformador do poste baixam a tensão para 127 V ou 220 V." },
  { id: "casa", curto: "6 Tomada", titulo: "A tomada da sua casa", pos: [11.9, 0.6, 1.0], anel: 1.4, capY: 1.9, dist: 5,
    texto: "A eletricidade chega ao quadro de luz e à tomada. Ligue a luminária e ela acende: a energia que começou no núcleo de um átomo de urânio agora está na sua casa." }
];
export const construirUsina = (C3, opts) => CONSTRUTORES.usina(C3, opts);
