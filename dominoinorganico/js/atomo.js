/* =========================================================
   Dominó Inorgânico · átomo em camadas (modelo de Rutherford-Bohr), em 2D e em 3D
   Cada camada (K, L, M, N, O, P, Q) é uma órbita com os seus elétrons girando; o núcleo mostra os prótons.
   É um modelo didático: os elétrons não andam em órbitas fixas (o modelo atual é o de orbitais),
   mas as camadas e o número de elétrons em cada uma são os da distribuição eletrônica real.
   Com “reduzir movimento”, tudo fica parado. O 3D usa o palco do Dominó (RA, RV, foto e gravação).
   ========================================================= */
import { distribuicao, CAMADAS, POR_SIMBOLO, CATEGORIAS } from "./tabela.js?v=20261226k";
import { barraCaptura } from "../../captura.js?v=5";

const escH = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const parado = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("a11y-movimento");
const CORES_CAMADA = ["#2563eb", "#0d9488", "#16a34a", "#ca8a04", "#ea580c", "#dc2626", "#9333ea"];

export function descreverAtomo(e) {
  const d = distribuicao(e.z);
  return `${e.nome} (${e.simbolo}), número atômico ${e.z}: o núcleo tem ${e.z} prótons e, no átomo neutro, há ${e.z} elétrons em ${d.camadas.length} camada${d.camadas.length > 1 ? "s" : ""}: `
    + d.camadas.map((n, i) => `${CAMADAS[i]} com ${n}`).join(", ") + `. Na camada mais externa (${CAMADAS[d.camadas.length - 1]}) ficam ${d.valencia} elétron${d.valencia > 1 ? "s" : ""}.`
    + (d.prevista ? " Para este elemento a distribuição é prevista: ainda não foi medida." : "");
}

/* ---------- 2D: SVG com animação CSS (cada camada gira numa velocidade) ---------- */
export function atomoSVG(e, { largura = 340 } = {}) {
  const d = distribuicao(e.z), n = d.camadas.length, R0 = 34, passo = (150 - R0) / Math.max(1, n), c = 160;
  const raio = i => R0 + passo * (i + 0.85);
  const orbitas = d.camadas.map((q, i) => {
    const r = raio(i), cor = CORES_CAMADA[i], dur = (6 + i * 3.2).toFixed(1), sentido = i % 2 ? " reverse" : "";
    const tam = q > 18 ? 3.2 : q > 8 ? 4 : 5;
    const eletrons = Array.from({ length: q }, (_, k) => { const a = 2 * Math.PI * k / q - Math.PI / 2; return `<circle cx="${(c + r * Math.cos(a)).toFixed(1)}" cy="${(c + r * Math.sin(a)).toFixed(1)}" r="${tam}" fill="${cor}" stroke="#fff" stroke-width="1"/>`; }).join("");
    return `<circle cx="${c}" cy="${c}" r="${r.toFixed(1)}" fill="none" stroke="${cor}" stroke-opacity=".55" stroke-width="1.6" stroke-dasharray="${i % 2 ? "4 3" : "none"}"/>
      <g class="at-orb" style="animation-duration:${dur}s;animation-direction:${sentido ? "reverse" : "normal"}">${eletrons}</g>
      <text x="${c + r * 0.72}" y="${c - r * 0.72}" font-size="12" font-weight="800" fill="${cor}" paint-order="stroke" stroke="#fff" stroke-width="3">${CAMADAS[i]} ${q}</text>`;
  }).join("");
  return `<svg class="atomo-svg${parado() ? " parado" : ""}" viewBox="0 0 320 320" width="${largura}" role="img" aria-label="${escH(descreverAtomo(e))}">
    <circle class="at-fundo" cx="160" cy="160" r="158"/>
    <defs><radialGradient id="nucleo${e.z}" cx="40%" cy="35%"><stop offset="0" stop-color="#fca5a5"/><stop offset="1" stop-color="#b91c1c"/></radialGradient></defs>
    ${orbitas}
    <circle cx="${c}" cy="${c}" r="${R0 - 6}" fill="url(#nucleo${e.z})" stroke="#7f1d1d" stroke-width="1.5"/>
    <text x="${c}" y="${c - 2}" text-anchor="middle" font-size="18" font-weight="900" fill="#fff">${escH(e.simbolo)}</text>
    <text x="${c}" y="${c + 14}" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">${e.z} p⁺</text>
  </svg>`;
}

