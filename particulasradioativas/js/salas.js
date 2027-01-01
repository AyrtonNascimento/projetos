/* RadioLab 3D · Universo Nuclear VR (V6.0): oito salas, cada uma com pontos para visitar.
   Navegação por pontos (toque no ponto, botões ◀ ▶ ou a mira: olhar para o ponto por 1,5 s), modo sentado sem deslocamento
   (troca o ponto sem mover a sala), movimento lento e sem flashes. Tudo tem alternativa 2D (a lista dos pontos) e texto.
   Os textos vêm das fichas já revisadas do site (cientistas, Jornada e base do IAEA). */
import { THREE, mat, matNovo, bola, cil, ligar, rotulo, semente, V, suave } from "./palco3d.js";
import { nucleoGrupo, produtoDe } from "./cenas3d.js";
import { CIENTISTAS } from "./cientistas.js";
import { cadeia } from "./baralho.js";
import { meiaVida } from "./motor.js";
import { emissaoGrupo, EMISSAO } from "./leitorra.js";

const ESP = 16, esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const sint = (nome, simbolo, A, Z) => ({ id: simbolo.toLowerCase() + "-" + A, nome, simbolo, A, Z, N: A - Z, estado: "fundamental", estavel: true, modos: [] });
/* um núcleo do tamanho pedido (raio r na cena) */
function nucleo(g, n, r = 2.4, y = 0.4){ const k = nucleoGrupo(n); k.scale.setScalar(r / (k.userData.R || 1)); k.position.y = y; g.add(k); return k; }
function pedestal(g, cor = 0x334155){ const p = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3, 0.6, 40), mat(cor, 1, 0.05)); p.position.y = -3.2; p.userData.decorativo = true; g.add(p); return p; }
const gira = (o, v = 0.25) => ({ passo(dt){ o.rotation.y += dt * v; } });

