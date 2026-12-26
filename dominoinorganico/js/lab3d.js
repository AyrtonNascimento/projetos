/* =========================================================
   Dominó Inorgânico · cenas do Laboratório 3D (versão 5.0)
   · experimentos em etapas (dissociação, ionização, neutralização, óxido + água), com alternativa 2D (SVG)
   · bancada: béquer, conta-gotas, tubos de ensaio e pHmetro do LABQUIM (vidrariasequipamentos/js/modelos3d.js),
     com indicadores, papel de tornassol e teste de condutividade. Sem o LABQUIM, entra um béquer simples.
   · escala de pH: 15 tubos de ensaio com indicador universal
   Precisa do palco3d.js já carregado (P3).
   ========================================================= */
import { ELEM } from "./moleculas.js?v=20261226k";
import { INDICADORES, corIndicador } from "./quimica.js?v=20261226k";
import { ENSAIOS, phTxt } from "./lab.js?v=20261226k";

const escH = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- experimentos ---------- */
const uniao = exp => { const m = new Map(); exp.etapas.forEach(e => e.lig.forEach(([i, j]) => { const k = i < j ? i + "-" + j : j + "-" + i; if (!m.has(k)) m.set(k, [Math.min(i, j), Math.max(i, j)]); })); return [...m.values()]; };
const ordemNa = (et, i, j) => { const l = et.lig.find(([a, b]) => (a === i && b === j) || (a === j && b === i)); return l ? l[2] : -1; };

/* estado: { k } etapa pedida; ciclo: troca de etapa sozinha (RA e RV) */
export function construtorExp(P3, exp, estado, { ciclo = false } = {}) {
  return ({ estatico = false } = {}) => {
    const { THREE, matBola, esfera, rotulo } = P3, grupo = new THREE.Group(), mol = new THREE.Group(); grupo.add(mol);
    const ets = exp.etapas, k0 = Math.min(estado.k, ets.length - 1);
    const atual = ets[k0].pos.map(p => new THREE.Vector3(...p));
    const malhas = exp.atomos.map((a, i) => { const el = ELEM[a.el], m = new THREE.Mesh(esfera(el.r, 32), matBola(new THREE.Color(el.cor))); m.position.copy(atual[i]); mol.add(m); return m; });
    // símbolo de cada átomo (menos as águas de fundo, para não poluir)
    if (!estatico) exp.atomos.forEach((a, i) => { if (a.el === "H" || a.el === "O") return; const s = rotulo(a.el, { tamanho: Math.max(0.3, ELEM[a.el].r * 0.8), fundo: "rgba(0,0,0,.35)", borda: null }); malhas[i].add(s); });
    const cinza = new THREE.MeshStandardMaterial({ color: 0x8d98a6, roughness: 0.35 }), fina = new THREE.MeshStandardMaterial({ color: 0xbcd3ea, transparent: true, opacity: 0.5 });
    const geo = new THREE.CylinderGeometry(1, 1, 1, 14), Y = new THREE.Vector3(0, 1, 0);
    const pares = uniao(exp).map(([i, j]) => { const cs = [0, 1, 2].map(() => { const c = new THREE.Mesh(geo, cinza); c.visible = false; mol.add(c); return c; }); const f = new THREE.Mesh(geo, fina); f.visible = false; mol.add(f); return { i, j, cs, f }; });
    let rot = [];
    const porRotulos = et => { rot.forEach(r => mol.remove(r.s)); rot = et.rot.map(r => { const s = rotulo(r.txt, { tamanho: 0.56 }); s.material.opacity = 0; mol.add(s); return { i: r.i, s }; }); };
    let k = k0, t0 = 0, tempo = 0, ultimoCiclo = 0;
    porRotulos(ets[k]);
    const d = new THREE.Vector3(), perp = new THREE.Vector3(), aux = new THREE.Vector3(0, 0, 1);
    function ligacoes(p) {
      pares.forEach(({ i, j, cs, f }) => {
        const o = ordemNa(ets[p > 0.55 ? k : Math.max(0, kAnt)], i, j), a = malhas[i].position, b = malhas[j].position, L = a.distanceTo(b);
        cs.forEach(c => { c.visible = false; }); f.visible = false;
        if (o < 0 || L < 0.05) return;
        d.copy(b).sub(a).normalize();
        if (o === 0) { f.visible = true; f.position.copy(a).add(b).multiplyScalar(0.5); f.quaternion.setFromUnitVectors(Y, d); f.scale.set(0.035, L, 0.035); return; }
        perp.copy(d).cross(Math.abs(d.z) < 0.9 ? aux.set(0, 0, 1) : aux.set(1, 0, 0)).normalize();
        for (let n = 0; n < o; n++) { const c = cs[n], s = (n - (o - 1) / 2) * 0.16; c.visible = true; c.position.copy(a).add(b).multiplyScalar(0.5).addScaledVector(perp, s); c.quaternion.setFromUnitVectors(Y, d); c.scale.set(o > 1 ? 0.05 : 0.08, L, o > 1 ? 0.05 : 0.08); }
      });
    }
    let kAnt = k;
    /* pular = true: vai direto (cena pausada ou “reduzir movimento”) */
    const irPara = (n, pular = false) => { kAnt = k; k = Math.max(0, Math.min(ets.length - 1, n)); t0 = tempo; porRotulos(ets[k]);
      if (pular) { kAnt = k; malhas.forEach((m, i) => m.position.set(...ets[k].pos[i])); ligacoes(1); rot.forEach(r => { r.s.material.opacity = 1; r.s.position.copy(malhas[r.i].position).add(new THREE.Vector3(0, 0.75, 0)); }); } };
    estado.irPara = irPara;
    ligacoes(1);
    rot.forEach(r => { r.s.material.opacity = 1; r.s.position.copy(malhas[r.i].position).add(new THREE.Vector3(0, 0.75, 0)); });
    const alvo = new THREE.Vector3();
    const caixa = ets.flatMap(e => e.pos).reduce((m, p) => Math.max(m, Math.hypot(p[0], p[1], p[2])), 1);
    return { grupo, raio: caixa, cam: [0, 0.6, caixa * 2.4], descricao: `${exp.titulo}. ${exp.eq}. Etapa ${k + 1}: ${ets[k].titulo}. ${ets[k].texto}`,
      atualizar: estatico ? null : (dt) => {
        tempo += dt;
        if (ciclo && tempo - ultimoCiclo > 5) { ultimoCiclo = tempo; irPara((k + 1) % ets.length); }
        const p = Math.min(1, (tempo - t0) / 1.6), f = 1 - Math.pow(1 - p, 3);
        malhas.forEach((m, i) => { alvo.set(...ets[k].pos[i]); m.position.lerp(alvo, Math.min(1, dt * 3.2 * (0.4 + f))); });
        ligacoes(p);
        rot.forEach(r => { r.s.material.opacity = Math.min(1, Math.max(0, (p - 0.5) * 2)); r.s.position.copy(malhas[r.i].position).add(alvo.set(0, 0.75, 0)); });
        mol.rotation.y = Math.sin(tempo * 0.25) * 0.35;
      } };
  };
}

