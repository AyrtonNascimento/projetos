/* RadioLab 3D · cenas 3D (V1.1): o núcleo e seus decaimentos, a série radioativa em 3D e a carta dos nuclídeos em 3D.
   Todas são representações didáticas: não são imagens reais do núcleo nem reproduzem a escala ou a estrutura quântica.
   Cores: próton vermelho, nêutron azul (com o nome escrito na legenda e no toque); α vermelho, β⁻ azul, γ amarelo. */
import { THREE, bola, mat, matNovo, rotulo, cil, ligar, faixa, semente, V } from "./palco3d.js";
import { PROCESSOS, caminhos, meiaVida } from "./motor.js";
import { esc } from "../../geometriamolecular/js/util.js";
import { simbolo as simboloDe, nomeElemento } from "./elementos.js";

const COR = { p: 0xef4444, n: 0x00a9e0, e: 0xfacc15, pos: 0xf472b6, nu: 0xcbd5e1, gama: 0xfacc15, estavel: 0x10b981, alfa: 0xef4444, beta: 0x00a9e0, outro: 0xa78bfa };
const M = { p: mat(COR.p), n: mat(COR.n), e: mat(COR.e, 1, 0.6), pos: mat(COR.pos, 1, 0.6), nu: mat(COR.nu, 0.85, 0.3) };
const NOTA = "Modelo didático: os núcleons aparecem como bolinhas, fora de escala; o núcleo real não tem essa forma nem essas cores.";
const SUP = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", "-": "⁻", "+": "⁺" }, SUB = { 0: "₀", 1: "₁", 2: "₂", 3: "₃", 4: "₄", 5: "₅", 6: "₆", 7: "₇", 8: "₈", 9: "₉", "-": "₋" };
const sup = x => String(x).split("").map(c => SUP[c] || c).join(""), sub = x => String(x).split("").map(c => SUB[c] || c).join("");
export const nota = n => `${sup(n.A)}${sub(n.Z)}${n.simbolo}${n.estado && n.estado !== "fundamental" ? "ᵐ" : ""}`;
const PART = { alfa: "⁴₂α", betaMenos: "⁰₋₁β", betaMais: "⁰₊₁β", captura: "", ti: "⁰₀γ", gama: "⁰₀γ" };
export function equacao(n, m, prod){
  if (m.tipo === "captura") return `${nota(n)} + ⁰₋₁e → ${nota(prod)} + νₑ`;
  if (m.tipo === "betaMenos") return `${nota(n)} → ${nota(prod)} + ⁰₋₁β + ν̄ₑ`;
  if (m.tipo === "betaMais") return `${nota(n)} → ${nota(prod)} + ⁰₊₁β + νₑ`;
  return `${nota(n)} → ${nota(prod)} + ${PART[m.tipo] || ""}`;
}

/* posições de A núcleons numa bola (espiral de Fibonacci por camadas): os de índice alto ficam na superfície */
function bolaDe(A){
  /* pontos sorteados (semente fixa: sai sempre igual) dentro da esfera e depois afastados até quase não se
     sobreporem; assim o núcleo vira uma bola compacta, e não uma espiral */
  const R = 0.62 * Math.cbrt(A), pts = [];
  let s = 2463534242 ^ A; const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  for (let i = 0; i < A; i++) {
    let x, y, z; do { x = rnd() * 2 - 1; y = rnd() * 2 - 1; z = rnd() * 2 - 1; } while (x * x + y * y + z * z > 1);
    pts.push(V(x * R, y * R, z * R));
  }
  const d0 = 0.96;
  for (let it = 0; it < 40; it++) {
    for (let a = 0; a < A; a++) for (let b = a + 1; b < A; b++) {
      const pa = pts[a], pb = pts[b], dx = pb.x - pa.x, dy = pb.y - pa.y, dz = pb.z - pa.z, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < d0 * d0 && d2 > 1e-9) { const d = Math.sqrt(d2), k = (d0 - d) / d * 0.5; pa.x -= dx * k; pa.y -= dy * k; pa.z -= dz * k; pb.x += dx * k; pb.y += dy * k; pb.z += dz * k; }
    }
    for (const q of pts) { const L = q.length(); if (L > R) q.multiplyScalar(R / L); else q.multiplyScalar(0.995); }
  }
  return { pts, R };
}
/* esquemático: prótons num bloco, nêutrons no outro, em fileiras de 10 (dá para contar) */
function blocos(Z, N){
  const lado = (k, x0) => { const out = []; for (let i = 0; i < k; i++) { const c = i % 10, l = Math.floor(i / 10) % 10, p = Math.floor(i / 100); out.push(V(x0 + c * 0.62, -2.6 + l * 0.62, -p * 0.7)); } return out; };
  return { p: lado(Z, -6.6), n: lado(N, 0.6) };
}

/* o produto de um modo: o da base ou, fora dela (exemplos do cotidiano), um núcleo montado só com A e Z */
export function produtoDe(D, n, m){
  if (m.produto && D.porId.has(m.produto)) return D.porId.get(m.produto);
  const p = PROCESSOS[m.tipo]; if (!p) return null;
  const A = n.A + p.dA, Z = n.Z + p.dZ, s = simboloDe(Z);
  return { id: m.produto || `${s.toLowerCase()}-${A}`, nome: `${nomeElemento(Z)}-${A}`, simbolo: s, A, Z, N: A - Z, estado: "fundamental", estavel: false, modos: [], foraDaBase: true };
}
const decaiveis = (D, n) => (n.modos || []).filter(m => m.tipo !== "gama" && produtoDe(D, n, m));
export const decaiveisDe = decaiveis;

