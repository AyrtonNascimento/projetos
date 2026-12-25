/* =========================================================
   Farm Atômico · animações interativas do Laboratório da Aura
   Cada animação tem passos com legenda (lida por leitores de tela), controles por teclado
   e funciona parada quando "sem animações"/modo calmo estão ligados.
   ========================================================= */
import { $, $$, esc, semMovimento } from "./util.js";

const COR = { aura: "#4ecca3", p: "#ff6b6b", n: "#9aa7b4", e: "#7cc7ff", ouro: "#f6c945", txt: "#dffaf0", fraco: "#1c4a3b" };
const tx = (x, y, s, o = {}) => `<text x="${x}" y="${y}" fill="${o.cor || COR.txt}" font-size="${o.tam || 13}" text-anchor="${o.ancora || "middle"}" font-weight="${o.peso || 700}" font-family="Roboto,Segoe UI,sans-serif">${s}</text>`;
const bola = (x, y, r, cor, txt = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor}" stroke="#000" stroke-opacity=".35"/>${txt ? tx(x, y + r * 0.38, txt, { tam: r * 1.1, cor: "#fff", peso: 900 }) : ""}`;
const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
const suave = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
/* gerador pseudoaleatório com semente (a mesma imagem toda vez) */
const rng = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

/* ---------- moldura comum: palco, legenda, passos e reprodução ---------- */
function cena(el, { titulo, vb = "0 0 400 240", passos, quadro, controles = "", ligar, continuo = false }){
  const sm = semMovimento();
  el.innerHTML = `<div class="palco" role="group" aria-label="${esc(titulo)}">
    <svg viewBox="${vb}" role="img" aria-labelledby="anLeg"></svg>
    <p class="legenda-anim" id="anLeg" aria-live="polite"></p>
    <div class="ctrl">
      <button type="button" class="btn peq" data-a="ant" aria-label="Passo anterior">⏮</button>
      <button type="button" class="btn peq" data-a="play">${sm ? "▶ Reproduzir passos" : "⏸ Pausar"}</button>
      <button type="button" class="btn peq" data-a="prox" aria-label="Próximo passo">⏭</button>
      <span class="dica" data-passo style="align-self:center"></span>${controles}
    </div></div>`;
  const svg = $("svg", el), leg = $("#anLeg", el), info = $("[data-passo]", el), bPlay = $('[data-a="play"]', el);
  const S = { i: 0, t0: performance.now(), auto: !sm, raf: 0, timer: 0, extra: {} };
  const dur = () => (passos[S.i].dur || 4500) * ((window.GEPTEC_A11Y && GEPTEC_A11Y.fatorTempo) ? GEPTEC_A11Y.fatorTempo() : 1);
  const desenhaPasso = () => {
    leg.innerHTML = `<b>${S.i + 1}/${passos.length}.</b> ${passos[S.i].leg}`;
    info.textContent = `Passo ${S.i + 1} de ${passos.length}`;
    S.t0 = performance.now();
    if (sm || !continuo) svg.innerHTML = quadro(S.i, sm ? 1 : 0, S, 0);
  };
  const ir = i => { S.i = (i + passos.length) % passos.length; desenhaPasso(); agendar(); };
  const agendar = () => { clearTimeout(S.timer); if (S.auto) S.timer = setTimeout(() => ir(S.i + 1), dur()); };
  const laco = agora => {
    const t = (agora - S.t0) / 1000;
    svg.innerHTML = quadro(S.i, Math.min(1, t / 1.6), S, t);
    S.raf = requestAnimationFrame(laco);
  };
  el.querySelector('[data-a="ant"]').onclick = () => ir(S.i - 1);
  el.querySelector('[data-a="prox"]').onclick = () => ir(S.i + 1);
  bPlay.onclick = () => { S.auto = !S.auto; bPlay.textContent = S.auto ? "⏸ Pausar" : "▶ Reproduzir"; agendar(); };
  if (!S.auto) bPlay.textContent = "▶ Reproduzir";
  const api = { S, svg, redesenhar: () => { if (sm || !continuo) svg.innerHTML = quadro(S.i, 1, S, 99); }, ir, legenda: h => { leg.innerHTML = h; } };
  if (ligar) ligar(el, api);
  desenhaPasso(); agendar();
  if (!sm) S.raf = requestAnimationFrame(laco);
  return () => { cancelAnimationFrame(S.raf); clearTimeout(S.timer); };
}