/* ---------- 2D em canvas, para a foto e a gravação (só administrador): copia o SVG na posição atual de cada camada ---------- */
const angulo = g => { const m = getComputedStyle(g).transform; if (!m || m === "none") return 0; const v = m.match(/matrix\(([^)]+)\)/); if (!v) return 0; const [a, b] = v[1].split(",").map(Number); return Math.atan2(b, a); };
export function desenharAtomo(cv, e, svg) {
  const d = distribuicao(e.z), n = d.camadas.length, R0 = 34, passo = (150 - R0) / Math.max(1, n), c = 160, k = cv.width / 320, x = cv.getContext("2d");
  const escuro = document.documentElement.classList.contains("escuro"), fundo = escuro ? "#16283d" : "#eef4fb", contorno = escuro ? "#16283d" : "#fff";
  const orbs = svg ? [...svg.querySelectorAll(".at-orb")] : [];
  x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, 320, 320);
  x.fillStyle = fundo; x.beginPath(); x.arc(c, c, 158, 0, 2 * Math.PI); x.fill();
  d.camadas.forEach((q, i) => {
    const r = R0 + passo * (i + 0.85), cor = CORES_CAMADA[i], rot = orbs[i] ? angulo(orbs[i]) : 0, tam = q > 18 ? 3.2 : q > 8 ? 4 : 5;
    x.save(); x.globalAlpha = 0.55; x.strokeStyle = cor; x.lineWidth = 1.6; x.setLineDash(i % 2 ? [4, 3] : []); x.beginPath(); x.arc(c, c, r, 0, 2 * Math.PI); x.stroke(); x.restore();
    for (let j = 0; j < q; j++) { const a = 2 * Math.PI * j / q - Math.PI / 2 + rot; x.beginPath(); x.arc(c + r * Math.cos(a), c + r * Math.sin(a), tam, 0, 2 * Math.PI); x.fillStyle = cor; x.fill(); x.lineWidth = 1; x.strokeStyle = "#fff"; x.stroke(); }
    x.font = "800 12px system-ui,sans-serif"; x.textAlign = "left"; x.lineWidth = 3; x.strokeStyle = contorno; x.lineJoin = "round";
    const tx = c + r * 0.72, ty = c - r * 0.72, rotulo = `${CAMADAS[i]} ${q}`; x.strokeText(rotulo, tx, ty); x.fillStyle = cor; x.fillText(rotulo, tx, ty);
  });
  const g = x.createRadialGradient(c - 6, c - 8, 2, c, c, R0 - 6); g.addColorStop(0, "#fca5a5"); g.addColorStop(1, "#b91c1c");
  x.beginPath(); x.arc(c, c, R0 - 6, 0, 2 * Math.PI); x.fillStyle = g; x.fill(); x.lineWidth = 1.5; x.strokeStyle = "#7f1d1d"; x.stroke();
  x.fillStyle = "#fff"; x.textAlign = "center"; x.font = "900 18px system-ui,sans-serif"; x.fillText(e.simbolo, c, c - 2); x.font = "700 10px system-ui,sans-serif"; x.fillText(`${e.z} p⁺`, c, c + 14);
  x.setTransform(1, 0, 0, 1, 0, 0);
  return cv;
}

