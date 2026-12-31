/* Ludo das Ligações Químicas · Universo das Ligações Químicas (#/universo), em 3D, RA e RV.
   Estações do palco 3D comum (palco3d.js): o Tabuleiro Atômico com 4, 5 ou 6 bases, o núcleo (Zona Final) e
   uma peça andando pelo caminho; sobre as bases, as quatro ligações; e a bancada com as vidrarias do LABQUIM.
   Na RV a pessoa fica parada e olha em volta (giroscópio, óculos de papelão ou WebXR): sem deslocamento, sem enjoo. */
import { $, esc } from "./util.js";
import { montarCena, THREE, cor, mat, bola, cil, ligar, rotulo, semente, V } from "./palco3d.js";
import * as TB from "./tabuleiro.js";
import { moleculas } from "./cenas3d.js";

const S = 0.62;                                                          // casas da grade → unidades da cena
const pos = ([lin, col], y = 0) => { const C = TB.GEO.C; return V((col - C + 0.5) * S, y, (lin - C + 0.5) * S); };
const xy = ([x, y], h = 0) => V(x * S, h, y * S);
const hex = s => new THREE.Color(s).getHex();

/* textura de um dado, uma face por número */
function faceDado(n){
  const cv = document.createElement("canvas"); cv.width = cv.height = 128; const g = cv.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#141a33";
  const P = { 1: [[64, 64]], 2: [[34, 34], [94, 94]], 3: [[30, 30], [64, 64], [98, 98]], 4: [[34, 34], [94, 34], [34, 94], [94, 94]], 5: [[32, 32], [96, 32], [64, 64], [32, 96], [96, 96]], 6: [[34, 28], [94, 28], [34, 64], [94, 64], [34, 100], [94, 100]] }[n];
  P.forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 });
}
function peca(c){
  const g = new THREE.Group(), m = mat(hex(TB.INFO[c].cor), 1, 0.1);
  const corpo = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 24), m); corpo.position.y = 0.25; g.add(corpo);
  const cab = bola(0.13, m); cab.position.y = 0.52; g.add(cab); return g;
}
const info = (o, texto) => { o.traverse(x => { x.userData.info = texto; }); return o; };