/* ---------- 1. o núcleo e seus decaimentos ---------- */
export function cNucleo(P, { D, id, estilo: e0 = "bolas" }){
  const inicio = D.porId.get(id), r = semente(A0(inicio));
  let cur = inicio, nucleons = [], anim = null, estilo = e0, etiquetas = true, antes = null, seguir = false, pausaAte = 0;
  const raiz = new THREE.Group(), extras = new THREE.Group(); P.add(raiz); P.add(extras);
  const titulo = new THREE.Group(); P.add(titulo);
  function A0(n){ return n.A * 1000 + n.Z; }
  function placa(){
    titulo.clear();
    const s = rotulo(`${cur.nome} · ${cur.Z} prótons · ${cur.N} nêutrons`, { h: 0.55 }); s.position.set(0, bolaDe(cur.A).R + 1.4, 0); titulo.add(s);
    titulo.visible = etiquetas;
  }
  function montarNucleo(n){
    raiz.clear(); nucleons = []; placaNova = null; estiloAnim = 0;
    const { pts } = bolaDe(n.A), ordem = [...Array(n.A).keys()].sort(() => r() - 0.5), prot = new Set(ordem.slice(0, n.Z));
    const bl = blocos(n.Z, n.N); let ip = 0, inn = 0;
    pts.forEach((p, i) => {
      const t = prot.has(i) ? "p" : "n", m = bola(0.5, t === "p" ? M.p : M.n);
      m.userData = { tipo: t, bola: p.clone(), bloco: (t === "p" ? bl.p[ip++] : bl.n[inn++]).clone() };
      m.position.copy(estilo === "bolas" ? p : m.userData.bloco); m.userData.de = m.position.clone(); raiz.add(m); nucleons.push(m);
    });
    cur = n; placa(); botoes();
  }
  function legendaBase(){
    const m = cur.modos || [];
    if (cur.foraDaBase) return `${cur.nome} (${nota(cur)}): ${cur.Z} prótons e ${cur.N} nêutrons. Este núcleo está fora da base desta versão: a meia-vida e os modos de decaimento dele não foram carregados.`;
    return `${cur.nome} (${nota(cur)}): ${cur.Z} prótons e ${cur.N} nêutrons. ${cur.estavel ? "É estável: não decai." : `Meia-vida de ${meiaVida(cur.meiaVida)}. Decai por ${m.map(x => `${x.rotulo} (${String(x.pct).replace(".", ",")} %)`).join(" e ")}.`} Toque numa bolinha para saber se é próton ou nêutron.`;
  }
  /* reorganiza os núcleons depois de um decaimento (A e Z novos) */
  function reacomodar(){
    const vivos = nucleons.filter(m => !m.userData.saiu), { pts } = bolaDe(vivos.length), bl = blocos(cur.Z, cur.N); let ip = 0, inn = 0;
    vivos.forEach((m, i) => { m.userData.de = m.position.clone(); m.userData.bola = pts[i].clone(); m.userData.bloco = (m.userData.tipo === "p" ? bl.p[ip++] : bl.n[inn++]) || V(); });
    nucleons = vivos;
  }
  const superficie = (tipo, dir, excluir = []) => nucleons.filter(m => m.userData.tipo === tipo && !excluir.includes(m)).sort((a, b) => b.position.dot(dir) - a.position.dot(dir))[0];
  function decair(m){
    if (anim || !m) return;
    if (marcado) { marcado.material = marcado.userData.tipo === "p" ? M.p : M.n; marcado.scale.setScalar(1); marcado = null; }
    const prod = m.tipo === "gama" ? cur : produtoDe(D, cur, m); if (!prod) return;
    const dir = V(r() - 0.5, r() - 0.2, r() * 0.5 + 0.5).normalize(), R = bolaDe(cur.A).R, a = { m, prod, dir, t0: P.marca(), R, objs: [] };
    if (estilo !== "bolas") trocarEstilo("bolas");
    if (m.tipo === "alfa") {
      const p1 = superficie("p", dir), n1 = superficie("n", dir), p2 = superficie("p", dir, [p1]), n2 = superficie("n", dir, [n1]);
      a.sai = [p1, p2, n1, n2].filter(Boolean); a.sai.forEach(x => { x.userData.saiu = true; x.userData.de = x.position.clone(); });
      a.fim = 4.2; const s = rotulo("α: 2 prótons + 2 nêutrons", { h: 0.42, fundo: "rgba(179,33,28,.9)" }); a.rot = s; extras.add(s);
    } else if (m.tipo === "betaMenos" || m.tipo === "betaMais" || m.tipo === "captura") {
      const de = m.tipo === "betaMenos" ? "n" : "p", alvo = superficie(de, dir); a.alvo = alvo; a.fim = 4;
      const lep = bola(0.24, m.tipo === "betaMais" ? M.pos : M.e), nu = bola(0.13, M.nu); lep.visible = nu.visible = false; extras.add(lep); extras.add(nu); a.lep = lep; a.nu = nu;
      a.rot = rotulo(m.tipo === "betaMenos" ? "β⁻: elétron criado agora + antineutrino" : m.tipo === "betaMais" ? "β⁺: pósitron criado agora + neutrino" : "Captura: um elétron entra; sai um neutrino", { h: 0.4, fundo: "rgba(3,101,143,.92)" }); extras.add(a.rot);
    } else { a.fim = 3.4; a.onda = onda(); extras.add(a.onda); a.rot = rotulo("γ: só energia; A e Z não mudam", { h: 0.42, cor: "#10253B", fundo: "rgba(250,204,21,.95)" }); extras.add(a.rot); }
    antes = cur; anim = a;
  }
  function onda(){
    const pts = []; for (let i = 0; i <= 80; i++) { const x = i / 80 * 4; pts.push(V(x, Math.sin(x * 9) * 0.18, 0)); }
    const g = new THREE.Group(), l = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.05, 6, false), matNovo(COR.gama, 1, 0.8)); g.add(l); return g;
  }
  function concluir(){
    const a = anim; anim = null;
    extras.clear();
    cur = a.prod; reacomodar(); a.t1 = P.calmo ? P.t - 999 : P.t; placaNova = a; placa(); botoes(); pausaAte = P.t + 1.6;
    P.legenda(`${equacao(antes, a.m, cur)}. ${legendaBase()}`);
  }
  let placaNova = null;
  function passo(dt, t){
    raiz.rotation.y += dt * 0.12; extras.rotation.y = raiz.rotation.y;
    if (anim) {
      const a = anim, u = t - a.t0, R = a.R;
      if (a.m.tipo === "alfa") {
        const g = faixa(u, 0, 0.9), f = faixa(u, 1, 3.6), centro = a.dir.clone().multiplyScalar(R + 0.2);
        a.sai.forEach((x, i) => { const off = V((i % 2 ? 0.32 : -0.32), (i < 2 ? 0.32 : -0.32), 0); const junto = centro.clone().add(off); x.position.lerpVectors(x.userData.de, junto, g).addScaledVector(a.dir, f * 9); });
        a.rot.position.copy(centro).addScaledVector(a.dir, f * 9).add(V(0, 1, 0)); a.rot.visible = etiquetas;
        if (u < 1) P.legenda(`Emissão α: dois prótons e dois nêutrons se juntam na borda do núcleo…`); else if (u < 3.6) P.legenda(`…e saem juntos, como um núcleo de hélio-4. O núcleo perde 4 de massa (A − 4) e 2 prótons (Z − 2).`);
        if (u >= a.fim) { a.sai.forEach(x => raiz.remove(x)); concluir(); }
      } else if (a.alvo !== undefined) {
        const x = a.alvo, brilho = faixa(u, 0, 1) - faixa(u, 1.2, 1.6), vira = u >= 1.2, p = x ? x.position.clone() : V(), sai = faixa(u, 1.2, 3.8);
        if (x) { x.material = vira ? (a.m.tipo === "betaMenos" ? M.p : M.n) : matNovo(a.m.tipo === "betaMenos" ? COR.n : COR.p, 1, brilho * 0.9); x.userData.tipo = vira ? (a.m.tipo === "betaMenos" ? "p" : "n") : x.userData.tipo; }
        if (a.m.tipo === "captura") {
          const ent = 1 - faixa(u, 0, 1.2); a.lep.visible = u < 1.2; a.lep.position.copy(p).addScaledVector(a.dir, ent * 7);
          a.nu.visible = u >= 1.2; a.nu.position.copy(p).addScaledVector(a.dir.clone().negate(), sai * 9);
        } else {
          a.lep.visible = a.nu.visible = u >= 1.2; a.lep.position.copy(p).addScaledVector(a.dir, sai * 9);
          a.nu.position.copy(p).addScaledVector(V(-a.dir.z, a.dir.y * 0.3, a.dir.x).normalize(), sai * 9);
        }
        a.rot.position.copy(p).addScaledVector(a.dir, 2 + sai * 4).add(V(0, 1.2, 0)); a.rot.visible = etiquetas;
        P.legenda(a.m.tipo === "betaMenos" ? (u < 1.2 ? "Emissão β⁻: um nêutron do núcleo vai se transformar…" : "…em um próton. No mesmo instante nascem um elétron (a partícula β⁻) e um antineutrino, que saem do núcleo. O elétron não estava guardado lá dentro. A fica igual e Z aumenta 1.")
          : a.m.tipo === "betaMais" ? (u < 1.2 ? "Emissão β⁺: um próton vai se transformar…" : "…em um nêutron. Nascem um pósitron e um neutrino. A fica igual e Z diminui 1.")
          : (u < 1.2 ? "Captura eletrônica: o núcleo captura um elétron da eletrosfera…" : "…um próton vira nêutron e sai um neutrino. A fica igual e Z diminui 1."));
        if (u >= a.fim) concluir();
      } else {
        const pulso = faixa(u, 0, 0.6) - faixa(u, 1.4, 2.2); raiz.children.forEach(m => { m.material = pulso > 0.05 ? matNovo(m.userData.tipo === "p" ? COR.p : COR.n, 1, pulso * 0.6) : (m.userData.tipo === "p" ? M.p : M.n); });
        a.onda.position.copy(a.dir.clone().multiplyScalar(R + faixa(u, 0.6, 3.2) * 8)); a.onda.lookAt(a.dir.clone().multiplyScalar(40)); a.onda.rotateY(-Math.PI / 2);
        a.rot.position.copy(a.dir.clone().multiplyScalar(R + 2)).add(V(0, 1.4, 0)); a.rot.visible = etiquetas;
        P.legenda(a.m.tipo === "ti" ? "Transição isomérica: o núcleo, num estado excitado de energia (metaestável), libera energia como radiação γ. A e Z não mudam." : "Emissão γ: o núcleo libera energia como radiação eletromagnética. Não sai nenhuma partícula com massa: A e Z não mudam.");
        if (u >= a.fim) concluir();
      }
    }
    if (placaNova) {
      const u = faixa(t - placaNova.t1, 0, 0.9);
      nucleons.forEach(m => m.position.lerpVectors(m.userData.de || m.position, (estilo === "bolas" ? m.userData.bola : m.userData.bloco) || m.position, u));
      titulo.children.forEach(s => s.position.y = bolaDe(cur.A).R + 1.4);
      if (u >= 1) placaNova = null;
    }
    if (estiloAnim) { const u = faixa(t - estiloAnim, 0, 1.1); nucleons.forEach(m => m.position.lerpVectors(m.userData.de || m.position, (estilo === "bolas" ? m.userData.bola : m.userData.bloco) || m.position, u)); if (u >= 1) estiloAnim = 0; }
    if (seguir && !anim && !placaNova && t >= pausaAte) {
      const m = cur.estavel ? null : principal(cur);
      if (m) decair(m);
      else { seguir = false; if (bSeguir) bSeguir.setAttribute("aria-pressed", "false"); P.legenda(cur.estavel ? `Fim da cadeia: ${cur.nome} é estável. ${legendaBase()}` : cur.foraDaBase ? `A cadeia para aqui: ${legendaBase()}` : legendaBase()); }
    }
  }
  let estiloAnim = 0;
  function trocarEstilo(e){ estilo = e; nucleons.forEach(m => m.userData.de = m.position.clone()); estiloAnim = P.t || 1e-6; if (P.calmo) estiloAnim = P.t - 999; }
  const principal = n => decaiveis(D, n).sort((a, b) => b.pct - a.pct)[0];
  let bSeguir = null;
  const extrasBt = [];
  function botoes(){
    extrasBt.forEach(b => b.remove()); extrasBt.length = 0;
    decaiveis(D, cur).forEach(m => {
      const b = P.botao(`▶ ${m.tipo === "captura" ? "CE (captura)" : m.rotulo} ${m.tipo === "alfa" ? "alfa" : m.tipo === "betaMenos" ? "beta menos" : m.tipo === "ti" ? "(γ)" : ""}`.trim(), () => decair(m)); b.title = `Ver a ${PROCESSOS[m.tipo] ? PROCESSOS[m.tipo].nome : m.rotulo} de ${cur.nome}`; extrasBt.push(b);
    });
    if (!cur.foraDaBase && !(cur.modos || []).some(m => m.tipo === "ti")) { const b = P.botao("▶ γ (ilustração)", () => decair({ tipo: "gama", rotulo: "γ", produto: cur.id, pct: 100 })); b.title = "Desexcitação γ ilustrativa: a base desta versão não lista as linhas gama"; extrasBt.push(b); }
  }
  /* botões fixos da cena */
  bSeguir = P.botao("🔁 Seguir a série", b => { seguir = b.getAttribute("aria-pressed") === "true"; pausaAte = P.t; }, { alterna: true });
  P.botao(estilo === "bolas" ? "🧱 Esquemático" : "⚛ Esferas", b => { trocarEstilo(estilo === "bolas" ? "blocos" : "bolas"); b.textContent = estilo === "bolas" ? "🧱 Esquemático" : "⚛ Esferas"; P.legenda(estilo === "bolas" ? legendaBase() : `Esquemático: os ${cur.Z} prótons (vermelhos, à esquerda) e os ${cur.N} nêutrons (azuis, à direita) em fileiras de 10, para contar.`); });
  P.botao("🏷 Legendas", b => { etiquetas = !etiquetas; titulo.visible = etiquetas; b.setAttribute("aria-pressed", String(!etiquetas)); });
  P.botao("⚖ Antes e depois", () => comparar());
  function comparar(){
    if (!antes || antes === cur) { P.legenda("Faça um decaimento primeiro (um dos botões ▶) para comparar o núcleo antes e depois."); return; }
    extras.clear(); const d = bolaDe(antes.A).R * 2 + 3;
    const g = new THREE.Group(); bolaDe(antes.A).pts.forEach((p, i) => { const m = bola(0.5, i < antes.Z ? M.p : M.n); m.position.copy(p); g.add(m); });
    g.position.set(-d, 0, 0); g.scale.setScalar(0.8); extras.add(g);
    const s1 = rotulo(`antes: ${antes.nome}`, { h: 0.5 }); s1.position.set(-d, bolaDe(antes.A).R + 1, 0); extras.add(s1);
    P.legenda(`Antes: ${antes.nome}, ${antes.Z} prótons e ${antes.N} nêutrons. Depois: ${cur.nome}, ${cur.Z} prótons e ${cur.N} nêutrons. ΔA = ${cur.A - antes.A}, ΔZ = ${cur.Z - antes.Z}.`);
  }
  let marcado = null;
  P.aoTocar(o => {
    /* seleção: o núcleon tocado acende até o próximo toque */
    if (marcado && !anim) { marcado.material = marcado.userData.tipo === "p" ? M.p : M.n; marcado.scale.setScalar(1); } marcado = null;
    if (!o || !o.userData.tipo || anim) return;
    marcado = o; o.material = matNovo(o.userData.tipo === "p" ? COR.p : COR.n, 1, 0.75); o.scale.setScalar(1.25);
    P.legenda(o.userData.tipo === "p" ? `Este é um próton: carga +1. ${cur.nome} tem ${cur.Z} prótons, e é o número de prótons (Z) que diz qual é o elemento.` : `Este é um nêutron: sem carga. ${cur.nome} tem ${cur.N} nêutrons (N = A − Z = ${cur.A} − ${cur.Z}).`);
  });
  montarNucleo(inicio);
  return {
    raio: bolaDe(inicio.A).R * 1.9 + 2, fim: 0,
    legenda: legendaBase(),
    alt: `Modelo 3D do núcleo de ${inicio.nome}: ${inicio.Z} prótons e ${inicio.N} nêutrons. ${NOTA}`,
    d2: `<p><b>${esc(inicio.nome)}</b> · ${inicio.Z} prótons e ${inicio.N} nêutrons (A = ${inicio.A}).</p><ul>${decaiveis(D, inicio).map(m => `<li>${esc(equacao(inicio, m, produtoDe(D, inicio, m)))} · ${String(m.pct).replace(".", ",")} %</li>`).join("") || "<li>Estável: não decai.</li>"}</ul><p class="dica">${NOTA}</p>`,
    reiniciar(){ anim = null; extras.clear(); antes = null; seguir = false; if (bSeguir) bSeguir.setAttribute("aria-pressed", "false"); montarNucleo(inicio); P.legenda(legendaBase()); },
    passo
  };
}