/* ---------- 3D: núcleo + órbitas inclinadas + elétrons girando ---------- */
export function construtorAtomo(P3, e) {
  return ({ estatico = false } = {}) => {
    const { THREE, matBola, matBrilhante, rotulo, esfera, brilho } = P3, d = distribuicao(e.z), grupo = new THREE.Group();
    // núcleo: bolinhas de prótons (vermelhas) e nêutrons (cinza) num aglomerado, até 40 visíveis
    const nucleo = new THREE.Group(), nv = Math.min(40, Math.max(2, Math.round(e.z * 2.1))), rn = 0.16 + 0.09 * Math.cbrt(nv);
    const matP = matBola(new THREE.Color("#e11d48")), matN = matBola(new THREE.Color("#94a3b8"));
    for (let k = 0; k < nv; k++) {
      const y = 1 - 2 * (k + 0.5) / nv, rr = Math.sqrt(1 - y * y), a = k * 2.399963, s = rn * Math.cbrt((k + 1) / nv);
      const m = new THREE.Mesh(esfera(0.12, 20), k % 2 && e.z > 1 ? matN : matP); m.position.set(Math.cos(a) * rr * s, y * s, Math.sin(a) * rr * s); nucleo.add(m);
    }
    grupo.add(nucleo);
    if (!estatico) { const t = rotulo(`${e.simbolo} · ${e.z} p⁺`, { tamanho: 0.42 }); t.position.set(0, rn + 0.5, 0); grupo.add(t); }
    const camadas = [];
    d.camadas.forEach((q, i) => {
      const r = 1.1 + i * 0.75, cor = new THREE.Color(CORES_CAMADA[i]), plano = new THREE.Group();
      plano.rotation.set(0.35 + i * 0.42, i * 0.9, 0.2 * i);
      const anel = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 8, 128), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.55 }));
      anel.rotation.x = Math.PI / 2; plano.add(anel);
      const giro = new THREE.Group(); plano.add(giro);
      const me = matBrilhante(cor, 1.3), tam = q > 18 ? 0.06 : 0.085;
      for (let k = 0; k < q; k++) {
        const a = 2 * Math.PI * k / q, el = new THREE.Mesh(esfera(tam, 14), me); el.position.set(r * Math.cos(a), 0, r * Math.sin(a)); giro.add(el);
        if (brilho && !estatico && q <= 18) { const b = brilho(cor.getHex(), 0.32, 0.8); b.position.copy(el.position); giro.add(b); }
      }
      if (!estatico) { const t = rotulo(`${CAMADAS[i]}: ${q} e⁻`, { tamanho: 0.38, fundo: CORES_CAMADA[i], borda: "rgba(255,255,255,.85)" }); t.position.set(r, 0.18, 0); plano.add(t); }
      grupo.add(plano); camadas.push({ giro, vel: 1.4 / (1 + i * 0.55) * (i % 2 ? -1 : 1) });
    });
    const R = 1.1 + d.camadas.length * 0.75;
    return { grupo, raio: R, cam: [0, R * 0.5, R * 2.6], descricao: descreverAtomo(e),
      atualizar: estatico ? null : (dt) => { camadas.forEach(c => { c.giro.rotation.y += dt * c.vel; }); nucleo.rotation.y += dt * 0.2; } };
  };
}

/* ---------- painel completo do elemento: 2D animado ou 3D, distribuição e camadas ---------- */
let P3 = null, palcoAtomo = null;
const carregar3D = () => P3 ? Promise.resolve(P3) : import("./palco3d.js?v=20261226k").then(m => (P3 = m));
const temWebGL = () => { try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { return false; } };
export function pararAtomo() { if (painelAtomo.cap2) { painelAtomo.cap2.remover(); painelAtomo.cap2 = null; } if (palcoAtomo) { palcoAtomo.destruir(); palcoAtomo = null; } }