/* as quatro ligações, pequenas, para pairar sobre as bases */
async function ligacoes(){
  const out = [];
  let dados = null; try { dados = await moleculas(); } catch (e) { /* sem os dados do GeoMol: desenha a água à mão */ }
  const { construirGrupo } = await import("../../geometriamolecular/js/visor3d.js");
  const mol = id => { const L = Array.isArray(dados) ? dados : dados && (dados.moleculas || Object.values(dados)); const m = L && L.find(x => x.id === id); return m ? construirGrupo(m, { pares: false, angulos: false, rotulos: false, dipolo: false, poliedro: "nenhum", estilo: "bolas" }) : null; };
  // simples: H₂, um par compartilhado
  const h2 = new THREE.Group(); const a = bola(0.34, mat(cor("H"))), b = bola(0.34, mat(cor("H"))); a.position.x = -0.37; b.position.x = 0.37; h2.add(a, b); const l = cil(0.09, mat(0xcfd6e6)); ligar(l, a.position, b.position); h2.add(l);
  out.push({ g: h2, rot: "H₂ · simples", txt: "H₂: dois átomos de hidrogênio dividem um par de elétrons. É uma substância simples, formada por um só elemento." });
  // composta: H₂O
  const agua = mol("h2o") || (() => { const g = new THREE.Group(); const o = bola(0.45, mat(cor("O"))); g.add(o); [[-0.6, -0.45], [0.6, -0.45]].forEach(([x, y]) => { const h = bola(0.3, mat(cor("H"))); h.position.set(x, y, 0); g.add(h); const c = cil(0.08, mat(0xcfd6e6)); ligar(c, o.position, h.position); g.add(c); }); return g; })();
  agua.scale.setScalar(0.62); out.push({ g: agua, rot: "H₂O · composta", txt: "H₂O: o oxigênio divide um par com cada hidrogênio e puxa os elétrons para si. A molécula é angular e polar." });
  // iônica: NaCl
  const nacl = new THREE.Group(); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) { const e = (i + j + k) % 2 === 0, m = bola(e ? 0.22 : 0.32, mat(e ? 0xab5cf2 : 0x1ff01f)); m.position.set((i - 0.5) * 0.66, (j - 0.5) * 0.66, (k - 0.5) * 0.66); nacl.add(m); }
  out.push({ g: nacl, rot: "NaCl · iônica", txt: "NaCl: o sódio passa um elétron ao cloro. Os íons Na⁺ (roxo) e Cl⁻ (verde) se atraem e formam um retículo, sem moléculas." });
  // metálica: Cu
  const cu = new THREE.Group(), els = [], r = semente(3); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) { const m = bola(0.2, mat(cor("Cu"))); m.position.set((i - 1) * 0.5, (j - 0.5) * 0.5, (k - 0.5) * 0.5); cu.add(m); }
  for (let i = 0; i < 14; i++) { const e = bola(0.06, mat(0xff2f8e, 1, 0.55)); e.position.set((r() * 2 - 1) * 0.75, (r() * 2 - 1) * 0.5, (r() * 2 - 1) * 0.5); cu.add(e); els.push({ e, v: V(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(0.5) }); }
  cu.userData.mover = dt => els.forEach(({ e, v }) => { e.position.addScaledVector(v, dt); ["x", "y", "z"].forEach((k, n) => { const L = n ? 0.5 : 0.75; if (Math.abs(e.position[k]) > L) { v[k] *= -1; e.position[k] = Math.sign(e.position[k]) * L; } }); });
  out.push({ g: cu, rot: "Cu · metálica", txt: "Cobre: cátions Cu⁺ em camadas e elétrons livres (rosa) andando entre eles, o mar de elétrons. Por isso o metal conduz corrente." });
  return out;
}