/* ---------- 2. a série radioativa em 3D (N × Z, com a altura opcional pela meia-vida) ---------- */
const altura = n => n.estavel ? 3.4 : Math.max(0.15, (Math.log10(Math.max(n.meiaVida && n.meiaVida.segundos || 1e-9, 1e-9)) + 9) * 0.13);
export function cSerie(P, { D, sid }){
  const s = D.series.find(x => x.id === sid), mem = s.membros.map(id => D.porId.get(id)).filter(Boolean);
  const Ns = mem.map(n => n.N), Zs = mem.map(n => n.Z), nM = (Math.min(...Ns) + Math.max(...Ns)) / 2, zM = (Math.min(...Zs) + Math.max(...Zs)) / 2, K = 1;
  const pos = n => V((n.N - nM) * K, (n.Z - zM) * K * 1.25, 0);
  const g = new THREE.Group(); P.add(g); g.rotation.x = -0.35;
  let alto = false; const tiles = new Map();
  mem.forEach(n => {
    const c = n.id === s.inicio ? 0xb91c1c : n.estavel ? 0x059669 : 0x1b3a5a;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.78 * 1.25 * 0.8, 1), matNovo(c, 1, 0.08)); m.scale.z = 0.25; m.position.copy(pos(n)); m.userData = { id: n.id }; g.add(m); tiles.set(n.id, m);
    const r = rotulo(`${n.A}${n.simbolo}${n.estado !== "fundamental" ? "m" : ""}`, { h: 0.62 }); r.position.copy(pos(n)).add(V(0, 0, 0.5)); r.userData.decorativo = true; g.add(r); m.userData.rot = r;
  });
  mem.forEach(n => (n.modos || []).forEach(m => {
    if (!tiles.has(m.produto) || m.produto === n.id) return;
    const a = pos(n), b = pos(D.porId.get(m.produto)), d = b.clone().sub(a), L = d.length(), u = d.clone().normalize();
    const c = cil(m.pct < 50 ? 0.035 : 0.06, mat(m.tipo === "alfa" ? COR.alfa : m.tipo === "betaMenos" ? COR.beta : COR.outro, 1, 0.3)); c.userData.decorativo = true;
    ligar(c, a.clone().addScaledVector(u, 0.45), b.clone().addScaledVector(u, -0.55)); g.add(c);
    const ponta = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.3, 10), c.material); ponta.position.copy(b).addScaledVector(u, -0.5); ponta.quaternion.setFromUnitVectors(V(0, 1, 0), u); ponta.userData.decorativo = true; g.add(ponta);
    if (L < 0.1) g.remove(c);
  }));
  /* a ficha que caminha: o caminho mais provável do início ao fim */
  const cam = caminhos(D.nuclideos, s.inicio, s.fim)[0], trilha = cam ? cam.ids : [s.inicio];
  const ficha = new THREE.Group(); for (let i = 0; i < 9; i++) { const b = bola(0.13, i % 2 ? M.n : M.p); b.position.set(Math.cos(i * 2.4) * 0.14 * Math.sqrt(i), Math.sin(i * 1.7) * 0.12 * Math.sqrt(i), (i % 3 - 1) * 0.12); b.userData.decorativo = true; ficha.add(b); } g.add(ficha);
  const T = 1.6;
  function topo(n){ const m = tiles.get(n.id); return V(m.position.x, m.position.y, (alto ? altura(n) : 0.25) + 0.2); }
  let ultimo = -1;
  P.botao("📏 Altura = meia-vida", b => {
    alto = !alto; b.setAttribute("aria-pressed", String(alto));
    mem.forEach(n => { const m = tiles.get(n.id), h = alto ? altura(n) : 0.25; m.scale.z = h; m.position.z = h / 2 - 0.125; m.userData.rot.position.z = h + 0.25; });
    P.legenda(alto ? "Altura pela meia-vida, em escala logarítmica: cada degrau a mais é 10 vezes mais tempo. Os verdes, mais altos, são estáveis." : `${s.nome} (${s.familia}).`);
  });
  P.aoTocar(o => { if (!o || !o.userData.id) return; const n = D.porId.get(o.userData.id); P.legenda(`${n.nome} (${n.Z} prótons, ${n.N} nêutrons) · ${n.estavel ? "estável" : "meia-vida " + meiaVida(n.meiaVida)}.`); });
  return {
    raio: Math.max(Math.max(...Ns) - Math.min(...Ns), (Math.max(...Zs) - Math.min(...Zs)) * 1.25) * 0.62 + 1.5, largo: true,
    meia: [(Math.max(...Ns) - Math.min(...Ns)) / 2 * K + 0.9, (Math.max(...Zs) - Math.min(...Zs)) * 1.25 / 2 * K + 1], prof: 0.6,
    legenda: `${s.nome} (${s.familia}): ${mem.length} nuclídeos. Vermelho: emissão α; azul: β⁻; a bolinha percorre o caminho mais provável, de ${D.porId.get(s.inicio).nome} até ${D.porId.get(s.fim).nome}.`,
    alt: `${s.nome} em 3D: cada quadrado é um nuclídeo, posto pelo número de nêutrons (horizontal) e de prótons (vertical). ${trilha.map(id => D.porId.get(id).nome).join(" → ")}.`,
    d2: `<p><b>${esc(s.nome)}</b>, caminho mais provável:</p><p>${trilha.map(id => esc(nota(D.porId.get(id)))).join(" → ")}</p>`,
    passo(dt, t){
      const k = Math.floor(t / T) % trilha.length, f = faixa((t % T) / T, 0.45, 1), a = D.porId.get(trilha[k]), b = D.porId.get(trilha[Math.min(k + 1, trilha.length - 1)]);
      ficha.position.lerpVectors(topo(a), topo(b), k === trilha.length - 1 ? 0 : f); ficha.rotation.y += dt * 2;
      if (k !== ultimo) { ultimo = k; const m = principal(a, trilha[k + 1]); P.legenda(`${a.nome}${a.estavel ? ": estável, fim da série." : ` · meia-vida ${meiaVida(a.meiaVida)}${m ? ` · ${m.rotulo} → ${D.porId.get(m.produto).nome}` : ""}`}`); }
    },
    reiniciar(){ ultimo = -1; }
  };
  function principal(n, prox){ return (n.modos || []).find(m => m.produto === prox); }
}
/* ---------- 3. a carta dos nuclídeos em 3D: todos os da base, altura pela meia-vida ---------- */
export function cCarta(P, { D, abrir }){
  /* a base vai do H-3 ao U-238: com tudo na mesma escala, os pesados das séries ficam num canto. Por isso a
     carta abre na região dos pesados (Z ≥ 80) e um botão mostra todos os 76, reduzidos para caber no mesmo quadro */
  const lista = D.nuclideos, g = new THREE.Group(), dentro = new THREE.Group(); P.add(g); g.add(dentro); g.rotation.x = -0.9;
  const xs = lista.map(n => n.N), zs = lista.map(n => n.Z), K = 0.34, nM = (Math.min(...xs) + Math.max(...xs)) / 2, zM = (Math.min(...zs) + Math.max(...zs)) / 2;
  const pes = lista.filter(n => n.Z >= 80), pxs = pes.map(n => n.N), pzs = pes.map(n => n.Z);
  const caixa = (a, b) => ({ w: (Math.max(...a) - Math.min(...a)) / 2 * K + 0.6, h: (Math.max(...b) - Math.min(...b)) / 2 * K + 0.6, cx: ((Math.min(...a) + Math.max(...a)) / 2 - nM) * K, cy: ((Math.min(...b) + Math.max(...b)) / 2 - zM) * K });
  const cP = caixa(pxs, pzs), cT = caixa(xs, zs), esc = Math.min(cP.w / cT.w, cP.h / cT.h);
  const corDe = n => { if (n.estavel) return COR.estavel; const m = (n.modos || []).slice().sort((a, b) => b.pct - a.pct)[0]; return !m ? 0x94a3b8 : m.tipo === "alfa" ? COR.alfa : m.tipo === "betaMenos" ? COR.beta : m.tipo === "ti" ? COR.gama : COR.outro; };
  const geo = new THREE.BoxGeometry(K * 0.9, K * 0.9, 1);
  let sel = null, todos = false;
  lista.forEach(n => {
    const h = altura(n) * 0.9, m = new THREE.Mesh(geo, matNovo(corDe(n), 1, 0.05)); m.scale.z = h; m.position.set((n.N - nM) * K, (n.Z - zM) * K, h / 2); m.userData = { id: n.id }; dentro.add(m);
  });
  const vista = () => { if (todos) { dentro.scale.setScalar(esc); dentro.position.set(-cT.cx * esc, -cT.cy * esc, 0); } else { dentro.scale.setScalar(1); dentro.position.set(-cP.cx, -cP.cy, 0); } };
  vista();
  /* legenda e eixos ficam na moldura (não mudam de tamanho com a vista) */
  const leg = [["α", COR.alfa], ["β⁻", COR.beta], ["CE/β⁺", COR.outro], ["estável", COR.estavel]];
  leg.forEach(([t, c], i) => { const r = rotulo(t, { h: 0.5, fundo: "#" + c.toString(16).padStart(6, "0") }); r.position.set(-cP.w + 0.6 + i * 2.2, cP.h + 1.2, 0.5); r.userData.decorativo = true; g.add(r); });
  const eixoN = rotulo("número de nêutrons (N) →", { h: 0.5 }); eixoN.position.set(0, -cP.h - 1, 0); eixoN.userData.decorativo = true; g.add(eixoN);
  const eixoZ = rotulo("↑ prótons (Z)", { h: 0.5 }); eixoZ.position.set(-cP.w - 1.6, 0, 0); eixoZ.userData.decorativo = true; g.add(eixoZ);
  const txtVista = () => todos ? `Todos os ${lista.length} nuclídeos da base, reduzidos para caber: os leves (H-3, C-14, F-18, K-40, Co-60…) ficam embaixo, à esquerda, longe das séries.` : `Os ${pes.length} nuclídeos pesados (Z ≥ 80), onde ficam as quatro séries: nêutrons na horizontal e prótons na vertical. A altura é a meia-vida em escala logarítmica; os verdes, mais altos, são estáveis. Toque numa coluna.`;
  P.botao(`🔭 Ver todos os ${lista.length}`, b => { todos = b.getAttribute("aria-pressed") === "true"; b.textContent = todos ? "🔍 Só os pesados (séries)" : `🔭 Ver todos os ${lista.length}`; vista(); P.legenda(txtVista()); }, { alterna: true });
  P.aoTocar(o => {
    if (sel) { sel.material.emissiveIntensity = 0.05; sel = null; }
    if (!o || !o.userData.id) return;
    const n = D.porId.get(o.userData.id); sel = o; o.material.emissiveIntensity = 0.7;
    P.legenda(`${n.nome} · ${n.Z} prótons, ${n.N} nêutrons · ${n.estavel ? "estável" : "meia-vida " + meiaVida(n.meiaVida)}. Use “Abrir a ficha” para ver tudo.`);
    if (abrir) abrir(n.id);
  });
  return {
    raio: Math.hypot(cP.w, cP.h) + 2, largo: true,
    meia: [cP.w + 2.2, cP.h * 0.75 + 2], prof: 1,
    legenda: txtVista(),
    alt: `Carta dos ${lista.length} nuclídeos em 3D. Cor pelo modo principal de decaimento (vermelho α, azul β⁻, roxo captura ou β⁺, verde estável) e altura pela meia-vida.`,
    d2: `<p>A mesma informação está na lista abaixo: cada cartão traz a meia-vida e o modo de decaimento.</p>`,
    passo(dt){ g.rotation.z += dt * 0.04; }
  };
}

