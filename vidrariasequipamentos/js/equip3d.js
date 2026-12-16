/* =========================================================
   LABQUIM e Estúdio 3D · equipamentos detalhados (metros, tamanho real, frente em +z).
   Desenho genérico, sem marca de fabricante. Recebem peças de modelos3d.js (béquer, tubo de ensaio).
   ========================================================= */
import * as THREE from "three";
import { M, mat, std, grupo, mesh, lathe, cil, caixa, esfera, anel, tubo, fio, perfil, botaoGiro, pes, adesivo, escrito, visorDigital, tecla, leitura, FONTE3D } from "./base3d.js?v=20261216i";

const PI = Math.PI;
const CLARO = 0xf3f4f5, CINZA = 0x6d7278, ESCURO = 0x34383d, GRAFITE = 0x23272c, AZUL = 0x2c62b4, VERM = 0xc5352f;
/* grupo apoiado num plano inclinado: dentro dele, x/y ficam no painel e z sai para fora */
function inclinado(y, z, ang, ...filhos){ const g = grupo(...filhos); g.rotation.x = ang - PI / 2; g.position.set(0, y, z); return g; }
const em = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const grelha = (n, w, passo, m) => grupo(...Array.from({ length: n }, (_, i) => caixa(w, 0.0022, 0.0012, m, 0, (i - (n - 1) / 2) * passo, 0)));
const bloco = (w, h, d, m) => mesh(new THREE.BoxGeometry(w, h, d), m);

/* ---------- balança analítica ---------- */
export function balanca(){
  const g = new THREE.Group(), branco = M.plastico(CLARO), cz = M.plastico(CINZA), L = 0.21;
  // corpo: base escura, carenagem clara e painel inclinado na frente
  g.add(...pes(0.078, 0.135, 0.013, 0.014));
  g.add(perfil([[-0.168, 0.012], [0.166, 0.012], [0.172, 0.02], [0.172, 0.034], [-0.168, 0.034]], L + 0.004, cz, 0.005));
  g.add(perfil([[-0.166, 0.032], [0.17, 0.032], [0.171, 0.044], [0.098, 0.088], [0.088, 0.09], [-0.166, 0.09]], L, branco, 0.006));
  const ang = Math.atan2(0.044, 0.073);
  g.add(inclinado(0.066, 0.1345, ang,
    em(bloco(0.188, 0.070, 0.0016, M.plastico(0xdde1e5)), 0, 0, 0.0003),
    em(caixa(0.130, 0.036, 0.0036, M.plastico(0x9ca3a9), 0, 0, 0, 0.0015), -0.008, 0.0155, 0.0008),
    em(visorDigital(0.116, 0.0275, leitura("0.0000"), { unidade: "g" }), -0.008, 0.0155, 0.0030),
    tecla(0.017, 0.0115, 0xf7f8f8, "MENU", { x: 0.077, y: 0.0165, z: 0.0018, corTexto: "#3b4754" }),
    ...[["⏻", VERM], ["◂", AZUL], ["▴", AZUL], ["▸", AZUL], ["TARA", VERM]].map(([t, c], i) => tecla(0.0195, 0.0115, c, t, { x: -0.062 + i * 0.029, y: -0.0155, z: 0.0018 })),
    ...["LIGA", "CAL", "MODO", "PRINT", "ZERO"].map((t, i) => em(escrito(t, 0.02, 0.0034, { cor: "#5b6570" }), -0.062 + i * 0.029, -0.0262, 0.0006))));
  g.add(em(escrito("Máx 220 g    d = 0,1 mg", 0.07, 0.0052, { cor: "#5b6570" }), 0, 0.0384, 0.1714));
  // plataforma da câmara de pesagem
  const zc = -0.044, W = 0.196, D = 0.212, y0 = 0.089, H = 0.222;
  g.add(caixa(W + 0.006, 0.010, D + 0.006, cz, 0, y0, zc, 0.004), caixa(W - 0.014, 0.0026, D - 0.02, M.escovado(), 0, y0 + 0.0095, zc, 0.001));
  const yp = y0 + 0.012;
  // prato: anel corta-vento, haste e disco de aço com borda dobrada
  g.add(em(lathe([[0.050, 0], [0.0525, 0.0005], [0.0525, 0.0105], [0.0512, 0.0115], [0.0498, 0.0108], [0.0498, 0.0008]], M.metal(), 96), 0, yp, zc));
  g.add(cil(0.006, 0.008, 0.012, M.metal(), yp, 32, 0, zc));
  g.add(em(lathe([[0, 0], [0.0400, 0], [0.0435, 0.0012], [0.0450, 0.0038], [0.0446, 0.0056], [0.0436, 0.0060], [0.0424, 0.0052], [0.0400, 0.0044], [0, 0.0044]], M.metal(), 96), 0, yp + 0.0108, zc));
  // nível de bolha
  g.add(cil(0.0085, 0.0085, 0.003, M.metal(), yp, 36, -0.072, zc + 0.082), cil(0.0066, 0.0066, 0.0012, M.liquido(0xb9d94a, 0.95), yp + 0.0026, 36, -0.072, zc + 0.082), esfera(0.0017, M.plastico(0xf6ffd8), -0.0715, yp + 0.0036, zc + 0.0822, 14));
  // fundo e colunas
  const zb = zc - D / 2 + 0.011;
  g.add(caixa(W, H, 0.020, branco, 0, y0 + 0.008, zb, 0.005));
  [-1, 1].forEach(s => g.add(caixa(0.007, H, 0.024, branco, s * (W / 2 - 0.0035), y0 + 0.008, zb + 0.016, 0.002)));
  // vidros com filete esverdeado nas arestas
  const zf = zc + D / 2 - 0.004, yv = y0 + 0.010, hv = H - 0.006, v = M.lamina(), f = M.fioVidro(), pd = D - 0.034;
  [-1, 1].forEach(s => { const x = s * (W / 2 - 0.003); g.add(em(bloco(0.003, hv, pd, v), x, yv + hv / 2, zf - pd / 2 - 0.004), em(bloco(0.0031, hv, 0.0012, f), x, yv + hv / 2, zf - 0.0045)); });
  g.add(em(bloco(W - 0.002, hv, 0.003, v), 0, yv + hv / 2, zf), ...[-1, 1].map(s => em(bloco(0.0012, hv, 0.0032, f), s * (W / 2 - 0.0014), yv + hv / 2, zf)));
  // tampa: moldura cinza, vidro e trilhos
  const yt = y0 + H + 0.003, e = 0.013;
  g.add(caixa(W + 0.008, 0.011, e, cz, 0, yt, zc + D / 2 - e / 2 + 0.002, 0.004), caixa(W + 0.008, 0.011, 0.036, cz, 0, yt, zc - D / 2 + 0.018, 0.004), ...[-1, 1].map(s => caixa(e, 0.011, D - 0.02, cz, s * ((W + 0.008) / 2 - e / 2), yt, zc, 0.004)));
  g.add(em(bloco(W - 0.016, 0.003, D - 0.044, v), 0, yt + 0.0075, zc + 0.01));
  // puxadores ovais das três portas
  const puxador = () => { const o = esfera(0.016, M.plastico(ESCURO), 0, 0, 0, 36); o.scale.set(0.32, 1.12, 0.6); return o; };
  [-1, 1].forEach(s => { const p = puxador(); p.position.set(s * (W / 2 + 0.002), yv + hv * 0.46, zf - 0.028); g.add(p); });
  const pt = puxador(); pt.rotation.z = PI / 2; pt.position.set(0, yt + 0.011, zc + D / 2 - 0.036); g.add(pt);
  return g;
}