/* ---------- 1. Atomismo: dividir até o indivisível ---------- */
function divisao(el){
  const n = [1, 2, 4, 8, 16];
  return cena(el, { titulo: "Animação: dividindo a matéria até o átomo",
    passos: [
      { leg: "Imagine um pedaço de ouro. Será que podemos dividi-lo para sempre?" },
      { leg: "Cortamos ao meio: cada metade ainda é ouro." },
      { leg: "Cortamos de novo: pedaços menores, mas ainda ouro." },
      { leg: "E de novo… cada vez menores." },
      { leg: "Para Leucipo e Demócrito, chegaríamos a uma partícula que não pode mais ser dividida: o <b>átomo</b> (“a-tomos” = indivisível)." }
    ],
    quadro: (i, t) => {
      const k = n[i], tam = 160, g = lerp(0, i === 4 ? 6 : 4, suave(t)), lado = (tam - g * (k - 1)) / k;
      let s = "";
      for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) {
        const x = 120 + a * (lado + g), y = 30 + b * (lado + g);
        s += i === 4 ? `<circle cx="${x + lado / 2}" cy="${y + lado / 2}" r="${lado / 2.2}" fill="${COR.ouro}"/>` : `<rect x="${x}" y="${y}" width="${lado}" height="${lado}" rx="${Math.min(4, lado / 4)}" fill="${COR.ouro}"/>`;
      }
      return s + tx(200, 222, i === 4 ? "átomo: o limite da divisão (ideia filosófica)" : `${k * k} ${k * k === 1 ? "pedaço" : "pedaços"} de ouro`);
    }, continuo: true });
}

/* ---------- 2. Dalton: esferas maciças e rearranjo ---------- */
function dalton(el){
  return cena(el, { titulo: "Animação: o modelo de Dalton",
    passos: [
      { leg: "Para Dalton, o átomo é uma <b>esfera maciça e indivisível</b>, como uma bola de bilhar." },
      { leg: "Átomos do <b>mesmo elemento</b> são iguais entre si; de elementos diferentes, são diferentes (aqui: hidrogênio e oxigênio)." },
      { leg: "Numa reação, os átomos se <b>separam e se rearranjam</b>: 2 H₂ + O₂ → 2 H₂O." },
      { leg: "Antes e depois há os mesmos 4 H e 2 O: nenhum átomo foi criado ou destruído. Isso explica a <b>conservação da massa</b>." }
    ],
    quadro: (i, t) => {
      const H = (x, y) => `<circle cx="${x}" cy="${y}" r="12" fill="#e8f4ff"/><circle cx="${x - 4}" cy="${y - 4}" r="4" fill="#fff" opacity=".8"/>`;
      const O = (x, y) => `<circle cx="${x}" cy="${y}" r="20" fill="#ff6b6b"/><circle cx="${x - 7}" cy="${y - 7}" r="6" fill="#fff" opacity=".45"/>`;
      if (i === 0) return `<circle cx="200" cy="110" r="70" fill="url(#gD)"/><defs><radialGradient id="gD" cx=".35" cy=".35"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#9fd8ff"/><stop offset="1" stop-color="#1b4f8a"/></radialGradient></defs>` + tx(200, 210, "esfera maciça · sem partes · sem cargas");
      if (i === 1) return [60, 110, 160].map(x => H(x, 90)).join("") + [250, 310, 370].map(x => O(x - 10, 90)).join("") + tx(110, 150, "hidrogênio: todos iguais") + tx(300, 150, "oxigênio: todos iguais");
      const p = i === 2 ? suave(t) : 1;
      const ini = [[60, 70], [86, 70], [60, 150], [86, 150]], fim = [[250, 60], [306, 60], [250, 160], [306, 160]];
      const oi = [[150, 80], [150, 150]], of = [[278, 76], [278, 176]];
      let s = ini.map((a, k) => H(lerp(a[0], fim[k][0], p), lerp(a[1], fim[k][1], p))).join("");
      s += oi.map((a, k) => O(lerp(a[0] + (k ? 0 : 0), of[k][0], p), lerp(a[1], of[k][1], p))).join("");
      s += tx(105, 225, "2 H₂ + O₂") + tx(200, 120, "→", { tam: 26 }) + tx(280, 225, "2 H₂O");
      if (i === 3) s += tx(200, 20, "4 H + 2 O antes  =  4 H + 2 O depois", { cor: COR.aura });
      return s;
    }, continuo: true });
}