/* 2D: uma figura por etapa (vista de frente), com as mesmas cores e símbolos */
export function expSVG(exp) {
  const todos = exp.etapas.flatMap(e => e.pos), xs = todos.map(p => p[0]), ys = todos.map(p => p[1]);
  const x0 = Math.min(...xs) - 1, x1 = Math.max(...xs) + 1, y0 = Math.min(...ys) - 1.2, y1 = Math.max(...ys) + 1.4, W = 260, H = W * (y1 - y0) / (x1 - x0);
  const X = x => ((x - x0) / (x1 - x0) * W).toFixed(1), Yp = y => ((y1 - y) / (y1 - y0) * H).toFixed(1);
  return exp.etapas.map((e, k) => {
    const lig = e.lig.map(([i, j, o]) => `<line x1="${X(e.pos[i][0])}" y1="${Yp(e.pos[i][1])}" x2="${X(e.pos[j][0])}" y2="${Yp(e.pos[j][1])}" stroke="${o ? "#64748b" : "#93c5fd"}" stroke-width="${o ? 2 + o : 1.5}" ${o ? "" : 'stroke-dasharray="3 3"'}/>`).join("");
    const at = exp.atomos.map((a, i) => ({ a, i, z: e.pos[i][2] })).sort((p, q) => p.z - q.z).map(({ a, i }) => { const r = ELEM[a.el].r * 22, p = e.pos[i];
      return `<circle cx="${X(p[0])}" cy="${Yp(p[1])}" r="${r.toFixed(1)}" fill="${ELEM[a.el].cor}" stroke="#334155" stroke-width="1"/><text x="${X(p[0])}" y="${(+Yp(p[1]) + 4).toFixed(1)}" text-anchor="middle" font-size="${a.el.length > 1 ? 10 : 11}" font-weight="800" fill="${["H", "Mg", "Ca", "Cl", "S", "F", "Be"].includes(a.el) ? "#111" : "#fff"}">${a.el}</text>`; }).join("");
    const rot = e.rot.map(r => `<text x="${X(e.pos[r.i][0])}" y="${(+Yp(e.pos[r.i][1]) - 18).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="900" fill="currentColor" paint-order="stroke" stroke="var(--cartao,#fff)" stroke-width="3">${escH(r.txt)}</text>`).join("");
    return `<figure><svg viewBox="0 0 ${W} ${H.toFixed(0)}" role="img" aria-label="Etapa ${k + 1}: ${escH(e.titulo)}. ${escH(e.texto)}">${lig}${at}${rot}</svg><figcaption>${k + 1}. ${escH(e.titulo)}</figcaption></figure>`;
  }).join("");
}