/* ---------- o Tabuleiro Atômico em 3D ---------- */
export async function cTabuleiro(P, { n = 4, galeria = false } = {}){
  const G = TB.usarTabuleiro(n), mundo = new THREE.Group(); P.add(mundo);
  const chao = new THREE.Mesh(new THREE.CylinderGeometry(TB.GEO.tam * S * 0.56, TB.GEO.tam * S * 0.58, 0.18, 72), mat(0x1b2450)); chao.position.y = -0.14; mundo.add(info(chao, `Tabuleiro Atômico de ${n} bases: cada base tem um orbital, com 13 casas por base e 4 Casas de Questão. Toque numa casa, numa peça ou no núcleo.`));
  const geoCasa = new THREE.CylinderGeometry(0.26, 0.26, 0.08, 28);
  for (let i = 0; i < G.N; i++) {
    const dono = TB.DONO_BRACO(i), cq = G.cq[i], saida = Object.entries(G.saida).find(([, s]) => s === i), I = TB.INFO[cq || dono];
    const m = new THREE.Mesh(geoCasa, mat(hex(cq ? I.cor : I.clara), 1, cq ? 0.25 : 0)); m.position.copy(pos(G.percurso[i])); mundo.add(m);
    if (cq) { const q = rotulo("?", { h: 0.34, fundo: I.escura }); q.position.copy(pos(G.percurso[i], 0.36)); mundo.add(q); info(m, `Casa de Questão da base ${I.nome.toLowerCase()}. Quem para aqui tira uma carta: acertar faz avançar.`); }
    else info(m, `Casa ${i + 1} do caminho, no orbital da base ${TB.INFO[dono].nome.toLowerCase()}.`);
    if (saida) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.035, 8, 40), mat(0xf2c200, 1, 0.3)); c.rotation.x = Math.PI / 2; c.position.copy(pos(G.percurso[i], 0.07)); mundo.add(c); info(c, `Coroa da saída da base ${TB.INFO[saida[0]].nome.toLowerCase()}: aqui a peça não pode ser capturada.`); info(m, c.userData.info); }
  }
  G.bases.forEach((c, j) => {
    const I = TB.INFO[c];
    G.as[c].forEach((g, k) => { const m = new THREE.Mesh(geoCasa, mat(hex(I.cor), 1, 0.1)); m.position.copy(pos(g)); m.scale.set(0.9, 1, 0.9); mundo.add(m); info(m, `Área de Segurança da base ${I.nome.toLowerCase()}, casa ${k + 1} de 5: só as peças desta cor entram.`); });
    const [bx, by] = G.bq[c], base = new THREE.Mesh(new THREE.CylinderGeometry(G.RB * S * 0.86, G.RB * S * 0.9, 0.12, 48), mat(hex(I.cor), 0.92)); base.position.copy(xy([bx, by], -0.02)); mundo.add(base);
    info(base, `Base Química ${I.nome.toLowerCase()} (${I.forma}): as quatro peças saem daqui com 1 ou 6 no dado.`);
    for (let k = 0; k < 4; k++) { const p = peca(c); p.position.copy(pos(TB.vagaBase(c, k), 0.05)); mundo.add(info(p, base.userData.info)); }
  });
  /* o núcleo é a Zona Final: prótons e nêutrons, e elétrons em órbita */
  const nuc = new THREE.Group(), rr = semente(11); mundo.add(nuc);
  for (let i = 0; i < 26; i++) { const v = V(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize().multiplyScalar(Math.cbrt(rr()) * 0.46); const b = bola(0.16, mat(i % 2 ? 0xe0463c : 0x9aa4bc, 1, 0.15)); b.position.copy(v); nuc.add(b); }
  nuc.position.y = 0.75; info(nuc, "O núcleo é a Zona Final: a peça que chega aqui completa a volta. Quem leva todas as quatro peças ao núcleo vence.");
  const orb = [0, 1, 2].map(k => { const pl = new THREE.Group(); pl.rotation.set(1.2 + k * 0.5, k * 1.1, 0); pl.position.y = 0.75; const R = 0.95 + k * 0.32; const t = new THREE.Mesh(new THREE.TorusGeometry(R, 0.012, 6, 96), new THREE.MeshBasicMaterial({ color: 0x9aa6c8, transparent: true, opacity: 0.5 })); pl.add(t); const e = bola(0.07, mat(0xff2f8e, 1, 0.6)); pl.add(e); mundo.add(pl); t.userData.decorativo = true; return { e, R, w: 1.4 - k * 0.3 }; });
  /* o dado e a peça que anda */
  const mats = [1, 6, 2, 5, 3, 4].map(faceDado), dado = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), mats); dado.position.set(0, 0.32, 0); mundo.add(info(dado, "O dado: saia da base com 1 ou 6; o 6 dá outro lance."));
  const quem = G.bases[0], andante = peca(quem); andante.scale.setScalar(1.15); mundo.add(info(andante, "Esta peça percorre o caminho da sua base até o núcleo."));
  const caminho = []; for (let rel = 0; rel < TB.ZF; rel++) caminho.push(TB.casaDe(quem, rel)); caminho.push(TB.vagaZF(quem, 0));
  /* as ligações pairando sobre as bases (só no Universo) */
  const flut = [];
  if (galeria) {
    const L = await ligacoes();
    L.forEach((x, j) => { const c = G.bases[j % G.bases.length], [bx, by] = G.bq[c], g = new THREE.Group(); g.add(x.g); g.position.copy(xy([bx, by], 1.55)); mundo.add(info(g, x.txt)); const r = rotulo(x.rot, { h: 0.3 }); r.position.copy(xy([bx, by], 2.45)); mundo.add(info(r, x.txt)); flut.push({ g, x, y0: g.position.y, f: j * 1.7 }); });
  }
  let ultimaCQ = -1, tocado = "";
  P.aoTocar(o => { tocado = o && o.userData.info || ""; if (tocado) P.legenda(tocado); });
  const base0 = TB.INFO[quem].nome.toLowerCase(), passos = caminho.length;
  return {
    raio: TB.GEO.tam * S * (galeria ? 0.5 : 0.42), largo: true, alt: `Tabuleiro Atômico com ${n} bases em 3D: ${G.N} casas no caminho, 4 Casas de Questão por base, coroas nas saídas, Áreas de Segurança e o núcleo no centro como Zona Final${galeria ? "; sobre as bases pairam as ligações simples (H₂), composta (H₂O), iônica (NaCl) e metálica (cobre)" : ""}. Toque em qualquer parte para saber o que é.`,
    legenda: galeria ? "O Universo das Ligações Químicas: o Tabuleiro Atômico e, sobre as bases, as quatro ligações. Toque numa casa, numa peça ou numa ligação." : `Tabuleiro Atômico com ${n} bases. Toque numa casa para saber o que ela é.`,
    passo(dt, t){
      mundo.rotation.set(0.5, P.calmo ? -0.5 : -0.5 + t * 0.06, 0, "XYZ");
      nuc.rotation.y = t * 0.5; orb.forEach((o, k) => { const a = t * o.w + k; o.e.position.set(o.R * Math.cos(a), o.R * Math.sin(a), 0); });
      dado.rotation.set(t * 1.3, t * 0.9, t * 0.4);
      flut.forEach(f => { f.g.position.y = f.y0 + Math.sin(t * 1.2 + f.f) * 0.12; f.g.rotation.y = t * 0.5; if (f.x.g.userData.mover) f.x.g.userData.mover(dt); });
      const k = P.calmo ? passos - 1 : (t * 1.6) % (passos + 3), i = Math.min(passos - 1, Math.floor(k)), fr = Math.min(1, k - Math.floor(k)), a = pos(caminho[i]), b = pos(caminho[Math.min(passos - 1, i + 1)]);
      andante.position.lerpVectors(a, b, i >= passos - 1 ? 0 : fr).setY(0.05 + (i >= passos - 1 ? 0 : Math.sin(fr * Math.PI) * 0.35));
      const abs = i <= TB.ULTIMA ? TB.absoluta(quem, i) : -1;
      if (!tocado && abs !== ultimaCQ) { ultimaCQ = abs; P.legenda(abs >= 0 && G.cq[abs] ? `A peça ${base0} parou numa Casa de Questão: hora de tirar uma carta. Acertou? Avança.` : i > TB.ULTIMA && i < TB.ZF ? `A peça ${base0} entrou na sua Área de Segurança: ali ninguém a captura.` : i >= passos - 1 ? `A peça ${base0} chegou ao núcleo, a Zona Final.` : this.legenda); }
    }
  };
}