/* ---------- 3. Thomson: pudim de passas e íons ---------- */
function thomson(el){
  const base = [[170, 80], [230, 80], [150, 125], [250, 125], [180, 165], [222, 165]];
  return cena(el, { titulo: "Animação: o modelo de Thomson",
    passos: [
      { leg: "Thomson imaginou o átomo como uma <b>esfera de carga positiva</b> com os <b>elétrons</b> (negativos) espalhados, como passas num pudim." },
      { leg: "Aqui há 6 cargas positivas e 6 elétrons: as cargas se compensam e o átomo é <b>neutro</b>." },
      { leg: "Se o átomo <b>perde um elétron</b>, sobra mais carga positiva: vira um <b>cátion</b> (+1)." },
      { leg: "Se o átomo <b>ganha um elétron</b>, fica com carga negativa em excesso: vira um <b>ânion</b> (−1)." }
    ],
    quadro: (i, t, S, seg) => {
      let s = `<defs><radialGradient id="gT" cx=".4" cy=".35"><stop offset="0" stop-color="#ffd3b0"/><stop offset="1" stop-color="#c9764a"/></radialGradient></defs>
        <circle cx="200" cy="122" r="92" fill="url(#gT)" opacity=".92"/>`;
      [[160, 105], [240, 105], [200, 75], [200, 150], [130, 150], [270, 150]].forEach(([x, y]) => { s += tx(x, y + 6, "+", { tam: 20, cor: "#7a2d0c", peso: 900 }); });
      const e = (x, y) => bola(x, y, 10, COR.e, "−");
      const tr = k => semMovimento() ? 0 : Math.sin(seg * 3 + k) * 1.5;
      base.forEach(([x, y], k) => {
        if (i === 2 && k === 5) { const p = suave(t); s += e(lerp(x, 370, p), lerp(y, 40, p)); }
        else s += e(x + tr(k), y + tr(k + 2));
      });
      if (i === 3) { const p = suave(t); s += e(lerp(370, 200, p), lerp(220, 118, p)); }
      const rot = ["6 (+) e 6 (−)", "neutro: 6 (+) = 6 (−)", "cátion: 6 (+) e 5 (−) → carga +1", "ânion: 6 (+) e 7 (−) → carga −1"][i];
      return s + tx(200, 232, rot);
    }, continuo: true });
}

/* ---------- 4. Rutherford: núcleo, eletrosfera e o problema clássico ---------- */
function rutherford(el){
  return cena(el, { titulo: "Animação: o modelo de Rutherford",
    passos: [
      { leg: "Rutherford: um <b>núcleo</b> pequeno, denso e <b>positivo</b> no centro, e os <b>elétrons</b> girando ao redor, na eletrosfera.", dur: 5500 },
      { leg: "O desenho exagera o núcleo. Na escala real, se o átomo fosse um estádio de futebol, o núcleo seria uma <b>formiga</b> no meio do campo: o átomo é quase todo <b>vazio</b>.", dur: 6000 },
      { leg: "O problema: pela física clássica, o elétron em movimento perderia energia e cairia em espiral no núcleo. Mas os átomos são estáveis! Bohr resolveu isso.", dur: 6000 }
    ],
    quadro: (i, t, S, seg) => {
      const w = semMovimento() ? 0.6 : seg;
      if (i === 1) {
        return `<circle cx="200" cy="118" r="100" fill="none" stroke="${COR.e}" stroke-dasharray="4 5" opacity=".6"/><circle cx="200" cy="118" r="1.6" fill="${COR.p}"/>
          ${tx(200, 108, "núcleo (quase invisível!)", { tam: 11, cor: COR.p })}${tx(200, 236, "tamanho do átomo ≈ 10.000 a 100.000 × o do núcleo")}`;
      }
      let s = bola(200, 118, 14, COR.p, "+");
      [[95, 40, 0], [70, 60, 60], [60, 85, 120]].forEach(([a, b, r], k) => {
        s += `<ellipse cx="200" cy="118" rx="${a + 20}" ry="${b}" fill="none" stroke="${COR.fraco}" stroke-width="2" transform="rotate(${r} 200 118)"/>`;
        let ang = w * (1.4 + k * 0.4) + k * 2, raio = 1;
        if (i === 2) raio = k === 0 ? Math.max(0.12, 1 - (seg % 4) / 3.5) : 1;
        const x = Math.cos(ang) * (a + 20) * raio, y = Math.sin(ang) * b * raio, rr = r * Math.PI / 180;
        s += bola(200 + x * Math.cos(rr) - y * Math.sin(rr), 118 + x * Math.sin(rr) + y * Math.cos(rr), 7, COR.e, "−");
      });
      return s + tx(200, 236, i === 2 ? "física clássica: o elétron espiralaria até o núcleo" : "núcleo (+) e eletrosfera (−)");
    }, continuo: true });
}