/* escala em volta de um botão */
function escala(d, x, y, z, cor = "#d9dfe4"){
  return em(adesivo(d, d, (g, W) => {
    g.strokeStyle = g.fillStyle = cor; g.lineWidth = W * 0.012; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `700 ${W * 0.085}px ${FONTE3D}`;
    for (let i = 0; i <= 10; i++) {
      const a = PI * (0.75 + 1.5 * i / 10), r = W * 0.35; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * r, W / 2 + Math.sin(a) * r); g.lineTo(W / 2 + Math.cos(a) * r * 1.1, W / 2 + Math.sin(a) * r * 1.1); g.stroke();
      if (i % 2 === 0) g.fillText(i, W / 2 + Math.cos(a) * r * 1.27, W / 2 + Math.sin(a) * r * 1.27);
    }
  }), x, y, z);
}

/* ---------- centrífuga ---------- */
export function centrifuga(){
  const g = grupo(...pes(0.115, 0.135, 0.014, 0.014)), br = M.plastico(CLARO), cz = M.plastico(CINZA), esc = M.plastico(ESCURO);
  g.add(perfil([[-0.175, 0.012], [0.172, 0.012], [0.178, 0.02], [0.178, 0.05], [0.132, 0.165], [0.118, 0.178], [-0.175, 0.178]], 0.30, br, 0.012));
  g.add(caixa(0.304, 0.012, 0.352, cz, 0, 0.010, 0.001, 0.005));
  const tx = (t, w) => escrito(t, w, 0.0052, { cor: "#cfd6dd" });
  g.add(inclinado(0.109, 0.1555, Math.atan2(0.115, 0.046),
    em(bloco(0.262, 0.094, 0.0014, esc), 0, 0, 0.0006),
    em(visorDigital(0.078, 0.032, leitura("4000"), { tipo: "azul", unidade: "rpm" }), -0.076, 0.018, 0.0018), em(visorDigital(0.06, 0.032, "05:00", { tipo: "azul" }), 0.004, 0.018, 0.0018),
    em(tx("VELOCIDADE", 0.05), -0.076, 0.039, 0.0016), em(tx("TEMPO", 0.03), 0.004, 0.039, 0.0016),
    ...["▾", "▴", "▾", "▴"].map((t, i) => tecla(0.018, 0.013, CINZA, t, { x: -0.089 + i * 0.026 + (i > 1 ? 0.028 : 0), y: -0.018, z: 0.0024 })),
    tecla(0.034, 0.016, 0x2b9a4a, "INICIAR", { x: 0.085, y: 0.024, z: 0.0024 }), tecla(0.034, 0.016, VERM, "PARAR", { x: 0.085, y: 0.001, z: 0.0024 }), tecla(0.034, 0.012, CINZA, "ABRIR", { x: 0.085, y: -0.020, z: 0.0024 })));
  // câmara com rotor angular de oito tubos, à vista pela tampa
  g.add(anel(0.112, 0.006, cz, 0.18, 0, -0.035), cil(0.112, 0.112, 0.002, M.escovado(), 0.1775, 64, 0, -0.035));
  const rot = grupo(lathe([[0, 0], [0.07, 0], [0.086, 0.008], [0.06, 0.022], [0.022, 0.026], [0, 0.026]], M.escovado(), 64), cil(0.012, 0.012, 0.014, esc, 0.024, 32), caixa(0.034, 0.005, 0.008, esc, 0, 0.036));
  for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI, t = cil(0.0085, 0.0085, 0.006, M.plastico([0x2f6fd6, 0xe2553a, 0x2b9a4a, 0xf2a33a][i % 4]), 0, 28); t.position.set(Math.cos(a) * 0.062, 0.02, Math.sin(a) * 0.062); t.rotation.set(Math.sin(a) * 0.42, 0, -Math.cos(a) * 0.42); rot.add(t); }
  rot.position.set(0, 0.18, -0.035); g.add(rot);
  const cup = []; for (let i = 0; i <= 18; i++) { const t = i / 18 * PI / 2; cup.push([0.128 * Math.cos(t), 0.052 * Math.sin(t)]); }
  g.add(em(lathe(cup, M.vidroGrosso(), 72), 0, 0.186, -0.035), em(lathe([[0.122, 0], [0.133, 0], [0.135, 0.006], [0.128, 0.011], [0.122, 0.009]], cz, 72), 0, 0.179, -0.035));
  g.add(caixa(0.07, 0.014, 0.02, cz, 0, 0.178, -0.165, 0.005), caixa(0.05, 0.010, 0.018, esc, 0, 0.181, 0.101, 0.004));
  return g;
}