/* ================= V5.0 · modelos tridimensionais ================= */
/* um núcleo montado como grupo (esferas ou esquemático); cada núcleon guarda o tipo e o dono */
export function nucleoGrupo(n, estilo = "bolas"){
  const r = semente(n.A * 1000 + n.Z + 7), { pts, R } = bolaDe(n.A), bl = blocos(n.Z, n.N);
  const ordem = [...Array(n.A).keys()].sort(() => r() - 0.5), prot = new Set(ordem.slice(0, n.Z));
  const g = new THREE.Group(); let ip = 0, inn = 0;
  pts.forEach((p, i) => { const tp = prot.has(i) ? "p" : "n", m = bola(0.5, tp === "p" ? M.p : M.n); m.userData = { tipo: tp, dono: n.id }; m.position.copy(estilo === "bolas" ? p : (tp === "p" ? bl.p[ip++] : bl.n[inn++])); g.add(m); });
  g.userData.R = estilo === "bolas" ? R : 7;
  return g;
}
const descrever = n => `${n.nome} (${nota(n)}): ${n.Z} prótons e ${n.N} nêutrons, A = ${n.A}`;
const voltaMat = o => { o.material = o.userData.tipo === "p" ? M.p : M.n; o.scale.setScalar(1); };

/* ---------- 4. modelo de transformação: antes → emissão → depois, lado a lado ---------- */
const TEXTO_MODO = {
  alfa: ["Emissão α: dois prótons e dois nêutrons se juntam na borda do núcleo…", "…e saem juntos, como um núcleo de hélio-4 (⁴₂α). O produto tem A − 4 e Z − 2."],
  betaMenos: ["Emissão β⁻: um nêutron do núcleo se transforma em próton…", "…e, nesse instante, nascem um elétron (a partícula β⁻) e um antineutrino. O elétron não estava guardado no núcleo. O produto tem o mesmo A e Z + 1."],
  betaMais: ["Emissão β⁺: um próton do núcleo se transforma em nêutron…", "…e nascem um pósitron (β⁺) e um neutrino. O produto tem o mesmo A e Z − 1."],
  captura: ["Captura eletrônica: o núcleo captura um elétron da eletrosfera…", "…um próton vira nêutron e sai um neutrino. O produto tem o mesmo A e Z − 1."],
  gama: ["Emissão γ: o núcleo, num estado de energia mais alto, libera energia…", "…como radiação eletromagnética. Não sai partícula com massa: A e Z não mudam."],
  ti: ["Transição isomérica: o núcleo metaestável libera o excesso de energia…", "…como radiação γ. A e Z não mudam; muda só o estado de energia."]
};
export function cTransformacao(P, { D, id, tipo }){
  const n = D.porId.get(id);
  let m = decaiveis(D, n).find(x => x.tipo === tipo);
  if (!m) m = { tipo: "gama", rotulo: "γ", pct: 100, produto: n.id, ilustr: true };
  const prod = m.tipo === "gama" ? n : produtoDe(D, n, m), T = 7.2;
  const Ra = bolaDe(n.A).R, Rb = bolaDe(prod.A).R, gap = 4.2, xa = -(gap / 2 + Ra), xb = gap / 2 + Rb, meio = (xa + xb) / 2;
  const raiz = new THREE.Group(); raiz.position.x = -(Rb - Ra); P.add(raiz);
  const ga = nucleoGrupo(n), gb = nucleoGrupo(prod); ga.position.x = xa; gb.position.x = xb; raiz.add(ga, gb);
  /* a seta do meio */
  const seta = cil(0.07, mat(0x94a3b8, 1, 0.2)); seta.userData.decorativo = true; ligar(seta, V(xa + Ra + 0.4, 0, 0), V(xb - Rb - 0.9, 0, 0)); raiz.add(seta);
  const ponta = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 12), seta.material); ponta.position.set(xb - Rb - 0.65, 0, 0); ponta.rotation.z = -Math.PI / 2; ponta.userData.decorativo = true; raiz.add(ponta);
  const H = Math.max(Ra, Rb), kR = Math.max(0.55, (xb + Rb - xa + Ra) * 0.05);  /* etiquetas do tamanho da cena: legíveis no celular */
  const r1 = rotulo(`antes: ${nota(n)}`, { h: kR }), r2 = rotulo(`depois: ${nota(prod)}`, { h: kR }); r1.position.set(xa, Ra + 0.6 + kR, 0); r2.position.set(xb, Rb + 0.6 + kR, 0); raiz.add(r1, r2);
  const eq = rotulo(equacao(n, m, prod), { h: kR * 1.1, fundo: "rgba(16,37,59,.92)" }); eq.position.set(meio, -H - 0.8 - kR, 0); raiz.add(eq);
  /* o que sai (ou entra) */
  const sai = new THREE.Group(); raiz.add(sai); let alvo = null, lep = null, nu = null, onda = null;
  const borda = ga.children.slice().sort((a, b) => b.position.x - a.position.x);
  if (m.tipo === "alfa") { [[-0.3, 0.3, "p"], [0.3, -0.3, "p"], [0.3, 0.3, "n"], [-0.3, -0.3, "n"]].forEach(([x, y, tp]) => { const b = bola(0.5, tp === "p" ? M.p : M.n); b.position.set(x, y, 0); b.userData.decorativo = true; sai.add(b); }); }
  else if (m.tipo === "gama" || m.tipo === "ti") { const pts = []; for (let i = 0; i <= 60; i++) { const x = i / 60 * 3; pts.push(V(x, Math.sin(x * 9) * 0.16, 0)); } onda = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.05, 6, false), matNovo(COR.gama, 1, 0.8)); onda.rotation.z = Math.PI / 2; sai.add(onda); }
  else {
    alvo = borda.find(o => o.userData.tipo === (m.tipo === "betaMenos" ? "n" : "p"));
    lep = bola(0.26, m.tipo === "betaMais" ? M.pos : M.e); nu = bola(0.15, M.nu); lep.userData.decorativo = nu.userData.decorativo = true; raiz.add(lep, nu);
  }
  const rSai = rotulo(m.tipo === "alfa" ? "α = 2 prótons + 2 nêutrons" : m.tipo === "betaMenos" ? "β⁻: elétron criado agora + antineutrino" : m.tipo === "betaMais" ? "β⁺: pósitron criado agora + neutrino" : m.tipo === "captura" ? "elétron capturado; sai um neutrino" : "γ: só energia", { h: kR * 0.85, fundo: m.tipo === "alfa" ? "rgba(179,33,28,.92)" : m.tipo === "gama" || m.tipo === "ti" ? "rgba(161,98,7,.95)" : "rgba(3,101,143,.92)" });
  raiz.add(rSai);
  let etiquetas = true;
  P.botao("🏷 Legendas", b => { etiquetas = !etiquetas; b.setAttribute("aria-pressed", String(!etiquetas)); [r1, r2, eq].forEach(s => s.visible = etiquetas); });
  P.aoTocar(o => { if (!o || !o.userData.tipo) return; const dono = D.porId.get(o.userData.dono) || (o.parent === gb ? prod : n); P.legenda(`${o.userData.tipo === "p" ? "Próton (carga +1)" : "Nêutron (sem carga)"} de ${dono.nome}: ${dono.Z} prótons e ${dono.N} nêutrons.`); });
  const p0 = V(xa + Ra * 0.9, 0, 0);
  function passo(dt, t){
    const u = t % T, f1 = faixa(u, 0.4, 1.8), f2 = faixa(u, 1.8, 4.6), k = faixa(u, 3.6, 4.8);
    ga.rotation.y += dt * 0.15; gb.rotation.y += dt * 0.15;
    gb.scale.setScalar(Math.max(0.001, k)); r2.visible = etiquetas && k > 0.5;
    const topo = V(meio, H + 2.6, 0);
    if (m.tipo === "alfa") { sai.visible = u > 0.4; sai.position.lerpVectors(p0, topo, f1).addScaledVector(V(0.3, 1, 0).normalize(), f2 * 7); sai.rotation.z = u; }
    else if (onda) { sai.visible = u > 0.6; ga.children.forEach(o => { o.material = u > 0.2 && u < 1.6 ? matNovo(o.userData.tipo === "p" ? COR.p : COR.n, 1, 0.5) : (o.userData.tipo === "p" ? M.p : M.n); }); sai.position.lerpVectors(p0, topo, f1).add(V(0, f2 * 6, 0)); }
    else if (alvo) {
      const vira = u >= 1.6, pa = alvo.position.clone().applyMatrix4(ga.matrix);
      alvo.material = vira ? (m.tipo === "betaMenos" ? M.p : M.n) : matNovo(m.tipo === "betaMenos" ? COR.n : COR.p, 1, faixa(u, 0.3, 1.5) * 0.9);
      if (m.tipo === "captura") { lep.visible = u < 1.6; lep.position.lerpVectors(V(xa - Ra - 3, Ra + 2, 0), pa, faixa(u, 0, 1.6)); nu.visible = u >= 1.6; nu.position.lerpVectors(pa, topo, f2).add(V(0, f2 * 4, 0)); }
      else { lep.visible = nu.visible = u >= 1.6; lep.position.lerpVectors(pa, topo, f2).add(V(f2 * 2, f2 * 4, 0)); nu.position.lerpVectors(pa, topo, f2).add(V(-f2 * 2, f2 * 3, 0.5)); }
    }
    rSai.visible = etiquetas && u > 0.8 && u < T - 0.3; rSai.position.set(meio, H + 2.6 + kR * 2, 0);
    const txt = TEXTO_MODO[m.tipo] || TEXTO_MODO.gama;
    P.legenda(u < 1.8 ? txt[0] : u < 4.8 ? txt[1] : `${equacao(n, m, prod)}${m.ilustr ? " (ilustração: a base desta versão não registra γ para este núcleo)" : m.pct != null ? ` · ${String(m.pct).replace(".", ",")} % dos decaimentos` : ""}. Antes: ${n.Z} prótons e ${n.N} nêutrons; depois: ${prod.Z} prótons e ${prod.N} nêutrons.`);
  }
  return {
    raio: (xb + Rb - (xa - Ra)) / 2 + 2.5, largo: true, fim: T - 0.6,
    meia: [(xb + Rb - (xa - Ra)) / 2 + 1.2, H + 3 + kR * 2.4],
    legenda: (TEXTO_MODO[m.tipo] || TEXTO_MODO.gama)[0],
    alt: `Modelo de transformação, em 3D: à esquerda ${descrever(n)}; à direita ${descrever(prod)}; no meio, a emissão ${m.rotulo}. ${equacao(n, m, prod)}. ${NOTA}`,
    d2: `<p><b>Antes:</b> ${esc(descrever(n))}.</p><p><b>Emissão:</b> ${esc(m.rotulo)}${m.ilustr ? " (ilustração)" : ""}.</p><p><b>Depois:</b> ${esc(descrever(prod))}.</p><p class="eq">${esc(equacao(n, m, prod))}</p><p class="mini">${esc(NOTA)}</p>`,
    passo
  };
}

