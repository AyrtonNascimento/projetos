/* =========================================================
   LABQUIM e Estúdio 3D · utensílios de mão: pipetador, espátula de inox, pinça de madeira e pinça metálica.
   Medidas em METROS, frente em +z, conferidas com as fotos das fichas.
   ========================================================= */
import * as THREE from "three";
import { M, mat, std, fis, mesh, grupo, lathe, cil, caixa, fio, tela2d, textura, sorteio } from "./base3d.js?v=20261217b";
import { grade, mix, suave, tab } from "./epi3d.js?v=20261217b";

const PI = Math.PI, { sin, cos, abs, sqrt, max, min } = Math;
const inox = () => mat("inoxEsc", () => {   // aço escovado: riscos finos no sentido do comprimento
  const c = tela2d(512, 128), g = c.getContext("2d"), r = sorteio(21); g.fillStyle = "#808080"; g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 900; i++) { const v = r() > 0.5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${0.04 + r() * 0.1})`; g.fillRect(r() * 512 - 120, r() * 128, 60 + r() * 300, 0.6 + r() * 0.8); }
  return std({ color: 0xc4c7ca, metalness: 1, roughness: 0.3, side: THREE.DoubleSide, bumpMap: textura(c, 1), bumpScale: 0.12 });
});
/* chapa fechada ao longo de x: em t (0 a 1) tem o ponto p(t, s) na face de cima, com s de -1 a 1 na largura, e espessura e(t) para o lado n */
function chapa(p, e, n = [0, -1, 0], nt = 160, ns = 24){
  return grade(ns * 2 + 2, nt, (i, j) => {
    const k = Math.round(i * (ns * 2 + 2)), cima = k <= ns, s = cima ? mix(-1, 1, k / ns) : mix(1, -1, (k - ns - 1) / ns), ponta = j === 0 || j === 1, q = p(j, k === ns * 2 + 2 ? -1 : s), d = cima || k === ns * 2 + 2 || ponta ? 0 : e(j);
    return [q[0] + n[0] * d, q[1] + n[1] * d, q[2] + n[2] * d];
  });
}

/* =============== espátula: colher numa ponta, lâmina na outra, nervura no cabo =============== */
export function espatula(){
  const L = 0.15;
  const meia = x => {   // meia largura
    const r = 0.0118; if (x < r) return max(0.0002, sqrt(max(0, r * r - (r - x) ** 2)));
    const c = tab([[0.0118, 0.0118], [0.026, 0.0111], [0.044, 0.0056], [0.052, 0.0047], [0.098, 0.0047], [0.108, 0.0062], [0.120, 0.0112], [0.15, 0.0116]], x), f = L - x;
    return f < 0.003 ? c - 0.003 + sqrt(max(0, 0.003 ** 2 - (0.003 - f) ** 2)) : c;
  };
  // as pontas arredondadas pedem mais seções
  const px = t => L * (t - sin(2 * PI * t) / (2 * PI) * 0.82);
  const g = chapa((t, s) => {
    const x = px(t), w = meia(x), colher = 1 - suave(0.030, 0.050, x), cabo = suave(0.038, 0.050, x) * (1 - suave(0.098, 0.114, x)), z = w * s;
    const fundo = 0.0040 * (z / 0.0118) ** 2 + 0.0022 * max(0, 1 - x / 0.018) ** 2;
    const y = colher * fundo + cabo * 0.0017 * Math.exp(-((z / 0.0017) ** 2)) + 0.0042 * sin(suave(0.030, 0.110, x) * PI) + 0.0006 * (1 - colher) * (s * s) * cabo;
    return [x - L / 2, 0.0015 + y, z];
  }, () => 0.0009, [0, -1, 0], 220, 28);
  return grupo(mesh(g, inox()));
}

/* =============== pinça metálica de ponta fina (de precisão) =============== */
export function pincaMetalica(){
  const L = 0.14, g = grupo(), m = inox();
  const meia = x => x < 0.004 ? max(0.0002, sqrt(max(0, 0.004 ** 2 - (0.004 - x) ** 2))) + 0.0008 * (x / 0.004) : tab([[0.004, 0.0048], [0.05, 0.0050], [0.078, 0.0047], [0.112, 0.0021], [0.14, 0.00035]], x);
  const abre = x => tab([[0, 0.0008], [0.010, 0.0010], [0.040, 0.0052], [0.072, 0.0086], [0.1, 0.0082], [0.14, 0.0042]], x);
  const px = t => L * (t - sin(2 * PI * t) / (2 * PI) * 0.7);
  for (const s of [-1, 1]) {
    g.add(mesh(chapa((t, v) => { const x = px(t); return [x - L / 2, 0.006 + meia(x) * v * s, s * (abre(x) + 0.0006 - 0.00035 * v * v)]; }, t => mix(0.0013, 0.0006, suave(0.6, 1, t)), [0, 0, -s], 180, 14), m));
    // ranhuras para os dedos
    for (let i = 0; i < 9; i++) { const x = 0.046 + i * 0.0021, r = caixa(0.0007, 0.0074, 0.0002, mat("ranhura", () => std({ color: 0x8b8f94, metalness: 0.9, roughness: 0.5 })), x - L / 2, 0.0023, s * (abre(x) + 0.00062), 0); g.add(r); }
  }
  g.add(caixa(0.010, 0.0082, 0.0022, m, -L / 2 + 0.0078, 0.0019, 0, 0.0005));   // solda das duas hastes
  return g;
}

/* =============== pinça de madeira para tubo de ensaio =============== */
export function pincaMadeira(){
  const H = 0.0115, MX = -0.024, R = 0.0063;
  const pinho = mat("pinho", () => {
    const c = tela2d(1024, 256), g = c.getContext("2d"), r = sorteio(17); g.fillStyle = "#ecd6b0"; g.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 120; i++) { const y = r() * 256, a = 1 + r() * 4; g.strokeStyle = r() > 0.4 ? `rgba(176,128,78,${0.06 + r() * 0.16})` : `rgba(255,244,220,${0.12 + r() * 0.2})`; g.lineWidth = 0.6 + r() * 2.6; g.beginPath(); for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + sin(x / 1024 * 2 * PI + i) * a); g.stroke(); }
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(140,92,48,${0.08 + r() * 0.14})`; g.fillRect(r() * 1024, r() * 256, 8 + r() * 26, 1); }
    return std({ map: textura(c, 1), roughness: 0.72 });
  });
  /* contorno visto de cima (x, lado): lado > 0 = de dentro para fora da haste */
  const haste = (pts, lado) => {
    const f = new THREE.Shape(); pts.forEach((p, i) => p.length === 2 ? (i ? f.lineTo(p[0], p[1] * lado) : f.moveTo(p[0], p[1] * lado)) : f.absarc(p[0], p[1] * lado, p[2], lado > 0 ? PI : -PI, 0, lado > 0));
    const g = new THREE.ExtrudeGeometry(f, { depth: H - 0.0012, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0006, bevelOffset: -0.0006, bevelSegments: 3, curveSegments: 20 });
    g.translate(0, 0, 0.0006); g.rotateX(PI / 2); g.translate(0, H, 0);   // contorno deitado na mesa, com o lado em z
    const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 5 + (lado < 0 ? 0.4 : 0), u.getY(i) * 22 + (lado < 0 ? 0.3 : 0));
    return mesh(g, pinho);
  };
  const d = 0.00025, boca = [[-0.0900, 0.0022], [-0.0885, d], [-0.0800, d], [-0.0745, 0.0046], [-0.0690, d], [MX - R, d], [MX, d, R]];
  const g = grupo(
    haste([...boca, [0.020, 0.0046], [0.030, d], [0.0880, d], [0.0900, 0.0020], [0.0900, 0.0100], [0.0880, 0.0120], [-0.0352, 0.0120], [-0.0352, 0.0098], [-0.0368, 0.0098], [-0.0368, 0.0120], [-0.0880, 0.0120], [-0.0900, 0.0100]], 1),
    haste([...boca, [0.0135, 0.0058], [0.0150, 0.0070], [0.0150, 0.0104], [0.0135, 0.0118], [-0.0330, 0.0120], [-0.0880, 0.0120], [-0.0900, 0.0100]], -1));
  // mola: espiral encaixada entre as hastes; uma ponta abraça a haste curta, a outra entra no corte da haste longa
  const p = [], r = 0.0050, top = H + 0.0011, volta = 4.5;
  p.push([-0.0372, H * 0.35, -0.0131], [-0.0372, H * 0.8, -0.0132], [-0.0368, top - 0.0002, -0.0118], [-0.0350, top, -0.0085], [-0.0318, top, -0.0040]);
  for (let i = 0; i <= 54; i++) { const a = PI * 0.95 - i / 54 * volta * 2 * PI; p.push([MX + cos(a) * r, mix(top, -0.0001, i / 54), -sin(a) * r]); }
  const fim = p[p.length - 1]; p.push([mix(fim[0], -0.036, 0.5), 0.0006, 0.0062], [-0.0360, 0.0010, 0.0102], [-0.0360, 0.0030, 0.0113], [-0.0360, H * 0.75, 0.0113]);
  g.add(fio(p, 0.00085, mat("mola", () => std({ color: 0xb9bdc2, metalness: 1, roughness: 0.28 })), 520));
  return g;
}