/* ---------- as oito salas ---------- */
export const SALAS = [
  { id: "museu", nome: "Museu da radioatividade", ic: "🏛", resumo: "As descobertas de 1895 a 1939, uma por ponto.", est: () => [
    ["1895 · Röntgen", "Röntgen descobriu os raios X. A descoberta levou Becquerel a investigar se materiais fosforescentes emitiam radiações parecidas.", g => { pedestal(g); const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.9, 2.6, 8, 24), matNovo(0x9ad7ff, 0.35, 0.2)); t.rotation.z = Math.PI / 2; g.add(t); const f = bola(0.35, mat(0xfff3b0, 1, 0.9)); g.add(f); return gira(t, 0.2); }],
    ["1896 · Becquerel", "Becquerel descobriu a radiação emitida pelo urânio: sais de urânio marcavam chapas fotográficas guardadas no escuro.", g => { pedestal(g); const ch = new THREE.Mesh(new THREE.BoxGeometry(4, 0.2, 3), mat(0x1f2937)); ch.position.y = -2.6; g.add(ch); const pd = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), mat(0x84cc16, 1, 0.15)); pd.position.y = -1.6; g.add(pd); return gira(pd, 0.3); }],
    ["1898 · Marie e Pierre Curie", "Marie e Pierre Curie descobriram o polônio e o rádio. Marie criou o termo radioatividade e ganhou o Nobel em Física (1903) e em Química (1911).", g => { pedestal(g); [[-1.1, "Po"], [1.1, "Ra"]].forEach(([x, s]) => { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 2.4, 24), matNovo(0xc7d2fe, 0.45, 0.1)); v.position.set(x, -1.6, 0); g.add(v); const r = rotulo(s, { h: 0.7 }); r.position.set(x, 0.2, 0); g.add(r); }); return {}; }],
    ["1899 · Rutherford", "Rutherford distinguiu as radiações α e β: num campo magnético, elas se desviam para lados opostos.", g => { pedestal(g); const f = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat(0x64748b)); f.position.set(-3, -1.5, 0); g.add(f);
      const feixe = (c, s) => { const pts = []; for (let i = 0; i <= 30; i++) { const x = i / 30; pts.push(V(-2.5 + x * 5, -1.5 + s * x * x * 2.4, 0)); } const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.09, 8), mat(c, 1, 0.5)); g.add(m); };
      feixe(0xef4444, 0.6); feixe(0x22c55e, -1); const a = rotulo("α", { h: 0.6 }); a.position.set(2.8, 0.2, 0); const b = rotulo("β", { h: 0.6 }); b.position.set(2.8, -4.1, 0); g.add(a, b); return {}; }],
    ["1902 · Rutherford e Soddy", "Rutherford e Soddy mostraram a transmutação: no decaimento radioativo, um elemento se transforma em outro.", (g, D) => { pedestal(g); const a = nucleo(g, D.porId.get("ra-226"), 1.6); a.position.x = -2.2; const b = nucleo(g, D.porId.get("rn-222"), 1.6); b.position.x = 2.2; const s = cil(0.08, mat(0x94a3b8)); ligar(s, V(-0.4, 0.4, 0), V(0.4, 0.4, 0)); s.userData.decorativo = true; g.add(s); return {}; }],
    ["1911 · Rutherford", "Rutherford propôs o núcleo atômico: quase toda a massa do átomo fica num núcleo minúsculo (aqui, fora de escala).", g => { pedestal(g); const at = new THREE.Mesh(new THREE.SphereGeometry(2.4, 32, 20), matNovo(0x93c5fd, 0.18)); at.position.y = 0.2; at.userData.decorativo = true; g.add(at); const nu = bola(0.25, mat(0xef4444, 1, 0.4)); nu.position.y = 0.2; g.add(nu); return {}; }],
    ["1913 · Soddy", "Soddy propôs o conceito de isótopo: átomos do mesmo elemento (mesmo Z) com massas diferentes (A diferente).", (g, D) => { pedestal(g); const a = nucleo(g, sint("Carbono-12", "C", 12, 6), 1.3); a.position.x = -1.8; const b = nucleo(g, D.porId.get("c-14"), 1.45); b.position.x = 1.8; const r1 = rotulo("C-12", { h: 0.5 }), r2 = rotulo("C-14", { h: 0.5 }); r1.position.set(-1.8, 2.5, 0); r2.position.set(1.8, 2.5, 0); g.add(r1, r2); return {}; }],
    ["1932 · Chadwick", "Chadwick descobriu o nêutron, a partícula sem carga do núcleo.", g => { pedestal(g); const n = bola(1.2, mat(0x00a9e0, 1, 0.1)); n.position.y = 0.2; n.userData.tipo = "n"; g.add(n); return gira(n); }],
    ["1934 · Irène e Frédéric Joliot-Curie", "Irène e Frédéric Joliot-Curie descobriram a radioatividade artificial: núcleos estáveis bombardeados viram radioativos.", g => { pedestal(g); const pl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3, 3), mat(0xcbd5e1)); pl.position.set(1, -0.8, 0); g.add(pl); const a = emissaoGrupo(THREE, "alfa"); a.scale.setScalar(0.6); g.add(a); let t = 0; return { passo(dt){ t = (t + dt) % 3; a.position.set(-3 + t * 1.3, -0.8, 0); } }; }],
    ["1938–1939 · Hahn, Strassmann e Meitner", "Hahn e Strassmann observaram que o urânio bombardeado produzia bário; Lise Meitner e Otto Frisch explicaram a fissão nuclear.", (g, D) => { pedestal(g); const a = nucleo(g, sint("fragmento", "Ba", 141, 56), 1.5), b = nucleo(g, sint("fragmento", "X", 92, 36), 1.3); const rb = rotulo("bário", { h: 0.45 }); rb.position.set(0, 2.6, 0); g.add(rb); let t = 0; return { passo(dt){ t = (t + dt) % 6; const s = suave((t - 1) / 2.5) * 1.9; a.position.x = -s - 0.2; b.position.x = s + 0.2; } }; }]
  ] },
  { id: "cientistas", nome: "Galeria dos cientistas", ic: "🖼", resumo: "Os doze cientistas da página Cientistas, em quadros.", est: () => CIENTISTAS.map(c => [`${c.nome} (${c.vida})`, `${c.resumo} ${c.contrib[0]}`, g => {
    const q = new THREE.Mesh(new THREE.BoxGeometry(4.2, 5.2, 0.3), mat(0x7c5a2a)); q.position.y = 0.4; g.add(q);
    const tela = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4.6), new THREE.MeshBasicMaterial({ color: 0x1e293b })); tela.position.set(0, 0.4, 0.17); g.add(tela);
    if (c.foto) new THREE.TextureLoader().load(c.foto, t => { t.colorSpace = THREE.SRGBColorSpace; tela.material = new THREE.MeshBasicMaterial({ map: t }); });
    else { const ini = / e /.test(c.nome) ? c.nome.split(" e ").map(p => p[0]).join("") : c.nome.split(" ").filter(p => /^[A-ZÀ-Ý]/.test(p)).map(p => p[0]).slice(0, 2).join(""); const r = rotulo(ini, { h: 1.6, fundo: "rgba(0,0,0,0)" }); r.position.set(0, 0.4, 0.3); g.add(r); }
    const p = rotulo(c.foto ? c.credito.split(".")[0] : "Retrato ainda sem licença conferida", { h: 0.32, fundo: "rgba(10,16,36,.7)" }); p.position.set(0, -2.7, 0.3); g.add(p); return {};
  }]) },
  { id: "nucleo", nome: "Interior esquemático do núcleo", ic: "⚛", resumo: "Prótons, nêutrons e a força que os mantém juntos.", est: D => [
    ["Hélio-4", "2 prótons (vermelho) e 2 nêutrons (azul). É a partícula α.", g => gira(nucleo(g, sint("Hélio-4", "He", 4, 2), 1.6))],
    ["A força nuclear forte", "A força nuclear forte mantém prótons e nêutrons juntos. Ela é muito intensa, mas só age a distâncias do tamanho do núcleo.", g => { const p = bola(1, mat(0xef4444)), n = bola(1, mat(0x00a9e0)); p.userData.tipo = "p"; n.userData.tipo = "n"; g.add(p, n);
      const pts = []; for (let i = 0; i <= 120; i++) { const u = i / 120; pts.push(V(-1 + u * 2, Math.sin(u * 40) * 0.25, Math.cos(u * 40) * 0.25)); } const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 240, 0.04, 6), mat(0xfacc15, 1, 0.4)); m.userData.decorativo = true; g.add(m);
      let t = 0; return { passo(dt){ t += dt; const d = 1.7 + Math.sin(t * 1.2) * 0.15; p.position.x = -d; n.position.x = d; m.scale.x = (d - 1) / 1; } }; }],
    ["Carbono-14", "6 prótons e 8 nêutrons: nêutrons demais para o carbono. Decai por β⁻ e vira nitrogênio-14.", g => gira(nucleo(g, D.porId.get("c-14"), 2))],
    ["Urânio-238", "92 prótons e 146 nêutrons: um núcleo grande, que decai por α. É o começo da série do urânio-238.", g => gira(nucleo(g, D.porId.get("u-238"), 2.8), 0.15)]
  ] },
  { id: "emissoes", nome: "Sala das emissões nucleares", ic: "✴", resumo: "α, β⁻, β⁺, captura eletrônica e γ, uma por ponto.", est: D => [
    ["alfa", "u-238", ""], ["betaMenos", "c-14", ""], ["betaMais", "f-18", " Na base, o flúor-18 aparece como CE/β⁺: a fonte soma a captura eletrônica e a emissão β⁺."],
    ["captura", "k-40", " No potássio-40, CE/β⁺ é cerca de 11% dos decaimentos; o resto é β⁻."], ["gama", "pa-234m", " Exemplo da base: a transição isomérica do protactínio-234m (0,16%). A γ também sai quando o núcleo fica excitado depois de um α ou β⁻."]
  ].map(([em, id, extra]) => {
    const n = D.porId.get(id);
    return [`${EMISSAO[em].s} · ${EMISSAO[em].nome}`, `${em === "gama" ? "" : `Exemplo da base: ${n.nome}. `}${EMISSAO[em].txt}${extra}`, g => {
      const k = nucleo(g, n, 2, 0); k.position.x = -2; const e = emissaoGrupo(THREE, em); e.scale.setScalar(0.9); g.add(e);
      const r = rotulo(n.nome, { h: 0.5 }); r.position.set(-2, 2.8, 0); g.add(r); let t = 0;
      return { passo(dt){ t = (t + dt) % 4; const u = em === "captura" ? 1 - Math.min(1, t / 2.5) : Math.min(1, t / 2.5); e.position.set(-2 + 1.5 + u * 4, 0, 0); e.visible = t < 3.4; } };
    }];
  }) },
  { id: "series", nome: "Galeria das séries radioativas", ic: "🪜", resumo: "As quatro séries, como escadas no plano A × Z.", est: D => D.series.map(s => {
    const c = cadeia(D, s.id), ids = c ? c.ids : [];
    const fim = D.porId.get(ids[ids.length - 1]), ini = D.porId.get(ids[0]);
    return [s.nome, `${ids.length} núcleos no caminho mais provável, do ${ini ? ini.nome : "?"} até o ${fim ? fim.nome : "?"}${fim && fim.estavel ? " (estável)" : ""}. Cada passo para a esquerda e para baixo é α; cada passo para a direita é β⁻.`, g => {
      const ns = ids.map(i => D.porId.get(i)).filter(Boolean); if (!ns.length) return {};
      const Zm = ns.reduce((a, n) => a + n.Z, 0) / ns.length, Am = ns.reduce((a, n) => a + n.A, 0) / ns.length, P = n => V((n.Z - Zm) * 0.9, (n.A - Am) / 4 * 0.9, 0);
      ns.forEach((n, i) => { const b = bola(0.42, mat(n.estavel ? 0x111827 : 0xf59e0b, 1, n.estavel ? 0 : 0.2)); b.position.copy(P(n)); g.add(b);
        if (i % 2 === 0 || i === ns.length - 1) { const r = rotulo(`${n.simbolo}-${n.A}`, { h: 0.34 }); r.position.copy(P(n)).add(V(0, 0.62, 0)); g.add(r); }
        if (i) { const l = cil(0.06, mat(0x94a3b8)); ligar(l, P(ns[i - 1]), P(n)); l.userData.decorativo = true; g.add(l); } });
      return {};
    }];
  }) },
  { id: "laboratorio", nome: "Laboratório virtual", ic: "🧪", resumo: "Blindagem: o que barra α, β e γ (atividade conceitual).", est: () => [
    ["Partícula α e papel", "Uma folha de papel (ou a camada externa da pele) já barra a partícula α.", g => lab(g, "alfa", 0xf8fafc, 0.15)],
    ["Partícula β e alumínio", "Uma placa fina de alumínio barra a maior parte das partículas β.", g => lab(g, "betaMenos", 0xcbd5e1, 0.5)],
    ["Radiação γ e chumbo", "A γ atravessa papel e alumínio; camadas de chumbo ou de concreto reduzem sua intensidade, sem zerá-la.", g => lab(g, "gama", 0x475569, 1.2)]
  ] },
  { id: "meiavida", nome: "Observatório da meia-vida", ic: "⏳", resumo: "64 núcleos decaindo ao acaso; metade a cada meia-vida.", est: D => ["c-14", "i-131", "f-18"].map(id => { const n = D.porId.get(id);
    return [`${n.nome} · meia-vida ${meiaVida(n.meiaVida)}`, `A meia-vida é o tempo para metade dos núcleos decair. Aqui, cada meia-vida do ${n.nome} (${meiaVida(n.meiaVida)}) dura 3 segundos; cada núcleo decai ao acaso.`, (g, D2, P) => observatorio(g, n, D2, P)]; }) },
  { id: "aplicacoes", nome: "Aplicações médicas e industriais", ic: "🏥", resumo: "Onde os radionuclídeos da base são usados.", est: D => [
    ["co-60", "Cobalto-60: radioterapia e irradiação de alimentos.", "anel"], ["i-131", "Iodo-131: tratamento da tireoide.", "capsula"], ["f-18", "Flúor-18: exame PET. Ele emite pósitrons.", "anel"],
    ["am-241", "Amerício-241: detector de fumaça. A α ioniza o ar dentro da câmara; a fumaça atrapalha essa corrente e dispara o alarme.", "disco"], ["c-14", "Carbono-14: datação de materiais de origem orgânica, como madeira e ossos.", "tronco"]
  ].map(([id, txt, ic]) => { const n = D.porId.get(id); return [`${n.nome} · meia-vida ${meiaVida(n.meiaVida)}`, txt, g => {
    const k = nucleo(g, n, 1.2, 1.6); const M2 = mat(0x94a3b8, 1, 0.05);
    if (ic === "anel") { const a = new THREE.Mesh(new THREE.TorusGeometry(2, 0.55, 16, 48), M2); a.position.y = -1.2; g.add(a); const c = new THREE.Mesh(new THREE.BoxGeometry(5, 0.3, 1.2), mat(0xe2e8f0)); c.position.y = -1.9; g.add(c); }
    else if (ic === "capsula") { const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 1.2, 8, 20), mat(0xfbbf24)); c.rotation.z = Math.PI / 2; c.position.y = -1.4; g.add(c); }
    else if (ic === "disco") { const d = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.5, 40), mat(0xf1f5f9)); d.position.y = -1.4; g.add(d); }
    else { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1, 3.6, 24), mat(0x92400e)); t.rotation.z = Math.PI / 2; t.position.y = -1.4; g.add(t); }
    return gira(k);
  }]; }) }
];