/* ---------- estufa de secagem ---------- */
export function estufa(){
  const g = grupo(...pes(0.22, 0.18, 0.018, 0.03)), c = M.plastico(0xeceff1), cz = M.plastico(0x59616a), W = 0.52, H = 0.60, D = 0.46, F = D / 2;
  g.add(caixa(W, H, D, c, 0, 0.03, 0, 0.012));
  g.add(caixa(W - 0.03, 0.10, 0.014, M.plastico(GRAFITE), 0, 0.052, F, 0.005));
  g.add(em(visorDigital(0.095, 0.038, leitura("105.0"), { tipo: "verm", unidade: "°C" }), -0.14, 0.107, F + 0.0078));
  g.add(...["SET", "▾", "▴"].map((t, i) => tecla(0.02, 0.014, CINZA, t, { x: -0.062 + i * 0.026, y: 0.107, z: F + 0.0084 })), botaoGiro(0.017, 0.016, M.plastico(0xd8dde1), 0.085, 0.108, F + 0.007, VERM));
  g.add(caixa(0.024, 0.034, 0.006, M.plastico(0x2b9a4a), 0.185, 0.086, F + 0.008, 0.002), em(escrito("ESTUFA DE SECAGEM", 0.12, 0.0085, { cor: "#cfd6dd" }), -0.128, 0.072, F + 0.0075), em(escrito("VENTILAÇÃO", 0.04, 0.006, { cor: "#cfd6dd" }), 0.085, 0.078, F + 0.0075));
  // interior com prateleiras visto pela janela
  const yj = 0.395, wj = 0.33, hj = 0.29, zp = F + 0.016;
  const vao = adesivo(wj, hj, (x, a, b) => {
    const r = x.createRadialGradient(a / 2, b * 0.4, 0, a / 2, b / 2, a * 0.75); r.addColorStop(0, "#c9b78e"); r.addColorStop(0.55, "#7f7357"); r.addColorStop(1, "#37332a"); x.fillStyle = r; x.fillRect(0, 0, a, b);
    [0.36, 0.72].forEach(f => { for (let i = 0; i < 30; i++) { x.strokeStyle = "rgba(235,235,230,.55)"; x.lineWidth = 2; x.beginPath(); x.moveTo(i / 29 * a, b * f); x.lineTo(a * 0.12 + i / 29 * a * 0.76, b * (f - 0.07)); x.stroke(); } x.fillStyle = "#e6e7e6"; x.fillRect(0, b * f, a, b * 0.014); });
  }, { brilho: 0.25, rug: 0.6 });
  g.add(caixa(W - 0.03, 0.43, 0.030, c, 0, 0.175, F + 0.001, 0.010), caixa(W - 0.026, 0.434, 0.004, M.borracha(), 0, 0.173, F + 0.0005), caixa(wj + 0.04, hj + 0.04, 0.006, cz, 0, yj - hj / 2 - 0.02, zp, 0.0025), em(vao, 0, yj, zp + 0.0034), em(bloco(wj, hj, 0.003, M.lamina()), 0, yj, zp + 0.0056));
  g.add(cil(0.0075, 0.0075, 0.19, M.metal(), 0.30, 28, 0.222, F + 0.05), ...[0.315, 0.475].map(y => tubo([0.222, y, F + 0.012], [0.222, y, F + 0.05], 0.0055, M.metal())), ...[0.23, 0.54].map(y => cil(0.007, 0.007, 0.045, M.metal(), y, 24, -W / 2 + 0.006, F + 0.012)));
  // chaminé com termômetro
  g.add(cil(0.022, 0.022, 0.018, cz, H + 0.03, 36, 0, -0.02), cil(0.013, 0.013, 0.004, M.borracha(), H + 0.047, 30, 0, -0.02), cil(0.003, 0.003, 0.075, M.vidroGrosso(), H + 0.05, 16, 0, -0.02), cil(0.001, 0.001, 0.045, M.tela(0xd62e2e), H + 0.05, 10, 0, -0.02));
  [-1, 1].forEach(s => { const r = grelha(9, 0.16, 0.011, cz); r.rotation.y = s * PI / 2; r.position.set(s * (W / 2 + 0.0004), 0.12, 0); g.add(r); });
  return g;
}