/* =============== pipetador manual (bomba de pipeta de 10 mL, verde) =============== */
export function pipetador(){
  const verde = mat("pipVerde", () => fis({ color: 0x15894a, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.4, side: THREE.DoubleSide })), branco = mat("pipBranco", () => fis({ color: 0xf4f5f3, roughness: 0.36, clearcoat: 0.35, side: THREE.DoubleSide })), g = grupo();
  // corpo com frisos finos e aba larga embaixo
  const p = [[0, 0], [0.0150, 0], [0.0156, 0.0006], [0.0156, 0.0034], [0.0150, 0.0042], [0.0126, 0.0046], [0.0118, 0.0060], [0.0118, 0.0270]];
  for (let y = 0.0270; y < 0.1080; y += 0.0027) p.push([0.0118, y + 0.0004], [0.01155, y + 0.0009], [0.01155, y + 0.0013], [0.0118, y + 0.0018]);
  p.push([0.0118, 0.1100], [0.0128, 0.1106], [0.0130, 0.1112], [0.0130, 0.1168], [0.0126, 0.1174], [0.0095, 0.1176]);
  g.add(lathe(p, verde, 96));
  // bico branco onde entra a pipeta, com o anel de silicone por dentro
  g.add(lathe([[0.0105, 0.1170], [0.0122, 0.1172], [0.0124, 0.1180], [0.0122, 0.1225], [0.0112, 0.1240], [0.0107, 0.1420], [0.0098, 0.1600], [0.0094, 0.1668], [0.0088, 0.1678], [0.0078, 0.1676], [0.0074, 0.1660], [0.0070, 0.1500], [0.0055, 0.1380], [0, 0.1375]], branco, 80));
  g.add(lathe([[0.0074, 0.1640], [0.0056, 0.1625], [0.0052, 0.1600], [0.0056, 0.1575], [0.0073, 0.1560]], M.borracha(0x9aa1a6), 64));
  // trilho lateral com a cremalheira do êmbolo
  g.add(caixa(0.0075, 0.0960, 0.0104, verde, -0.0132, 0.0125, 0, 0.0016), caixa(0.0020, 0.0440, 0.0058, branco, -0.0171, 0.0130, 0, 0.0004));
  for (let i = 0; i < 16; i++) g.add(caixa(0.0010, 0.0012, 0.0056, branco, -0.01835, 0.0142 + i * 0.0026, 0, 0));
  // roda serrilhada que sobe e desce o líquido, entre duas abas
  const f = new THREE.Shape(), n = 30; for (let i = 0; i < n; i++) for (const [k, r] of [[0, 0.0102], [0.28, 0.0110], [0.62, 0.0110], [0.9, 0.0102]]) { const a = (i + k) / n * 2 * PI; i || k ? f.lineTo(cos(a) * r, sin(a) * r) : f.moveTo(r, 0); }
  const eg = new THREE.ExtrudeGeometry(f, { depth: 0.0046, bevelEnabled: true, bevelThickness: 0.0005, bevelSize: 0.0005, bevelOffset: -0.0005, bevelSegments: 2 }); eg.translate(0, 0, -0.0023);
  const roda = grupo(mesh(eg, branco)); for (const s of [-1, 1]) { const a = mesh(new THREE.TorusGeometry(0.0068, 0.0006, 10, 48), branco); a.position.z = s * 0.0029; const e = cil(0.0022, 0.0022, 0.0134, M.metal(), -0.0067, 28); e.rotation.x = PI / 2; roda.add(a, e); }
  roda.position.set(-0.0262, 0.0235, 0); g.add(roda);
  const aba = new THREE.Shape(); aba.moveTo(-0.0125, 0.0115); aba.lineTo(-0.0240, 0.0165); aba.absarc(-0.0262, 0.0235, 0.0060, -PI * 0.42, PI * 0.42, true); aba.lineTo(-0.0125, 0.0365); aba.closePath();
  for (const s of [-1, 1]) { const e = new THREE.ExtrudeGeometry(aba, { depth: 0.0010, bevelEnabled: true, bevelThickness: 0.0003, bevelSize: 0.0003, bevelSegments: 2, curveSegments: 24 }); e.translate(0, 0, s * 0.0045 - 0.0005); g.add(mesh(e, verde)); }
  // alavanca branca de esvaziar: presa em cima, afastada do corpo embaixo
  const al = new THREE.Shape(); al.moveTo(-0.0165, 0.1060); al.lineTo(-0.0165, 0.0990); al.quadraticCurveTo(-0.0195, 0.0900, -0.0232, 0.0560); al.quadraticCurveTo(-0.0236, 0.0515, -0.0250, 0.0500); al.lineTo(-0.0268, 0.0508); al.quadraticCurveTo(-0.0262, 0.0540, -0.0256, 0.0580); al.quadraticCurveTo(-0.0222, 0.0900, -0.0196, 0.1030); al.quadraticCurveTo(-0.0190, 0.1060, -0.0165, 0.1060);
  const ae = new THREE.ExtrudeGeometry(al, { depth: 0.0074, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0005, bevelSegments: 3, curveSegments: 20 }); ae.translate(0, 0, -0.0037); g.add(mesh(ae, branco));
  const eixo = cil(0.0013, 0.0013, 0.0118, M.metal(), -0.0059, 24); eixo.rotation.x = PI / 2; const ex = grupo(eixo); ex.position.set(-0.0168, 0.1035, 0); g.add(ex);
  g.add(caixa(0.0030, 0.0040, 0.0060, verde, -0.0185, 0.0680, 0, 0.0008));   // botão da válvula, atrás da alavanca
  g.rotation.y = 0.9; return grupo(g);
}