/* bancada de blindagem: partículas saem da fonte e param (ou passam em parte) na placa */
function lab(g, tipo, corPlaca, esp){
  const mesa = new THREE.Mesh(new THREE.BoxGeometry(9, 0.3, 4), mat(0x475569)); mesa.position.y = -2.4; mesa.userData.decorativo = true; g.add(mesa);
  const fonte = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat(0x1f2937)); fonte.position.set(-3.6, -1.6, 0); g.add(fonte);
  const placa = new THREE.Mesh(new THREE.BoxGeometry(esp, 3, 3), matNovo(corPlaca, tipo === "alfa" ? 0.92 : 1)); placa.position.set(0.5, -0.8, 0); g.add(placa);
  const r = semente(tipo.length * 31), ps = [...Array(6)].map((_, i) => { const e = emissaoGrupo(THREE, tipo); e.scale.setScalar(tipo === "gama" ? 0.35 : 0.3); g.add(e); return { e, fase: i / 6, y: -1.9 + r() * 1.6, passa: tipo === "gama" && i % 3 === 0 }; });
  return { passo(dt, t){ ps.forEach(p => { const u = ((t / 3) + p.fase) % 1, x = -3 + u * 7, lim = 0.5 - esp / 2 - 0.2; p.e.position.set(p.passa ? x : Math.min(x, lim), p.y, 0); p.e.visible = p.passa || x < lim + 0.6; }); } };
}
/* 64 núcleos; cada um decai num instante sorteado (exponencial, meia-vida = 3 s); recomeça depois de 4 meias-vidas */
function observatorio(g, n, D, P){
  const T = 3, r = semente(n.A * 7 + n.Z), prod = produtoDe(D, n, (n.modos || [])[0] || {}) || n, bolas = [];
  for (let i = 0; i < 64; i++) { const b = bola(0.32, mat(0xf59e0b, 1, 0.25)); b.position.set((i % 8 - 3.5) * 0.85, (Math.floor(i / 8) - 3.5) * 0.85, 0); g.add(b); bolas.push({ b, tq: -T / Math.LN2 * Math.log(1 - r()) }); }
  const cinza = mat(0x64748b), lar = mat(0xf59e0b, 1, 0.25); let ult = -1;
  return { passo(dt, t, ativo){ const u = t % (4 * T); let resta = 0; bolas.forEach(o => { const viva = u < o.tq; o.b.material = viva ? lar : cinza; if (viva) resta++; });
    const k = Math.floor(u / T * 2) / 2; if (ativo && resta !== ult && P) { ult = resta; P.legenda(`${n.nome}: restam ${resta} de 64 (${k.toString().replace(".", ",")} meia${k === 1 ? "" : "s"}-vida${k === 1 ? "" : "s"}). Cinza: já viraram ${prod.nome}.`); } } };
}