/* ---------- manta aquecedora ---------- */
export function manta(){
  const g = grupo(...pes(0.06, 0.06, 0.010, 0.010));
  g.add(lathe([[0, 0.008], [0.088, 0.008], [0.094, 0.013], [0.097, 0.03], [0.097, 0.1], [0.094, 0.112], [0.085, 0.118], [0.066, 0.118]], M.plastico(0xdfe4e8), 96));
  for (let i = 0; i < 5; i++) g.add(anel(0.0972, 0.0011, M.plastico(CINZA), 0.085 + i * 0.0045));
  const cav = []; for (let i = 0; i <= 24; i++) { const t = (PI / 2) * i / 24; cav.push([0.066 * Math.cos(t), 0.118 - 0.06 * Math.sin(t)]); }
  const trama = mat("trama", () => {   // tecido trançado da cavidade
    const cv = document.createElement("canvas"); cv.width = cv.height = 128; const x = cv.getContext("2d"); x.fillStyle = "#b7a988"; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? "#cdbf9f" : "#f1e9d6"; x.fillRect(i * 16 + 1, j * 16 + 1, 14, 14); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 3);
    return std({ map: t, roughness: 1, side: THREE.DoubleSide });
  });
  g.add(lathe(cav, trama, 96), anel(0.0665, 0.0026, M.tecido(0xe4d9bf), 0.1185));
  const z = 0.1150;
  g.add(caixa(0.086, 0.066, 0.045, M.plastico(GRAFITE), 0, 0.018, 0.092, 0.007), botaoGiro(0.0145, 0.014, M.plastico(0xe9edf0), -0.014, 0.053, z - 0.0005, VERM), escala(0.056, -0.014, 0.053, z), caixa(0.013, 0.02, 0.005, M.tela(0xd23524), 0.029, 0.046, z - 0.001, 0.002), em(escrito("POTÊNCIA", 0.032, 0.0046, { cor: "#cfd6dd" }), -0.014, 0.0265, z));
  g.add(fio([[0.0, 0.035, -0.095], [0.01, 0.022, -0.115], [0.05, 0.005, -0.125], [0.10, 0.004, -0.10]], 0.0035, M.borracha()));
  return g;
}