/* ---------- 5. comparação entre dois núcleos quaisquer ---------- */
export function cComparar(P, { D, a, b }){
  const na = typeof a === "string" ? D.porId.get(a) : a, nb = typeof b === "string" ? D.porId.get(b) : b, dono = id => id === nb.id ? nb : na;
  let estilo = "bolas", etiquetas = true, marcado = null;
  const raiz = new THREE.Group(); P.add(raiz); const rot = new THREE.Group(); raiz.add(rot);
  let ga, gb, larg = 0, alt = 0;
  function montar(){
    if (ga) raiz.remove(ga, gb); rot.clear(); marcado = null;
    ga = nucleoGrupo(na, estilo); gb = nucleoGrupo(nb, estilo);
    const Ra = ga.userData.R, Rb = gb.userData.R, gap = estilo === "bolas" ? 3.4 : 2.2;
    ga.position.x = -(gap / 2 + Ra); gb.position.x = gap / 2 + Rb; raiz.position.x = -(Rb - Ra); raiz.add(ga, gb);
    larg = Ra + Rb + gap / 2 + Math.max(Ra, Rb); alt = Math.max(Ra, Rb);
    const topo = estilo === "bolas" ? 1 : -2.2;
    [[na, ga, Ra], [nb, gb, Rb]].forEach(([n, g, R]) => {
      const kR = Math.max(0.6, larg * 0.075);
      const s = rotulo(`${n.nome} · ${nota(n)}`, { h: kR }); s.position.set(g.position.x, (estilo === "bolas" ? R : 3.6) + topo + kR * 0.5, 0); rot.add(s);
      const d = rotulo(`Z = ${n.Z} · N = ${n.N} · A = ${n.A}`, { h: kR * 0.8, fundo: "rgba(16,37,59,.88)" }); d.position.set(g.position.x, -(estilo === "bolas" ? R : 3.4) - 0.6 - kR * 0.6, 0); rot.add(d);
    });
    rot.visible = etiquetas;
  }
  montar();
  const dif = (x, y, nome) => `${nome} ${y - x >= 0 ? "+" : "−"}${Math.abs(y - x)}`;
  const legenda = () => `${na.nome}: ${na.Z} prótons e ${na.N} nêutrons. ${nb.nome}: ${nb.Z} prótons e ${nb.N} nêutrons. Do primeiro para o segundo: ${dif(na.Z, nb.Z, "Z")}, ${dif(na.N, nb.N, "N")}, ${dif(na.A, nb.A, "A")}.${na.Z === nb.Z && na.id !== nb.id ? " Mesmo Z: são isótopos do mesmo elemento." : na.A === nb.A && na.Z !== nb.Z ? " Mesmo A: são isóbaros." : na.N === nb.N && na.Z !== nb.Z ? " Mesmo N: são isótonos." : ""}`;
  P.botao("🧱 Esquemático", bt => { estilo = estilo === "bolas" ? "blocos" : "bolas"; bt.textContent = estilo === "bolas" ? "🧱 Esquemático" : "⚛ Esferas"; montar(); P.legenda(estilo === "bolas" ? legenda() : `Esquemático: prótons (vermelhos) à esquerda e nêutrons (azuis) à direita de cada núcleo, em fileiras de 10 para contar. ${legenda()}`); });
  P.botao("🏷 Legendas", bt => { etiquetas = !etiquetas; rot.visible = etiquetas; bt.setAttribute("aria-pressed", String(!etiquetas)); });
  P.aoTocar(o => {
    if (marcado) voltaMat(marcado); marcado = null;
    if (!o || !o.userData.tipo) return;
    marcado = o; o.material = matNovo(o.userData.tipo === "p" ? COR.p : COR.n, 1, 0.75); o.scale.setScalar(1.25);
    const n = o.parent === gb ? nb : dono(o.userData.dono); P.legenda(`${o.userData.tipo === "p" ? "Próton (carga +1)" : "Nêutron (sem carga)"} de ${n.nome}: ${n.Z} prótons e ${n.N} nêutrons.`);
  });
  return {
    raio: larg + 2, largo: true, legenda: legenda(),
    get meia(){ return [larg + 1, alt + 2 + Math.max(0.6, larg * 0.075) * 1.6]; },
    alt: `Comparação em 3D: ${descrever(na)}, ao lado de ${descrever(nb)}. ${NOTA}`,
    d2: `<table class="bl-tab"><thead><tr><th>Núcleo</th><th>Z (prótons)</th><th>N (nêutrons)</th><th>A</th></tr></thead><tbody>${[na, nb].map(n => `<tr><td>${esc(n.nome)} (${esc(nota(n))})</td><td>${n.Z}</td><td>${n.N}</td><td>${n.A}</td></tr>`).join("")}</tbody></table><p class="mini">${esc(NOTA)}</p>`,
    passo(dt){ if (ga) { ga.rotation.y += dt * 0.15; gb.rotation.y += dt * 0.15; } },
    reiniciar(){ montar(); }
  };
}