/* ---------- a bancada com as vidrarias do LABQUIM ---------- */
export async function cBancada(P){
  const M3 = await import("../../vidrariasequipamentos/js/modelos3d.js?v=20261220a"), mundo = new THREE.Group(); P.add(mundo);
  const mesa = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.24, 3.2), mat(0xd9dde6)); mesa.position.y = -0.12; mundo.add(info(mesa, "A bancada do laboratório. Toque numa vidraria para saber para que ela serve."));
  const K = 14, itens = [["bequer", -2.6, "Béquer: com água e sal de cozinha. O NaCl se dissolve: a água separa os íons Na⁺ e Cl⁻, que ficam soltos e conduzem corrente."],
    ["erlenmeyer", -0.9, "Erlenmeyer: bom para agitar soluções sem derramar. Ligação iônica ou covalente? Teste a condutividade da solução."],
    ["balao-volumetrico", 0.7, "Balão volumétrico: prepara soluções com volume exato, como a de sulfato de cobre usada nos testes."],
    ["proveta", 2.1, "Proveta: mede volumes de líquidos, como a água para dissolver o sal."],
    ["tubo-ensaio", 3.1, "Tubo de ensaio: para testes de solubilidade com pequenas quantidades."]];
  let falhou = 0;
  for (const [id, x, txt] of itens) {
    try { const g = M3.assentar(M3.peca(id), id); g.scale.setScalar(K); g.position.set(x, 0, 0); mundo.add(info(g, txt)); }
    catch (e) { falhou++; }
  }
  /* íons dentro do béquer, saindo do cristal */
  const ions = [], rr = semente(17);
  for (let i = 0; i < 18; i++) { const na = i % 2 === 0, b = bola(na ? 0.09 : 0.13, mat(na ? 0xab5cf2 : 0x1ff01f, 1, 0.2)); const p0 = V(-2.6 + (rr() - 0.5) * 0.2, 0.2 + rr() * 0.1, (rr() - 0.5) * 0.2), p1 = V(-2.6 + (rr() - 0.5) * 0.9, 0.25 + rr() * 0.75, (rr() - 0.5) * 0.9); b.position.copy(p0); mundo.add(info(b, na ? "Íon sódio, Na⁺, solto na água." : "Íon cloreto, Cl⁻, solto na água.")); ions.push({ b, p0, p1, f: rr() * 6 }); }
  const nome = rotulo("Bancada do LABQUIM", { h: 0.38 }); nome.position.set(0, 2.6, -1); mundo.add(nome);
  P.aoTocar(o => { const x = o && o.userData.info; if (x) P.legenda(x); });
  let sol = 0;
  return {
    raio: 4.4, fim: 6, largo: true,
    alt: "Bancada com as vidrarias do LABQUIM: béquer com sal se dissolvendo, erlenmeyer, balão volumétrico, proveta e tubo de ensaio. Toque numa vidraria para saber para que ela serve.",
    legenda: falhou ? "Bancada do LABQUIM: algumas vidrarias não carregaram neste aparelho." : "Bancada do LABQUIM: toque numa vidraria. No béquer, o sal de cozinha se dissolve e os íons ficam soltos na água.",
    passo(dt, t){
      sol = P.calmo ? 1 : Math.min(1, (t % 12) / 6);
      ions.forEach(({ b, p0, p1, f }) => { b.position.lerpVectors(p0, p1, sol); b.position.y += Math.sin(t * 2 + f) * 0.03 * sol; b.position.x += Math.cos(t * 1.7 + f) * 0.03 * sol; });
      mundo.rotation.y = P.calmo ? 0 : Math.sin(t * 0.15) * 0.25;
    }
  };
}