export function painelAtomo(el, simbolo, { ler } = {}) {
  pararAtomo();
  const e = POR_SIMBOLO[simbolo]; if (!e) { el.innerHTML = ""; return; }
  const d = distribuicao(e.z), web = temWebGL();
  el.innerHTML = `<h3>⚛️ Camadas eletrônicas de ${escH(e.nome)}</h3>
    <div class="atomo-area"><div class="atomo-2d">${atomoSVG(e)}</div><div class="atomo-3d palco-atomo" hidden></div></div>
    <div class="atomo-barra"></div>
    <p class="linha">${web ? `<button type="button" class="bt mini pri" data-at="3d" aria-pressed="false">🧊 Ver em 3D, RA e RV</button>` : `<span class="msg">Este aparelho não mostra 3D: fica a animação 2D.</span>`}
      <button type="button" class="bt mini" data-at="ouvir">🔊 Ouvir</button>
      <button type="button" class="bt mini" data-at="pausa" aria-pressed="${parado()}">${parado() ? "▶ Animar" : "⏸ Parar os elétrons"}</button></p>
    <div class="tabela"><table><caption>Elétrons por camada (${e.z} no total)</caption><thead><tr>${d.camadas.map((_, i) => `<th>${CAMADAS[i]}</th>`).join("")}</tr></thead>
      <tbody><tr>${d.camadas.map(n => `<td><b>${n}</b></td>`).join("")}</tr></tbody></table></div>
    <p><b>Distribuição por subníveis (diagrama de Pauling):</b> <span class="config">${d.texto}</span></p>
    <p>Camada de valência: <b>${CAMADAS[d.camadas.length - 1]}</b>, com <b>${d.valencia}</b> elétron${d.valencia > 1 ? "s" : ""}.
      ${d.excecao ? "⚠️ Este elemento é uma <b>exceção</b>: a distribuição medida foge um pouco da ordem do diagrama (subníveis d ou f semicheios ou cheios são mais estáveis)." : ""}
      ${d.prevista ? "ℹ️ Elemento sintético superpesado: a distribuição é <b>prevista</b>, não medida." : ""}</p>
    <p class="dica">Modelo de camadas (Rutherford-Bohr): ajuda a contar os elétrons. Na física atual, os elétrons ocupam orbitais, regiões onde é provável encontrá-los, e não órbitas fixas.</p>`;
  const svg = el.querySelector(".atomo-svg"), area3 = el.querySelector(".atomo-3d"), barra = el.querySelector(".atomo-barra");
  const cv2 = document.createElement("canvas"); cv2.width = cv2.height = 1080;
  const cap2 = barraCaptura(el.querySelector(".atomo-2d"), () => ({ canvas: desenharAtomo(cv2, e, svg), fundo: document.documentElement.classList.contains("escuro") ? "#0b1726" : "#ffffff" }),
    () => `domino-inorganico-atomo-${e.simbolo.toLowerCase()}-2d`, { classe: "cap-2d", marca: "Dominó Inorgânico · GEPTEC/IFAL", legenda: () => ({ titulo: `Átomo de ${e.nome} (${e.simbolo})`, sub: `Camadas: ${d.camadas.map((q, i) => CAMADAS[i] + " " + q).join(" · ")}` }) });
  painelAtomo.cap2 = cap2;
  el.querySelector('[data-at="ouvir"]').addEventListener("click", () => ler && ler(descreverAtomo(e)));
  const bp = el.querySelector('[data-at="pausa"]');
  bp.addEventListener("click", () => { const p = bp.getAttribute("aria-pressed") !== "true"; bp.setAttribute("aria-pressed", String(p)); bp.textContent = p ? "▶ Animar" : "⏸ Parar os elétrons";
    svg.classList.toggle("parado", p); if (palcoAtomo) palcoAtomo.pausado = p; });
  const b3 = el.querySelector('[data-at="3d"]');
  b3 && b3.addEventListener("click", async () => {
    const em3 = b3.getAttribute("aria-pressed") !== "true";
    b3.setAttribute("aria-pressed", String(em3)); b3.textContent = em3 ? "🖼 Ver em 2D" : "🧊 Ver em 3D, RA e RV";
    area3.hidden = !em3; el.querySelector(".atomo-2d").hidden = em3; barra.hidden = !em3;
    if (!em3) return;
    try {
      await carregar3D();
      if (!palcoAtomo) {
        palcoAtomo = new P3.Palco(area3, { estrelas: true, rotuloAria: descreverAtomo(e) });
        barra.innerHTML = P3.barraPalco({ ra: true, rv: true, falar: true });
        const cons = construtorAtomo(P3, e);
        P3.ligarBarra(barra.firstElementChild, palcoAtomo, { construir: cons, titulo: `Átomo de ${e.nome}`, descrever: () => ler && ler(descreverAtomo(e)) });
        palcoAtomo.mostrar(cons());
        if (bp.getAttribute("aria-pressed") === "true") palcoAtomo.pausado = true;
      }
    } catch (x) { area3.hidden = true; el.querySelector(".atomo-2d").hidden = false; barra.insertAdjacentHTML("beforeend", `<p class="msg">⚠️ O 3D não abriu (${escH(x.message)}): ficou a animação 2D.</p>`); }
  });
}
export { CATEGORIAS };