/* ---------- agitador magnético com aquecimento ---------- */
export function agitador(bequer){
  const g = grupo(...pes(0.066, 0.085, 0.010, 0.010));
  g.add(perfil([[-0.115, 0.008], [0.120, 0.008], [0.126, 0.014], [0.112, 0.074], [0.104, 0.080], [-0.115, 0.080]], 0.172, M.plastico(CLARO), 0.007));
  g.add(caixa(0.12, 0.006, 0.12, M.plastico(ESCURO), 0, 0.079, -0.02, 0.003), caixa(0.158, 0.010, 0.158, M.porcelana(), 0, 0.085, -0.02, 0.004));
  const circ = adesivo(0.13, 0.13, (x, W) => { x.strokeStyle = "rgba(70,90,110,.45)"; x.lineWidth = W * 0.006; [0.2, 0.34, 0.47].forEach(r => { x.beginPath(); x.arc(W / 2, W / 2, W * r, 0, 2 * PI); x.stroke(); }); });
  circ.rotation.x = -PI / 2; g.add(em(circ, 0, 0.0953, -0.02));
  const P = inclinado(0.044, 0.1195, Math.atan2(0.060, 0.014), em(bloco(0.154, 0.05, 0.0014, M.plastico(GRAFITE)), 0, 0, 0.0006),
    em(visorDigital(0.036, 0.016, leitura("80"), { tipo: "verm", unidade: "°C" }), 0, 0.010, 0.0016), em(escrito("CALOR", 0.026, 0.0038, { cor: "#ffb4a8" }), -0.051, -0.0212, 0.0016), em(escrito("AGITAÇÃO", 0.026, 0.0038, { cor: "#a8d0ff" }), 0.051, -0.0212, 0.0016),
    esfera(0.0022, M.tela(0xff3a26), -0.009, -0.010, 0.002, 14), esfera(0.0022, M.tela(0x35c759), 0.009, -0.010, 0.002, 14));
  [[-0.051, VERM], [0.051, AZUL]].forEach(([x, cor]) => P.add(escala(0.044, x, 0.003, 0.0016), botaoGiro(0.0112, 0.013, M.plastico(0xe9edf0), x, 0.003, 0.0014, cor)));
  g.add(P);
  const b = bequer(); b.position.set(0, 0.0955, -0.02); g.add(b);
  const barra = mesh(new THREE.CapsuleGeometry(0.0038, 0.02, 8, 20), M.plastico(0xffffff)); barra.rotation.set(0, 0.5, PI / 2); barra.position.set(0, 0.1015, -0.02); g.add(barra);
  return g;
}

/* ---------- pHmetro de bancada ---------- */
export function phmetro(bequer){
  const g = grupo(...pes(0.07, 0.065, 0.009, 0.008));
  g.add(perfil([[-0.088, 0.006], [0.088, 0.006], [0.092, 0.012], [0.090, 0.02], [-0.030, 0.072], [-0.044, 0.076], [-0.088, 0.076]], 0.19, M.plastico(CLARO), 0.007));
  g.add(inclinado(0.0468, 0.0305, Math.atan2(0.052, 0.120),
    em(bloco(0.172, 0.112, 0.0014, M.plastico(0xdfe4e9)), 0, 0, 0.0002),
    em(caixa(0.128, 0.052, 0.0026, M.plastico(GRAFITE), 0, 0, 0, 0.001), 0, 0.026, 0.0014),
    em(visorDigital(0.12, 0.045, leitura("7.00"), { unidade: "pH", cima: "25,0 °C    CAL 4 · 7 · 10" }), 0, 0.026, 0.0031),
    ...[["⏻", VERM], ["CAL", AZUL], ["LER", 0x2b9a4a], ["MODO", CINZA], ["▴", CINZA]].map(([t, k], i) => tecla(0.0235, 0.0125, k, t, { x: -0.06 + i * 0.03, y: -0.022, z: 0.0022 })),
    em(escrito("pHMETRO DE BANCADA", 0.07, 0.0052, { cor: "#5b6570" }), 0, -0.041, 0.0011)));
  // haste, braço articulado, eletrodo e béquer
  const xh = 0.118, xe = 0.185, z = -0.035, esc = M.plastico(ESCURO);
  g.add(caixa(0.05, 0.010, 0.07, esc, xh, 0, z, 0.004), cil(0.005, 0.005, 0.29, M.metal(), 0.008, 28, xh, z), cil(0.011, 0.011, 0.026, esc, 0.236, 32, xh, z), tubo([xh, 0.249, z], [xe, 0.249, z], 0.006, esc), caixa(0.026, 0.016, 0.026, esc, xe, 0.241, z, 0.004));
  g.add(cil(0.0058, 0.0058, 0.125, M.vidroGrosso(), 0.045, 32, xe, z), cil(0.0022, 0.0022, 0.12, M.escovado(), 0.047, 16, xe, z), cil(0.0082, 0.0082, 0.072, M.plastico(AZUL), 0.168, 36, xe, z), esfera(0.0056, M.vidroGrosso(), xe, 0.043, z, 28));
  g.add(fio([[xe, 0.255, z], [xe + 0.002, 0.285, z - 0.01], [xe - 0.05, 0.295, z - 0.04], [0.09, 0.16, z - 0.065], [0.06, 0.05, -0.10], [0.05, 0.04, -0.086]], 0.0021, M.borracha()));
  const b = bequer(); b.position.set(xe, 0, z); g.add(b);
  return g;
}