/* ---------- 5. Bohr: níveis, absorção e emissão ---------- */
function bohr(el){
  const R = [34, 58, 82, 106];
  const NOMES = ["K (n=1)", "L (n=2)", "M (n=3)", "N (n=4)"];
  const P = [
    { de: 0, para: 0, leg: "No modelo de Bohr, o elétron só pode ficar em <b>níveis de energia</b> definidos (camadas K, L, M, N…). Ali ele não perde energia." },
    { de: 0, para: 2, abs: true, leg: "Ao <b>absorver</b> energia (calor, eletricidade, luz), o elétron <b>salta</b> para um nível mais externo: estado excitado." },
    { de: 2, para: 1, emite: "#ff3b30", nm: "656 nm, vermelho", leg: "Ao <b>voltar</b> para um nível mais interno, ele <b>emite</b> a energia como luz. No hidrogênio, de M para L: luz <b>vermelha</b>." },
    { de: 0, para: 3, abs: true, leg: "Com mais energia, o elétron pode saltar ainda mais longe, até o nível N." },
    { de: 3, para: 1, emite: "#22c3e6", nm: "486 nm, azul-esverdeado", leg: "De N para L a diferença de energia é maior: a luz é <b>azul-esverdeada</b>. Cada salto tem uma cor própria, por isso os espectros têm linhas." }
  ];
  return cena(el, { titulo: "Animação: níveis de energia de Bohr",
    passos: P.map(p => ({ leg: p.leg, dur: 5200 })),
    quadro: (i, t, S, seg) => {
      const p = P[i], cx = 130, cy = 120;
      let s = bola(cx, cy, 10, COR.p, "+");
      R.forEach((r, k) => { s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${k === p.para ? COR.aura : COR.fraco}" stroke-width="2"/>` + tx(cx + r + 2, cy - 4 - k * 2, ["K", "L", "M", "N"][k], { tam: 11, ancora: "start", cor: "#86b5a3" }); });
      const q = suave(t), r = lerp(R[p.de], R[p.para], q), ang = semMovimento() ? -0.8 : seg * 1.6;
      s += bola(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, 7, COR.e, "−");
      // diagrama de energia
      const ny = k => 200 - k * 44;
      R.forEach((_, k) => { s += `<line x1="250" x2="350" y1="${ny(k)}" y2="${ny(k)}" stroke="${COR.fraco}" stroke-width="3"/>` + tx(356, ny(k) + 4, NOMES[k], { tam: 10, ancora: "start", cor: "#86b5a3" }); });
      if (p.de !== p.para) {
        const y1 = ny(p.de), y2 = ny(p.para);
        s += `<line x1="300" x2="300" y1="${y1}" y2="${lerp(y1, y2, q)}" stroke="${p.abs ? COR.ouro : p.emite}" stroke-width="4" marker-end="url(#seta)"/>
          <defs><marker id="seta" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="${p.abs ? COR.ouro : p.emite}"/></marker></defs>`;
        s += tx(300, 24, p.abs ? "⚡ absorve energia" : "💡 emite luz (fóton)", { cor: p.abs ? COR.ouro : p.emite });
        if (p.emite && q > 0.3) {
          let d = "M 180 " + (cy - 60);
          for (let x = 0; x <= 60; x += 2) d += ` L ${180 + x} ${cy - 60 + Math.sin(x / 4 - seg * 8) * 6}`;
          s += `<path d="${d}" fill="none" stroke="${p.emite}" stroke-width="3"/>` + tx(212, cy - 74, p.nm, { tam: 10, cor: p.emite });
        }
      }
      return s;
    }, continuo: true });
}

/* ---------- 6. Modelo atual: da órbita ao orbital ---------- */
function orbital(el){
  const pts = (n, f, seed) => { const r = rng(seed); const a = []; while (a.length < n) { const x = r() * 2 - 1, y = r() * 2 - 1; if (r() < f(x, y)) a.push([x, y]); } return a; };
  const S1 = pts(700, (x, y) => Math.exp(-3.2 * Math.hypot(x, y)), 7);
  const P1 = pts(700, (x, y) => { const d = Math.hypot(x, y); return Math.min(1, 6 * x * x * Math.exp(-3.6 * d)); }, 11);
  return cena(el, { titulo: "Animação: do modelo de Bohr ao orbital",
    passos: [
      { leg: "No modelo de Bohr, o elétron tem uma <b>órbita</b>: um caminho definido, como uma pista." },
      { leg: "A Mecânica Quântica mostrou que não dá para saber o caminho exato do elétron. Cada ponto aqui é uma posição <b>possível</b> onde ele poderia ser encontrado." },
      { leg: "Onde há mais pontos, é <b>mais provável</b> encontrar o elétron. Essa região é o <b>orbital</b>. O orbital <b>s</b> é esférico." },
      { leg: "O orbital <b>p</b> tem a forma de <b>halteres</b>, com duas regiões opostas. Orbital não é órbita: é uma região de probabilidade." }
    ],
    quadro: (i, t) => {
      const cx = 200, cy = 118, R = 100;
      let s = bola(cx, cy, 5, COR.p);
      if (i === 0) return s + `<circle cx="${cx}" cy="${cy}" r="70" fill="none" stroke="${COR.e}" stroke-width="2"/>` + bola(cx + 70, cy, 7, COR.e, "−") + tx(cx, 230, "órbita: trajetória definida (Bohr)");
      const lista = i === 3 ? P1 : S1;
      const n = Math.round(lista.length * (i === 1 ? lerp(0.08, 0.35, t) : lerp(0.35, 1, t)));
      s += lista.slice(0, n).map(([x, y]) => `<circle cx="${(cx + x * R).toFixed(1)}" cy="${(cy + y * R).toFixed(1)}" r="1.6" fill="${COR.e}" opacity=".75"/>`).join("");
      return s + tx(cx, 234, i === 3 ? "orbital p (halteres)" : i === 2 ? "orbital s (esfera): nuvem de probabilidade" : "posições possíveis do elétron");
    }, continuo: true });
}

/* ---------- 7. Lâmina de ouro: simulação de espalhamento ---------- */
function lamina(el){
  const est = { passaram: 0, desviaram: 0, voltaram: 0, parts: [], ultimo: 0 };
  const nucleos = [40, 100, 160, 220].map(y => [250, y]);
  const novo = () => {
    const y = 10 + Math.random() * 220;
    let b = Infinity, ny = 0; nucleos.forEach(([, yy]) => { if (Math.abs(y - yy) < Math.abs(b)) { b = y - yy; ny = yy; } });
    const ab = Math.abs(b);
    const theta = ab < 0.3 ? Math.PI * 0.97 : 2 * Math.atan(0.5 / ab);       // fórmula de Rutherford (k/b), escala didática: ~79% passam reto, ~19% desviam, ~2% voltam
    return { x: 0, y, y0: y, b, ny, theta: Math.sign(b || 1) * Math.min(Math.PI * 0.97, theta), virou: false, vx: 3.2, vy: 0 };
  };
  return cena(el, { titulo: "Simulação: partículas alfa contra a lâmina de ouro",
    passos: [
      { leg: "Vista aproximada da lâmina: os pontinhos amarelos são os <b>núcleos</b> dos átomos de ouro; ao redor, a eletrosfera (quase vazia). As partículas alfa (+) vêm da esquerda.", dur: 7000 },
      { leg: "A <b>maioria</b> atravessa em linha reta: o átomo é quase todo <b>espaço vazio</b>.", dur: 7000 },
      { leg: "As que passam <b>perto de um núcleo</b> são repelidas (cargas positivas se repelem) e <b>desviam</b>.", dur: 7000 },
      { leg: "Muito raramente uma partícula vem quase direto contra o núcleo e <b>volta</b>: o núcleo é pequeno, denso e positivo. Use “Disparar 50” para ver mais.", dur: 8000 }
    ],
    controles: `<button type="button" class="btn peq" data-tiro>🔫 Disparar 50</button><span class="dica" data-placar aria-live="off" style="align-self:center"></span>`,
    ligar: (box, api) => {
      $("[data-tiro]", box).onclick = () => {
        if (semMovimento()) {   // sem animação: calcula o resultado de 50 disparos e mostra o placar
          for (let k = 0; k < 50; k++) { const p = novo(); const a = Math.abs(p.theta); if (a > Math.PI / 2) est.voltaram++; else if (a > 0.17) est.desviaram++; else est.passaram++; }
          placar(box); api.redesenhar();
        } else for (let k = 0; k < 50; k++) setTimeout(() => est.parts.push(novo()), k * 60);
      };
      placar(box);
    },
    quadro: (i, t, S, seg) => {
      let s = `<rect x="235" y="0" width="30" height="240" fill="${COR.ouro}" opacity=".08"/>`;
      nucleos.forEach(([x, y]) => { s += `<circle cx="${x}" cy="${y}" r="28" fill="none" stroke="${COR.fraco}" stroke-dasharray="3 4"/><circle cx="${x}" cy="${y}" r="3" fill="${COR.ouro}"/>`; });
      if (!semMovimento()) {
        if (seg - est.ultimo > 0.12 && est.parts.length < 40) { est.parts.push(novo()); est.ultimo = seg; }
        est.parts = est.parts.filter(p => {
          if (!p.virou && p.x >= 250 - Math.abs(p.b) * 0.3) { p.virou = true; p.vx = 3.2 * Math.cos(p.theta); p.vy = 3.2 * Math.sin(p.theta); }
          p.x += p.vx; p.y += p.vy;
          const fora = p.x > 410 || p.x < -10 || p.y < -10 || p.y > 250;
          if (fora) { const a = Math.abs(p.theta); if (a > Math.PI / 2) est.voltaram++; else if (a > 0.17) est.desviaram++; else est.passaram++; placar(el); }
          return !fora;
        });
        s += est.parts.map(p => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.2" fill="#ff8a65"/>`).join("");
      } else {
        s += [[30, 0], [70, 0], [190, 0], [100, 0.5], [40, -0.4]].map(([y, a]) => `<path d="M0 ${y} L250 ${y} L${250 + 150 * Math.cos(a)} ${y + 150 * Math.sin(a)}" stroke="#ff8a65" fill="none" stroke-width="2"/>`).join("")
          + `<path d="M0 158 L240 158 L60 200" stroke="#ff3b30" fill="none" stroke-width="2.5"/>`;
      }
      return s + tx(60, 232, "partículas alfa (+) →", { tam: 11, cor: "#ff8a65" }) + tx(250, 232, "lâmina de ouro", { tam: 11, cor: COR.ouro });
    }, continuo: true });
  function placar(box){ const p = $("[data-placar]", box); if (p) { const tot = est.passaram + est.desviaram + est.voltaram; p.textContent = tot ? `Atravessaram: ${est.passaram} · desviaram: ${est.desviaram} · voltaram: ${est.voltaram}` : ""; } }
}

/* ---------- 8. Tubo de raios catódicos ---------- */
function catodico(el){
  return cena(el, { titulo: "Animação: tubo de raios catódicos",
    passos: [
      { leg: "Um tubo de vidro com gás a <b>pressão muito baixa</b>, um <b>cátodo</b> (−) e um <b>ânodo</b> (+)." },
      { leg: "Com alta tensão, sai do cátodo um feixe em <b>linha reta</b> que faz a tela brilhar: os <b>raios catódicos</b>." },
      { leg: "Entre duas placas carregadas, o feixe <b>desvia para a placa positiva</b>. Cargas opostas se atraem: o feixe é <b>negativo</b>." },
      { leg: "Thomson concluiu: o feixe é formado por partículas negativas, presentes em toda a matéria: os <b>elétrons</b> (1897)." }
    ],
    quadro: (i, t, S, seg) => {
      let s = `<rect x="20" y="70" width="360" height="100" rx="50" fill="#0b2a22" stroke="#7fbfa8" stroke-width="2"/>
        <rect x="34" y="95" width="10" height="50" fill="#9aa7b4"/>${tx(39, 190, "cátodo (−)", { tam: 11 })}
        <rect x="100" y="95" width="8" height="18" fill="#9aa7b4"/><rect x="100" y="127" width="8" height="18" fill="#9aa7b4"/>${tx(104, 60, "ânodo (+)", { tam: 11 })}
        <rect x="360" y="85" width="8" height="70" fill="${i ? "#7dffb0" : "#1f5a47"}" opacity="${i ? 0.9 : 1}"/>${tx(364, 190, "tela", { tam: 11 })}`;
      const placas = i >= 2;
      s += `<rect x="190" y="80" width="90" height="6" fill="${placas ? "#ff6b6b" : "#335"}"/><rect x="190" y="154" width="90" height="6" fill="${placas ? COR.e : "#335"}"/>`;
      if (placas) s += tx(235, 76, "placa +", { tam: 11, cor: "#ff6b6b" }) + tx(235, 172, "placa −", { tam: 11, cor: COR.e });
      if (i >= 1) {
        const desvio = placas ? lerp(0, 1, suave(t)) : 0;
        const yAt = x => 120 - (x < 190 ? 0 : x < 280 ? desvio * ((x - 190) / 90) ** 2 * 18 : desvio * (18 + (x - 280) * 0.4));
        let d = `M 44 120`; for (let x = 50; x <= 360; x += 6) d += ` L ${x} ${yAt(x).toFixed(1)}`;
        s += `<path d="${d}" stroke="#7dffb0" stroke-width="3" fill="none" stroke-dasharray="6 6" stroke-dashoffset="${semMovimento() ? 0 : -seg * 40}"/>`;
        if (i === 3) for (let k = 0; k < 4; k++) { const x = 60 + ((k * 80 + (semMovimento() ? 0 : seg * 60)) % 300); s += bola(x, yAt(x), 6, COR.e, "−"); }
      }
      return s + tx(200, 28, ["tubo desligado", "alta tensão: feixe sai do cátodo", "campo elétrico: o feixe se curva para o +", "o feixe é de elétrons (−)"][i]);
    }, continuo: true });
}

/* ---------- 9. Teste de chama ---------- */
const ELEM_CHAMA = [
  ["Na", "Sódio", "#ffcc00", "amarelo intenso"], ["K", "Potássio", "#c77dff", "lilás"], ["Li", "Lítio", "#ff2d55", "vermelho-carmim"],
  ["Sr", "Estrôncio", "#ff1a1a", "vermelho"], ["Ca", "Cálcio", "#ff7a2f", "vermelho-alaranjado"], ["Ba", "Bário", "#9be15d", "verde-amarelado"], ["Cu", "Cobre", "#16e0a0", "verde"]
];
function chama(el){
  let atual = 0;
  return cena(el, { titulo: "Animação: teste de chama",
    passos: [
      { leg: "Escolha um elemento nos botões abaixo. O fio com o sal vai à chama…" },
      { leg: "O calor dá energia aos elétrons, que <b>saltam</b> para níveis mais externos." },
      { leg: "Ao <b>voltar</b>, eles emitem luz com a cor característica do elemento." }
    ],
    controles: `<div class="btns" style="margin:4px 0 0;width:100%" role="group" aria-label="Escolha o elemento">${ELEM_CHAMA.map(([s, n], k) => `<button type="button" class="btn peq" data-el="${k}" aria-pressed="${k === 0}">${s} · ${n}</button>`).join("")}</div>`,
    ligar: (box, api) => $$("[data-el]", box).forEach(b => b.onclick = () => {
      atual = +b.dataset.el; $$("[data-el]", box).forEach(x => x.setAttribute("aria-pressed", x === b));
      const [s, n, , c] = ELEM_CHAMA[atual]; api.ir(2); api.legenda(`<b>${n} (${s})</b>: chama <b>${c}</b>. Os elétrons do ${n.toLowerCase()} voltam para níveis internos emitindo essa cor.`); api.redesenhar();
    }),
    quadro: (i, t, S, seg) => {
      const [sim, nome, cor, txt] = ELEM_CHAMA[atual];
      const f = semMovimento() ? 0 : Math.sin(seg * 9) * 4;
      const corChama = i === 2 ? cor : "#3aa0ff";
      let s = `<defs><radialGradient id="gC" cx=".5" cy=".75" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${corChama}"/><stop offset="1" stop-color="${corChama}" stop-opacity="0"/></radialGradient></defs>
        <rect x="95" y="190" width="50" height="40" fill="#555"/><path d="M120 ${40 + f} C 160 100, 150 170, 120 190 C 90 170, 80 100, 120 ${40 - f}Z" fill="url(#gC)"/>
        <line x1="190" y1="70" x2="130" y2="150" stroke="#ccc" stroke-width="3"/><circle cx="130" cy="150" r="5" fill="#eee"/>`;
      // mini Bohr à direita
      const cx = 300, cy = 110;
      [26, 48, 70].forEach(r => { s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${COR.fraco}" stroke-width="2"/>`; });
      s += bola(cx, cy, 8, COR.p, "+");
      const r = i === 0 ? 26 : i === 1 ? lerp(26, 70, suave(t)) : lerp(70, 26, suave(t));
      const a = semMovimento() ? -0.6 : seg * 1.8;
      s += bola(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 6, COR.e, "−");
      if (i === 2) s += `<circle cx="${cx}" cy="${cy}" r="${lerp(30, 95, (seg * 0.8) % 1)}" fill="none" stroke="${cor}" stroke-width="3" opacity="${semMovimento() ? 0.8 : 1 - ((seg * 0.8) % 1)}"/>`;
      return s + tx(120, 24, `${nome} (${sim})${i === 2 ? ": " + txt : ""}`, { cor: i === 2 ? cor : COR.txt }) + tx(cx, 228, ["elétron no nível de origem", "absorve calor: salta", "volta: emite luz"][i], { tam: 11 });
    }, continuo: true });
}

/* ---------- 10–12. Montador de átomos (partículas, Z/A, isótopos e íons) ---------- */
const ELEM = ["", ["H", "Hidrogênio"], ["He", "Hélio"], ["Li", "Lítio"], ["Be", "Berílio"], ["B", "Boro"], ["C", "Carbono"], ["N", "Nitrogênio"], ["O", "Oxigênio"], ["F", "Flúor"], ["Ne", "Neônio"],
  ["Na", "Sódio"], ["Mg", "Magnésio"], ["Al", "Alumínio"], ["Si", "Silício"], ["P", "Fósforo"], ["S", "Enxofre"], ["Cl", "Cloro"], ["Ar", "Argônio"], ["K", "Potássio"], ["Ca", "Cálcio"],
  ["Sc", "Escândio"], ["Ti", "Titânio"], ["V", "Vanádio"], ["Cr", "Cromo"], ["Mn", "Manganês"], ["Fe", "Ferro"]];
const PRESETS = {
  particulas: [["Hélio-4", 2, 2, 2], ["Carbono-12", 6, 6, 6], ["Sódio-23", 11, 12, 11], ["Potássio-39", 19, 20, 19]],
  numeros: [["¹⁹K⁴¹", 19, 22, 19], ["²⁶Fe⁵⁶", 26, 30, 26], ["⁸O¹⁶", 8, 8, 8], ["¹⁷Cl³⁵", 17, 18, 17]],
  isotopos: [["Prótio ¹H", 1, 0, 1], ["Deutério ²H", 1, 1, 1], ["Trítio ³H", 1, 2, 1], ["Carbono-14", 6, 8, 6], ["Na⁺", 11, 12, 10], ["Fe³⁺", 26, 30, 23], ["O²⁻", 8, 8, 10], ["Cl⁻", 17, 18, 18]]
};
const sup = n => String(n).split("").map(c => "⁰¹²³⁴⁵⁶⁷⁸⁹"[c] || c).join("");
const sub = n => String(n).split("").map(c => "₀₁₂₃₄₅₆₇₈₉"[c] || c).join("");
function montador(el, eixo){
  const st = { p: 6, n: 6, e: 6 };
  const caps = [2, 8, 8, 18];
  const desenhar = () => {
    const { p, n, e } = st, A = p + n, carga = p - e, el_ = ELEM[p] || ["?", "—"];
    const cargaTxt = carga === 0 ? "" : (Math.abs(carga) > 1 ? Math.abs(carga) : "") + (carga > 0 ? "+" : "−");
    const tipo = carga === 0 ? "átomo neutro" : carga > 0 ? `cátion (perdeu ${carga} elétron${carga > 1 ? "s" : ""})` : `ânion (ganhou ${-carga} elétron${carga < -1 ? "s" : ""})`;
    let s = "";
    // núcleo
    const tot = p + n, r = rng(p * 31 + n * 7 + 3);
    const ordem = Array.from({ length: tot }, (_, k) => k < p ? "p" : "n").sort(() => r() - 0.5);
    ordem.forEach((t, k) => { const a = k * 2.4, d = 3.2 * Math.sqrt(k); s += `<circle cx="${(140 + Math.cos(a) * d).toFixed(1)}" cy="${(120 + Math.sin(a) * d).toFixed(1)}" r="5" fill="${t === "p" ? COR.p : COR.n}" stroke="#000" stroke-opacity=".3"/>`; });
    // camadas (representação de Bohr, para visualizar)
    let resta = e;
    caps.forEach((c, k) => {
      const rr = 40 + k * 22, q = Math.min(resta, c); resta -= q;
      if (q || k === 0) s += `<circle cx="140" cy="120" r="${rr}" fill="none" stroke="${COR.fraco}" stroke-width="1.5"/>`;
      for (let j = 0; j < q; j++) { const a = j * 2 * Math.PI / q - Math.PI / 2; s += `<circle cx="${(140 + Math.cos(a) * rr).toFixed(1)}" cy="${(120 + Math.sin(a) * rr).toFixed(1)}" r="4.5" fill="${COR.e}"/>`; }
    });
    s += tx(300, 70, `${sup(A)}`, { tam: 18, ancora: "end", cor: COR.ouro }) + tx(300, 112, `${sub(p)}`, { tam: 18, ancora: "end", cor: COR.p })
      + tx(305, 100, el_[0], { tam: 44, ancora: "start", cor: "#fff", peso: 900 }) + tx(305 + el_[0].length * 26, 70, cargaTxt, { tam: 18, ancora: "start", cor: COR.e });
    s += tx(320, 140, el_[1], { tam: 15 }) + tx(320, 160, `Z = ${p}   A = ${A}   N = ${n}`, { tam: 12, cor: "#b4dccd" }) + tx(320, 178, `elétrons = ${e} · carga ${carga > 0 ? "+" : ""}${carga}`, { tam: 12, cor: "#b4dccd" }) + tx(320, 198, tipo, { tam: 12, cor: carga ? COR.e : COR.aura });
    $("svg", el).innerHTML = s;
    $("[data-leg]", el).innerHTML = `<b>${el_[1]}${A ? `-${A}` : ""}</b>: ${p} próton(s) e ${n} nêutron(s) no núcleo, ${e} elétron(s) na eletrosfera. Z = ${p} (identifica o elemento), A = Z + N = ${A}. ${carga === 0 ? "Prótons = elétrons: átomo neutro." : carga > 0 ? `Tem ${carga} próton(s) a mais que elétrons: íon positivo (cátion).` : `Tem ${-carga} elétron(s) a mais que prótons: íon negativo (ânion).`}`;
    $$("[data-v]", el).forEach(x => { x.textContent = st[x.dataset.v]; });
  };
  const linha = (k, nome, cor) => `<div class="linha-campos" style="align-items:center;gap:6px;flex-wrap:nowrap"><span style="flex:0 0 7.5em;font-weight:800;color:${cor}">${nome}</span>
    <button type="button" class="btn peq" data-m="${k}" data-d="-1" aria-label="Retirar ${nome.toLowerCase()}">−</button><b data-v="${k}" style="flex:0 0 2em;text-align:center" aria-live="polite">0</b>
    <button type="button" class="btn peq" data-m="${k}" data-d="1" aria-label="Acrescentar ${nome.toLowerCase()}">+</button></div>`;
  el.innerHTML = `<div class="palco" role="group" aria-label="Montador de átomos interativo">
    <svg viewBox="0 0 440 240" role="img" aria-label="Desenho do átomo montado: núcleo com prótons (vermelho) e nêutrons (cinza), elétrons (azul) em camadas."></svg>
    <p class="legenda-anim" data-leg aria-live="polite"></p>
    <div class="grade2" style="gap:6px 14px">${linha("p", "Prótons (+)", COR.p)}${linha("n", "Nêutrons (0)", COR.n)}${linha("e", "Elétrons (−)", COR.e)}</div>
    <p class="dica" style="margin:6px 0 2px">Exemplos:</p><div class="btns" style="margin:0">${(PRESETS[eixo] || PRESETS.particulas).map(([r, p, n, e]) => `<button type="button" class="btn peq" data-pre="${p},${n},${e}">${r}</button>`).join("")}</div>
    <p class="dica">As camadas aqui seguem o modelo de Bohr, só para visualizar. No modelo atual, os elétrons ocupam orbitais.</p></div>`;
  $$("[data-m]", el).forEach(b => b.onclick = () => {
    const k = b.dataset.m, v = st[k] + +b.dataset.d;
    const lim = { p: [1, 26], n: [0, 32], e: [0, 36] }[k];
    if (v < lim[0] || v > lim[1]) return;
    st[k] = v; desenhar();
  });
  $$("[data-pre]", el).forEach(b => b.onclick = () => { [st.p, st.n, st.e] = b.dataset.pre.split(",").map(Number); desenhar(); });
  desenhar();
  return () => {};
}

export const ANIM = { divisao, dalton, thomson, rutherford, bohr, orbital, lamina, catodico, chama, montador };
export function animar(el, id, eixo){ const f = ANIM[id]; return f ? f(el, eixo) : () => {}; }