/* ---------- vidrarias do LABQUIM ---------- */
let LQ = null, LQerro = false;
export async function carregarLabquim() {
  if (LQ || LQerro) return LQ;
  try { LQ = await import("../../vidrariasequipamentos/js/modelos3d.js?v=20261220a"); } catch (e) { LQerro = true; console.warn("LABQUIM indisponível:", e); }
  return LQ;
}
export const labquimOk = () => !!LQ;
/* ajusta um objeto do LABQUIM (em metros) para a altura h da cena e devolve com a base em y = 0 */
function ajustar(P3, obj, h) {
  const { THREE } = P3, b = new THREE.Box3().setFromObject(obj), t = b.getSize(new THREE.Vector3()), s = h / (t.y || 1);
  obj.scale.multiplyScalar(s); const b2 = new THREE.Box3().setFromObject(obj), c = b2.getCenter(new THREE.Vector3());
  obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= b2.min.y; const g = new THREE.Group(); g.add(obj); return g;
}
/* acha o líquido do LABQUIM (material transparente sem depthWrite) e o deixa com material próprio para mudar de cor */
function liquidos(P3, obj) {
  const out = []; obj.traverse(o => { if (o.isMesh && o.material && o.material.transparent && o.material.depthWrite === false && o.material.color && !(o.material.userData && o.material.userData.vidro)) { o.material = o.material.clone(); out.push(o.material); } });
  return out;
}
function bequerSimples(P3, cor) {
  const { THREE, matVidro } = P3, g = new THREE.Group(), pts = [[0, 0], [1, 0], [1.05, 0.05], [1.05, 2.4]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 48), matVidro(0xdff4ff, 0.22)));
  const liq = new THREE.MeshPhysicalMaterial({ color: cor, transparent: true, opacity: 0.75, depthWrite: false, roughness: 0.05 });
  const l = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 1.3, 48), liq); l.position.y = 0.67; g.add(l);
  return { g, mats: [liq] };
}

const AGUA = 0xd6ecfb;
export const corDoTeste = (f, teste) => {
  const e = ENSAIOS[f], base = e.tom ?? AGUA;
  const ind = { fenolftaleina: "Fenolftaleína", bromotimol: "Azul de bromotimol", repolho: "Extrato de repolho roxo", tornassol: "Papel de tornassol" }[teste];
  if (!ind) return { hex: base, nome: null };
  const c = corIndicador(INDICADORES.find(i => i.nome === ind), e.ph);
  if (teste === "tornassol") return { hex: base, papel: parseInt(c.hex.slice(1), 16), nome: c.cor };
  if (teste === "fenolftaleina" && c.cor === "incolor") return { hex: base, nome: "incolor" };
  return { hex: parseInt(c.hex.slice(1), 16), nome: c.cor };
};