/* ---------- a cena de uma sala ---------- */
export function cSala(P, { D, sala }){
  const S = SALAS.find(s => s.id === sala) || SALAS[0], E = S.est(D), mundo = new THREE.Group(); P.add(mundo);
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(ESP * E.length + 10, 14), matNovo(0x1e293b, 0.55)); chao.rotation.x = -Math.PI / 2; chao.position.set(ESP * (E.length - 1) / 2, -3.6, 0); chao.userData.decorativo = true; mundo.add(chao);
  const pontos = [], estacoes = E.map(([t, txt, fn], i) => {
    const g = new THREE.Group(); g.position.x = i * ESP; mundo.add(g);
    let x = {}; try { x = fn(g, D, P) || {}; } catch (e) { console.error(e); }
    const tt = rotulo(t, { h: 0.55, fundo: "rgba(16,37,59,.9)" }); tt.position.set(0, 4.3, 0); g.add(tt);
    const pt = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.12, 12, 40), matNovo(0xffd166, 1, 0.6)); pt.rotation.x = -Math.PI / 2; pt.position.set(0, -3.4, 3.2); pt.userData.ponto = i; g.add(pt); pontos.push(pt);
    const n = rotulo(String(i + 1), { h: 0.5, fundo: "rgba(0,0,0,0)" }); n.position.set(0, -2.7, 3.2); g.add(n);
    return { g, t, txt, x };
  });
  let atual = 0, de = 0, para = 0, anim = 1, semDesl = false, mira = true, olhar = { i: -1, t0: 0 }, pausa = 0;
  const rc = new THREE.Raycaster(), centro = new THREE.Vector2(0, 0);
  const leg = () => `Ponto ${atual + 1} de ${E.length} · ${estacoes[atual].t}: ${estacoes[atual].txt}`;
  const visiveis = () => estacoes.forEach((e, i) => { e.g.visible = !semDesl || i === atual; });
  function ir(i){
    i = (i + E.length) % E.length; if (i === atual) return; atual = i; para = -i * ESP;
    if (semDesl || P.calmo) { mundo.position.x = para; anim = 1; } else { de = mundo.position.x; anim = 0; }
    visiveis(); P.legenda(leg());
  }
  P.botao("◀ Ponto anterior", () => ir(atual - 1)); P.botao("Próximo ponto ▶", () => ir(atual + 1));
  const bSent = P.botao("🪑 Sentado, sem deslocamento", () => { semDesl = !semDesl; if (semDesl) { mundo.position.x = para; anim = 1; } visiveis(); }, { alterna: true });
  P.aoTocar(o => { for (let k = o; k; k = k.parent) if (k.userData && k.userData.ponto != null) return ir(k.userData.ponto); });
  return {
    raio: 7, meia: [8, 6.2], legenda: leg(), mira: true,
    alt: `${S.nome}, com ${E.length} pontos: ${estacoes.map(e => e.t).join("; ")}. Modelos didáticos, fora de escala.`,
    d2: `<h3>${esc(S.nome)}</h3><ol class="sala-2d">${estacoes.map(e => `<li><b>${esc(e.t)}</b>: ${esc(e.txt)}</li>`).join("")}</ol>`,
    imOpcoes: [["◀", () => ir(atual - 1)], ["▶", () => ir(atual + 1)],
      ["🎯 Mira", b => { mira = !mira; b.setAttribute("aria-pressed", String(mira)); const ov = b.closest(".c3d-imersivo"); if (ov) ov.classList.toggle("com-mira", mira); }, { ligado: true }],
      ["🪑 Sem deslocamento", b => { semDesl = !semDesl; b.setAttribute("aria-pressed", String(semDesl)); bSent.setAttribute("aria-pressed", String(semDesl)); if (semDesl) { mundo.position.x = para; anim = 1; } visiveis(); }, { ligado: false }]],
    passo(dt, t){
      if (anim < 1) { anim = Math.min(1, anim + (dt || 1 / 60) / 1.8); mundo.position.x = de + (para - de) * suave(anim); }
      estacoes.forEach((e, i) => { if (e.x.passo && Math.abs(i - atual) <= 1) e.x.passo(dt, t, i === atual); });
      const agora = performance.now();
      pontos.forEach((p, i) => { p.scale.setScalar(i === atual ? 0.7 : 1); });
      /* a mira: no modo imersivo, olhar para um ponto por 1,5 s leva até ele */
      if (mira && P.modo === "rv" && P.camera && agora > pausa) {
        rc.setFromCamera(centro, P.camera); const h = rc.intersectObjects(pontos, false)[0], i = h ? h.object.userData.ponto : -1;
        if (i >= 0 && i !== atual) { if (olhar.i !== i) olhar = { i, t0: agora }; const u = (agora - olhar.t0) / 1500; pontos[i].scale.setScalar(1 + u * 0.8); if (u >= 1) { ir(i); olhar = { i: -1, t0: 0 }; pausa = agora + 1200; } }
        else olhar = { i: -1, t0: 0 };
      }
    },
    reiniciar(){ atual = 0; para = 0; mundo.position.x = 0; anim = 1; visiveis(); P.legenda(leg()); }
  };
}