export async function montar(el){
  el.innerHTML = `<section class="pagina"><h1>Universo das Ligações Químicas</h1>
    <p class="lead">Entre no Tabuleiro Atômico em 3D. O núcleo no centro é a Zona Final, as Casas de Questão têm um “?” e, sobre as bases, flutuam as ligações simples, composta, iônica e metálica. Toque em <b>RV</b> para olhar em volta com o celular, com ou sem óculos de papelão, ou em <b>RA</b> para pôr o tabuleiro sobre a mesa.</p>
    <div id="unPalco"></div>
    <div class="cartao mini"><p><b>Conforto na Realidade Virtual.</b> Você fica parado e só gira a cabeça: nada anda sozinho em sua direção. Use sentado, faça pausas e saia a qualquer momento pelo botão ✕ Sair. Nada aqui é obrigatório em RV: tudo funciona também na tela.</p>
      <p>Veja também: <a href="#/moleculas">Moléculas em 3D</a> · <a href="#/cartoesra">Cartões de RA</a> · <a href="#/jogar">Jogar</a></p></div></section>`;
  const cena = montarCena($("#unPalco", el), { titulo: "Universo das Ligações Químicas", itens: [
    { rot: "🌌 Universo", f: cTabuleiro, a: { n: 4, galeria: true } },
    { rot: "Tabuleiro de 5 bases", f: cTabuleiro, a: { n: 5 } },
    { rot: "Tabuleiro de 6 bases", f: cTabuleiro, a: { n: 6 } },
    { rot: "🧪 Bancada do LABQUIM", f: cBancada }
  ] });
  return { desmontar(){ cena.destruir(); } };
}