/* ---------- banho-maria ---------- */
export function banhoMaria(tuboEnsaio){
  const g = grupo(...pes(0.15, 0.1, 0.013, 0.014)), inox = M.escovado(), W = 0.37, D = 0.27, H = 0.165, e = 0.013, F = D / 2 + 0.004;
  g.add(caixa(W, 0.062, D, inox, 0, 0.012, 0, 0.006));
  [[W, e, 0, D / 2 - e / 2], [W, e, 0, -D / 2 + e / 2], [e, D, -W / 2 + e / 2, 0], [e, D, W / 2 - e / 2, 0]].forEach(([w, d, x, z]) => g.add(caixa(w, H - 0.06, d, inox, x, 0.072, z, 0.003)));
  g.add(...[[W + 0.01, 0.02, 0, D / 2 - 0.008], [W + 0.01, 0.02, 0, -D / 2 + 0.008], [0.02, D, -W / 2 + 0.008, 0], [0.02, D, W / 2 - 0.008, 0]].map(([w, d, x, z]) => caixa(w, 0.005, d, M.metal(), x, H + 0.012, z, 0.002)));
  g.add(caixa(W - 2 * e, 0.066, D - 2 * e, M.liquido(0x9fd2e6, 0.42), 0, 0.074, 0, 0.001));
  g.add(caixa(W - 0.03, 0.058, 0.016, M.plastico(GRAFITE), 0, 0.02, F - 0.008, 0.005), em(visorDigital(0.074, 0.03, leitura("60.0"), { tipo: "verm", unidade: "°C" }), -0.105, 0.051, F + 0.0006));
  g.add(...["▾", "▴", "SET"].map((t, i) => tecla(0.017, 0.012, CINZA, t, { x: -0.04 + i * 0.022, y: 0.051, z: F + 0.0012 })), escala(0.046, 0.075, 0.05, F + 0.0004), botaoGiro(0.0118, 0.012, M.plastico(0xe9edf0), 0.075, 0.05, F, VERM), caixa(0.018, 0.026, 0.005, M.plastico(0x2b9a4a), 0.142, 0.037, F + 0.001, 0.002));
  // estante furada com tubos
  const y = 0.128; g.add(caixa(0.30, 0.004, 0.07, M.metal(), 0, y, 0, 0.001), ...[-1, 1].map(s => caixa(0.004, 0.056, 0.07, M.metal(), s * 0.148, 0.076, 0, 0.001)));
  for (let i = 0; i < 5; i++) { const x = -0.11 + i * 0.055, t = tuboEnsaio(); t.position.set(x, 0.077, 0); g.add(t, anel(0.0102, 0.0012, M.escovado(), y + 0.0045, x)); }
  return g;
}