/* bancada: substância f na água; teste = id de TESTES (ou null: só a substância na água) */
export function construtorBancada(P3, f, teste) {
  return ({ estatico = false } = {}) => {
    const { THREE, rotulo, matBrilhante, matMetal } = P3, grupo = new THREE.Group(), e = ENSAIOS[f], res = corDoTeste(f, teste);
    // tampo da bancada
    const tampo = new THREE.Mesh(new THREE.BoxGeometry(9, 0.25, 5), new THREE.MeshStandardMaterial({ color: 0x2c3e50, roughness: 0.7 })); tampo.position.y = -0.125; grupo.add(tampo);
    const corIni = e.tom ?? AGUA;
    let vidro, mats = [];
    if (LQ && teste === "phmetro") { const o = LQ.peca("phmetro", { leitura: "pH " + phTxt(e.ph), cor: corIni, nivel: 0.55 }); vidro = ajustar(P3, o, 3.2); mats = liquidos(P3, vidro); vidro.position.x = -0.6; }
    else if (LQ) { const o = LQ.peca("bequer", { cor: corIni, nivel: 0.55 }); vidro = ajustar(P3, o, 2.6); mats = liquidos(P3, vidro); }
    else { const s = bequerSimples(P3, corIni); vidro = s.g; mats = s.mats; }
    grupo.add(vidro);
    mats.forEach(m => m.color.set(corIni));
    // sólido no fundo (pouco solúvel)
    if (e.solido !== undefined) { const pilha = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: e.solido, roughness: 0.95 })); pilha.scale.y = 0.35; pilha.position.y = 0.08; vidro.add(pilha); }
    const anima = [];
    // gotas do indicador
    if (["fenolftaleina", "bromotimol", "repolho"].includes(teste)) {
      let conta = null;
      if (LQ) { conta = ajustar(P3, LQ.peca("conta-gotas"), 1.6); conta.position.set(0.15, 3.0, 0); grupo.add(conta); }
      const gota = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshPhysicalMaterial({ color: teste === "fenolftaleina" ? 0xffffff : res.hex, transparent: true, opacity: 0.85 }));
      gota.position.set(0.15, 2.9, 0); grupo.add(gota);
      const alvo = new THREE.Color(res.hex), ini = new THREE.Color(corIni); let t = 0;
      anima.push(dt => { t += dt; const q = (t % 4.5);
        if (q < 0.9) { gota.visible = true; gota.position.y = 2.9 - q * q * 2.4; } else gota.visible = false;
        const mix = Math.min(1, Math.max(0, (t - 0.9) / 1.4)); mats.forEach(m => m.color.copy(ini).lerp(alvo, mix)); });
      if (estatico || (P3.semMovimento && P3.semMovimento())) { mats.forEach(m => m.color.set(res.hex)); gota.visible = false; anima.length = 0; }
    }
    // papel de tornassol mergulhado
    if (teste === "tornassol") {
      const tira = new THREE.Group(), cima = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.7, 0.02), new THREE.MeshStandardMaterial({ color: 0xe9d5ff })),
        baixo = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.0, 0.021), new THREE.MeshStandardMaterial({ color: res.papel }));
      cima.position.y = 2.35; baixo.position.y = 1.0; tira.add(cima, baixo); tira.position.set(0.35, 0, 0); tira.rotation.z = -0.12; grupo.add(tira);
    }
    // condutividade: dois eletrodos, fios, pilha e lâmpada
    if (teste === "condutividade") {
      const grafite = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.6 }), cobre = matMetal(0xb87333);
      [-0.35, 0.35].forEach(x => { const el = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 12), grafite); el.position.set(x, 1.5, 0); grupo.add(el); });
      const pilha = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.5), new THREE.MeshStandardMaterial({ color: 0x1e3a8a })); pilha.position.set(3.0, 0.25, 0.6); grupo.add(pilha);
      const soquete = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.4, 20), matMetal(0x9ca3af)); soquete.position.set(3.0, 1.6, -0.6); grupo.add(soquete);
      const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 10), matMetal(0x9ca3af)); haste.position.set(3.0, 0.7, -0.6); grupo.add(haste);
      const forca = [0, 0.6, 1.6, 3.2][e.luz];
      const bulbo = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 20), new THREE.MeshPhysicalMaterial({ color: e.luz ? 0xfff3b0 : 0xeeeeee, emissive: 0xffd24a, emissiveIntensity: forca, transparent: true, opacity: 0.9, roughness: 0.1 }));
      bulbo.position.set(3.0, 2.15, -0.6); grupo.add(bulbo);
      if (e.luz) { const luz = new THREE.PointLight(0xffd27a, forca * 6, 8); luz.position.copy(bulbo.position); grupo.add(luz); if (P3.brilho) { const b = P3.brilho(0xffe08a, 1.2 + e.luz * 0.8, 0.35 + e.luz * 0.2); b.position.copy(bulbo.position); grupo.add(b); } }
      const fio = (pts) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); grupo.add(new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.035, 8), cobre)); };
      fio([[-0.35, 2.7, 0], [-0.4, 3.4, 0.3], [1.5, 3.2, 0.8], [2.6, 0.6, 0.7]]);
      fio([[0.35, 2.7, 0], [0.6, 3.5, -0.4], [2.2, 3.0, -0.6], [2.85, 1.7, -0.6]]);
      fio([[3.4, 0.4, 0.6], [3.7, 1.0, 0], [3.2, 1.6, -0.6]]);
    }
    // etiqueta da amostra e resultado
    if (!estatico) {
      const et = rotulo(f.replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]), { tamanho: 0.56 }); et.position.set(-1.6, 3.0, 0); grupo.add(et);
      const txt = teste === "phmetro" ? `pH ≈ ${phTxt(e.ph)}` : teste === "condutividade" ? (e.luz ? "💡 acende" : "lâmpada apagada") : res.nome ? `cor: ${res.nome}` : null;
      if (txt) { const r = rotulo(txt, { tamanho: 0.48, fundo: "rgba(22,101,52,.9)" }); r.position.set(-1.6, 2.3, 0); grupo.add(r); }
    }
    return { grupo, raio: 4.5, cam: [0, 3.2, 8.2], alvo: [0.4, 1.2, 0], descricao: `Bancada: ${f} em água${teste ? `, teste: ${teste}` : ""}.`,
      atualizar: anima.length && !estatico ? dt => anima.forEach(a => a(dt)) : null };
  };
}