/* ---------- 6. o Nuclídeo (mascote) em 3D ---------- */
export function cMascote(P){
  const g = new THREE.Group(); P.add(g);
  /* os mesmos 9 núcleons do desenho 2D: 4 prótons e 5 nêutrons */
  [[44, 40, "n"], [62, 34, "p"], [78, 44, "n"], [36, 58, "p"], [84, 62, "n"], [46, 76, "p"], [64, 80, "n"], [78, 78, "p"], [60, 58, "n"]].forEach(([x, y, tp], i) => {
    const b = bola(0.62, tp === "p" ? M.p : M.n); b.position.set((x - 60) / 12, -(y - 58) / 12, ((i * 37) % 5 - 2) * 0.18); b.userData = { tipo: tp }; g.add(b);
  });
  const escuro = mat(0x10253b), branco = mat(0xffffff), lente = matNovo(0xe0f5fc, 0.35, 0.1);
  const olhos = new THREE.Group(); g.add(olhos);
  [-0.85, 0.85].forEach(x => {
    const aro = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.08, 10, 32), escuro); aro.position.set(x, 0.15, 1.2); aro.userData.decorativo = true; g.add(aro);
    const vidro = new THREE.Mesh(new THREE.CircleGeometry(0.48, 32), lente); vidro.position.set(x, 0.15, 1.22); vidro.userData.decorativo = true; g.add(vidro);
    const o = bola(0.26, branco); o.position.set(x, 0.15, 1.05); o.userData.decorativo = true; olhos.add(o);
    const p = bola(0.13, escuro); p.position.set(x + 0.04, 0.12, 1.28); p.userData.decorativo = true; olhos.add(p);
  });
  const ponte = cil(0.06, escuro); ligar(ponte, V(-0.35, 0.15, 1.22), V(0.35, 0.15, 1.22)); ponte.userData.decorativo = true; g.add(ponte);
  const boca = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 8, 24, Math.PI * 0.8), escuro); boca.position.set(0, -0.75, 1.15); boca.rotation.z = Math.PI + Math.PI * 0.1; boca.userData.decorativo = true; g.add(boca);
  const lupa = new THREE.Group(); lupa.position.set(3.1, -2.8, 0.8); g.add(lupa);
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.12, 12, 40), escuro), disco = new THREE.Mesh(new THREE.CircleGeometry(0.72, 32), matNovo(0xffffff, 0.35, 0.1)), cabo = cil(0.16, escuro);
  ligar(cabo, V(-0.55, -0.55, 0), V(-1.4, -1.4, 0)); [aro, disco, cabo].forEach(x => { x.userData.decorativo = true; lupa.add(x); });
  const orbita = new THREE.Group(); orbita.rotation.set(1.2, 0, -0.35); g.add(orbita);
  const anel = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.025, 6, 120), mat(0x10253b, 0.45)); anel.userData.decorativo = true; orbita.add(anel);
  const el = bola(0.32, M.e); el.userData = { tipo: "e" }; orbita.add(el);
  P.aoTocar(o => {
    if (!o || !o.userData.tipo) return;
    P.legenda(o.userData.tipo === "e" ? "O elétron em órbita lembra que o núcleo fica no centro do átomo, cercado pela eletrosfera. (No átomo real não há órbita em forma de anel: o elétron ocupa orbitais.)" : o.userData.tipo === "p" ? "Próton: carga +1. O Nuclídeo tem 4 prótons e 5 nêutrons, como o berílio-9, que é estável." : "Nêutron: sem carga. O Nuclídeo tem 5 nêutrons e 4 prótons, como o berílio-9, que é estável.");
  });
  return {
    raio: 5.6, fim: 0,
    legenda: "Nuclídeo, o mediador do RadioLab, em 3D: um núcleo de prótons (vermelhos) e nêutrons (azuis), de óculos de proteção e lupa, com um elétron em órbita. Toque num núcleon ou no elétron.",
    alt: "Nuclídeo, o mascote do RadioLab, em 3D: nove bolinhas (4 prótons vermelhos e 5 nêutrons azuis) com óculos de proteção, olhos, sorriso e uma lupa; um elétron amarelo gira em volta. É um personagem, não um modelo em escala.",
    d2: `<p>O Nuclídeo em 2D, como aparece no alto das páginas. É um personagem: as cores e a forma não são de um núcleo real.</p>`,
    passo(dt, t){
      const a = t * 1.4; el.position.set(Math.cos(a) * 4.6, Math.sin(a) * 4.6, 0);
      g.position.y = Math.sin(t * 1.2) * 0.12; g.rotation.y = Math.sin(t * 0.5) * 0.35;
      const piscar = (t % 4.2) > 4.05; olhos.children.forEach(o => { o.scale.y = piscar ? 0.12 : 1; });
    }
  };
}