/* ---------- microscópio óptico ---------- */
export function microscopio(){
  const g = grupo(...pes(0.065, 0.085, 0.010, 0.008)), br = M.plastico(0xf1f3f4), esc = M.plastico(GRAFITE), met = M.metal(), z0 = 0.032;
  g.add(perfil([[-0.105, 0.006], [0.105, 0.006], [0.112, 0.012], [0.108, 0.026], [0.03, 0.046], [-0.06, 0.05], [-0.105, 0.05]], 0.165, br, 0.009));
  // iluminador, condensador, platina e lâmina
  g.add(cil(0.024, 0.027, 0.013, esc, 0.038, 48, 0, z0), cil(0.0175, 0.0175, 0.002, M.tela(0xfff1c4), 0.051, 40, 0, z0), cil(0.019, 0.019, 0.026, esc, 0.104, 40, 0, z0));
  g.add(caixa(0.146, 0.008, 0.132, esc, 0, 0.134, z0 - 0.002, 0.003), caixa(0.13, 0.0012, 0.05, M.escovado(), 0, 0.1418, z0));
  g.add(em(bloco(0.076, 0.0012, 0.026, M.lamina()), 0, 0.1438, z0), cil(0.006, 0.006, 0.0004, M.liquido(0xb0468c, 0.7), 0.1445, 28, 0, z0), ...[-1, 1].map(s => { const c = caixa(0.03, 0.0018, 0.006, met, s * 0.036, 0.1445, z0 + 0.002); c.rotation.y = s * 0.28; return c; }));
  // braço em curva
  const s = new THREE.Shape(); s.moveTo(-0.100, 0.045); s.lineTo(-0.048, 0.045); s.lineTo(-0.056, 0.16); s.bezierCurveTo(-0.058, 0.225, -0.035, 0.245, 0.002, 0.25); s.lineTo(0.028, 0.252); s.lineTo(0.028, 0.298); s.lineTo(-0.028, 0.298); s.bezierCurveTo(-0.085, 0.292, -0.108, 0.25, -0.106, 0.18); s.closePath();
  const bg = new THREE.ExtrudeGeometry(s, { depth: 0.034, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.006, bevelOffset: -0.005, bevelSegments: 4, curveSegments: 20 }); bg.translate(0, 0, -0.017); bg.rotateY(-PI / 2); g.add(mesh(bg, br));
  // revólver e objetivas com anel de cor (4×, 10×, 40×, 100×)
  g.add(cil(0.03, 0.03, 0.013, esc, 0.24, 48, 0, z0), cil(0.0255, 0.029, 0.009, met, 0.232, 48, 0, z0));
  [[0, 0.050, 0x2f6fd6], [1, 0.026, 0xd33a2c], [2, 0.034, 0xf2c230], [3, 0.052, 0xf6f6f6]].forEach(([i, L, cor]) => {
    const o = grupo(cil(0.0088, 0.0088, 0.012, met, -0.012, 32), cil(0.0075, 0.0088, L - 0.02, met, -(L - 0.008), 32), cil(0.0042, 0.0072, 0.010, met, -L - 0.001, 32), cil(0.0090, 0.0090, 0.0022, M.plastico(cor), -0.0155, 32));
    const a = PI / 2 + i * PI / 2, r = i ? 0.018 : 0; o.position.set(Math.cos(a) * r, 0.234, z0 + Math.sin(a) * r);
    o.rotation.set(i ? -Math.sin(a) * 0.5 : 0, 0, i ? Math.cos(a) * 0.5 : 0); g.add(o);
  });
  // cabeça binocular
  g.add(cil(0.027, 0.027, 0.012, esc, 0.297, 44, 0, 0), caixa(0.072, 0.036, 0.062, br, 0, 0.307, -0.004, 0.012));
  [-1, 1].forEach(k => { const t = grupo(cil(0.0135, 0.0135, 0.05, br, 0, 36), cil(0.0155, 0.0155, 0.026, esc, 0.046, 40), cil(0.0175, 0.0165, 0.007, M.borracha(), 0.071, 40), cil(0.0105, 0.0105, 0.001, M.lamina(), 0.0782, 28)); t.position.set(k * 0.026, 0.325, -0.012); t.rotation.x = -0.82; g.add(t); });
  // foco macro e micrométrico
  [-1, 1].forEach(k => {
    const b = grupo(cil(0.0235, 0.0235, 0.014, esc, 0, 48), cil(0.0135, 0.0135, 0.012, M.plastico(0xb9bfc5), 0.014, 40));
    for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * PI; b.add(tubo([Math.cos(a) * 0.0236, 0.002, Math.sin(a) * 0.0236], [Math.cos(a) * 0.0236, 0.012, Math.sin(a) * 0.0236], 0.0009, esc, 6)); }
    b.rotation.z = -k * PI / 2; b.position.set(k * 0.021, 0.082, -0.076); g.add(b);
  });
  return g;
}

/* ---------- micropipeta ---------- */
export function micropipeta(){
  const c = M.plastico(0xeff1f3), az = M.plastico(AZUL);
  const g = grupo(lathe([[0.0004, 0], [0.0007, 0], [0.0015, 0.018], [0.0034, 0.046], [0.0039, 0.047], [0.0041, 0.056], [0.0033, 0.056], [0.0012, 0.02]], M.plastico(0xf4d35e, 0.72), 40));
  g.add(lathe([[0.0030, 0.052], [0.0034, 0.085], [0.0058, 0.104], [0.0085, 0.118], [0.0095, 0.124]], c, 48));
  const corpo = lathe([[0.0095, 0.122], [0.0112, 0.128], [0.0118, 0.15], [0.0122, 0.2], [0.0135, 0.232], [0.0128, 0.248], [0.0085, 0.252], [0, 0.252]], c, 48); corpo.scale.z = 1.12; g.add(corpo);
  g.add(caixa(0.0145, 0.037, 0.004, M.plastico(GRAFITE), 0, 0.163, 0.0118, 0.0015));
  const n = leitura("100"), alg = n.padStart(3, "0").slice(0, 3).split("");
  g.add(em(adesivo(0.0105, 0.032, (x, W, H) => {
    x.fillStyle = "#f7f7f2"; x.fillRect(0, 0, W, H); x.fillStyle = "#15191e"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `800 ${H * 0.27}px ${FONTE3D}`;
    alg.forEach((d, i) => x.fillText(d, W / 2, H * (0.19 + i * 0.31))); x.strokeStyle = "#b9bdc2"; x.lineWidth = 2; [0.345, 0.655].forEach(f => { x.beginPath(); x.moveTo(0, H * f); x.lineTo(W, H * f); x.stroke(); });
  }), 0, 0.1815, 0.0140), em(escrito("10–100 µL", 0.012, 0.003, { cor: "#2c62b4" }), 0, 0.156, 0.0138));
  g.add(cil(0.0034, 0.0034, 0.024, M.metal(), 0.25, 24), cil(0.0085, 0.0078, 0.011, az, 0.273, 40));
  // ejetor e apoio do dedo
  g.add(caixa(0.0042, 0.1, 0.0034, M.escovado(), 0.0128, 0.115, 0, 0.001), caixa(0.0105, 0.012, 0.011, az, 0.0145, 0.222, 0, 0.003), cil(0.0055, 0.0055, 0.006, M.escovado(), 0.062, 28));
  g.add(fio([[0, 0.243, -0.012], [0, 0.244, -0.022], [0, 0.238, -0.031], [0, 0.228, -0.034]], 0.0032, c));
  return g;
}