/* ---------- escala de pH: 15 tubos de ensaio ---------- */
export const corUniversal = ph => `hsl(${Math.round(Math.min(14, Math.max(0, ph)) * 18)},75%,48%)`;
export function construtorPH(P3, estado) {
  return ({ estatico = false } = {}) => {
    const { THREE, rotulo } = P3, grupo = new THREE.Group(), tubos = [];
    const porFila = innerWidth < 700 ? 5 : 15, filas = Math.ceil(15 / porFila), dx = 1.05, larg = porFila * dx + 0.6;
    const madeira = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.7 });
    for (let f = 0; f < filas; f++) { const z = (f - (filas - 1) / 2) * 1.9;
      const s = new THREE.Mesh(new THREE.BoxGeometry(larg, 0.22, 1.2), madeira); s.position.set(0, 0.9, z); grupo.add(s);
      const b = new THREE.Mesh(new THREE.BoxGeometry(larg, 0.2, 1.4), madeira); b.position.set(0, 0.1, z); grupo.add(b); }
    for (let i = 0; i <= 14; i++) {
      const cor = new THREE.Color(corUniversal(i)), f = Math.floor(i / porFila), col = i % porFila, x = (col - (porFila - 1) / 2) * dx, z = (f - (filas - 1) / 2) * 1.9;
      let t;
      if (LQ) { t = ajustar(P3, LQ.peca("tubo-ensaio", { cor: cor.getHex(), nivel: 0.62 }), 2.4); liquidos(P3, t).forEach(m => { m.color.copy(cor); m.opacity = 0.95; }); }
      else { t = new THREE.Group(); const v = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 2.4, 20, 1, true), P3.matVidro(0xdff4ff, 0.25)); v.position.y = 1.2; const l = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1.3, 20), new THREE.MeshStandardMaterial({ color: cor, transparent: true, opacity: 0.9 })); l.position.y = 0.7; t.add(v, l); }
      t.position.set(x, 0.2, z); grupo.add(t); tubos.push(t);
      if (!estatico) { const r = rotulo(String(i), { tamanho: 0.42, fundo: corUniversal(i) }); r.position.set(x, 3.0, z); grupo.add(r); }
    }
    const R = Math.max(larg / 2 + 0.5, filas * 1.2 + 1.5);
    return { grupo, raio: R, cam: filas > 1 ? [0, 6.5, 8.5] : [0, 3.5, 13], alvo: [0, 1.4, 0], descricao: "Escala de pH: 15 tubos de ensaio com indicador universal, do pH 0 (vermelho, muito ácido) ao 14 (violeta, muito básico).",
      atualizar: estatico ? null : dt => { const k = Math.round(estado.ph); tubos.forEach((t, i) => { const y = i === k ? 0.75 : 0.2; t.position.y += (y - t.position.y) * Math.min(1, dt * 6); }); } };
  };
}