/* ---------- capela de exaustão ---------- */
export function capela(bequer, erlenmeyer){
  const c = M.plastico(0xeceff1), cz = M.plastico(0x8b949c), esc = M.plastico(GRAFITE), g = grupo(caixa(1.2, 0.85, 0.72, c, 0, 0, -0.01, 0.01));
  [-1, 1].forEach(s => { const x = s * 0.297, xp = s * 0.067; g.add(caixa(0.575, 0.75, 0.018, c, x, 0.06, 0.352, 0.006), cil(0.006, 0.006, 0.15, M.metal(), 0.62, 24, xp, 0.385), ...[0.64, 0.75].map(y => tubo([xp, y, 0.36], [xp, y, 0.385], 0.005, M.metal()))); });
  g.add(caixa(1.22, 0.035, 0.78, esc, 0, 0.85, 0, 0.008));
  [-1, 1].forEach(s => g.add(caixa(0.075, 1.22, 0.74, c, s * 0.5625, 0.885, 0, 0.008)));
  const fundo = M.plastico(0xf7f8f8);
  g.add(caixa(1.06, 1.22, 0.02, fundo, 0, 0.885, -0.35, 0.002), caixa(1.2, 0.32, 0.74, c, 0, 2.08, 0, 0.012), caixa(1.06, 0.02, 0.7, fundo, 0, 2.062, 0));
  g.add(...[-0.3, 0, 0.3].map(x => em(grelha(7, 0.2, 0.014, cz), x, 1.55, -0.338)), caixa(0.8, 0.018, 0.08, M.tela(0xfff6df), 0, 2.044, 0.1));
  // janela guilhotina com puxador
  g.add(em(bloco(1.04, 0.72, 0.006, M.lamina()), 0, 1.71, 0.335), caixa(1.05, 0.036, 0.03, M.escovado(), 0, 1.33, 0.335, 0.006), tubo([-0.25, 1.348, 0.372], [0.25, 1.348, 0.372], 0.008, M.metal()), ...[-0.22, 0.22].map(x => tubo([x, 1.348, 0.345], [x, 1.348, 0.372], 0.005, M.metal())));
  g.add(caixa(0.34, 0.12, 0.012, esc, 0.4, 2.18, 0.369, 0.004), em(visorDigital(0.09, 0.04, leitura("0.50"), { tipo: "verde", unidade: "m/s" }), 0.295, 2.24, 0.3758), tecla(0.055, 0.028, 0xd39b1d, "LUZ", { x: 0.392, y: 2.24, z: 0.377, alt: 0.004 }), tecla(0.088, 0.028, 0x2b9a4a, "EXAUSTOR", { x: 0.487, y: 2.24, z: 0.377, alt: 0.004 }), em(escrito("CAPELA DE EXAUSTÃO", 0.36, 0.028, { cor: "#44505c" }), -0.3, 2.24, 0.3712));
  [[0xe9c21c, 1.05], [0x2f6fd6, 1.12]].forEach(([k, y]) => { const r = cil(0.014, 0.014, 0.022, M.plastico(k), 0, 28); r.rotation.x = PI / 2; r.position.set(0.5625, y, 0.38); g.add(r); });
  g.add(cil(0.125, 0.125, 0.28, M.escovado(), 2.4, 56, 0, -0.1), anel(0.127, 0.006, M.escovado(), 2.42, 0, -0.1), anel(0.127, 0.006, M.escovado(), 2.6, 0, -0.1));
  const b = bequer(), e = erlenmeyer(); b.position.set(-0.22, 0.885, -0.05); e.position.set(-0.06, 0.885, -0.12); g.add(b, e);
  return g;
}
