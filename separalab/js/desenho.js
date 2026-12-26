/* SeparaLab 360° · visor de sistemas: recipiente com fases (cor + textura + rótulo) e modo de partículas */
import { SUBST } from "./materiais.js?v=20261226s";
import { reduzMov, esc } from "./util.js?v=20261226s";
import { infoMol, elementosDe, corHex, ELEM_NOME } from "./molecdados.js?v=20261226s";
const usar3D = () => { try { return localStorage.getItem("sl_vis") !== "2d"; } catch (e) { return true; } };

const padroes = new Map();
function padrao(ctx, tipo, cor){
  const k = tipo + cor; if (padroes.has(k)) return padroes.get(k);
  const c = document.createElement("canvas"); c.width = c.height = 16; const g = c.getContext("2d");
  g.fillStyle = cor; g.fillRect(0, 0, 16, 16); g.strokeStyle = "rgba(0,0,0,.28)"; g.fillStyle = "rgba(0,0,0,.25)"; g.lineWidth = 1.2;
  const P = {
    ondas(){ g.beginPath(); g.moveTo(0, 8); g.quadraticCurveTo(4, 4, 8, 8); g.quadraticCurveTo(12, 12, 16, 8); g.stroke(); },
    pontos(){ g.beginPath(); g.arc(4, 4, 1.4, 0, 7); g.arc(12, 12, 1.4, 0, 7); g.fill(); },
    listras(){ g.beginPath(); g.moveTo(0, 16); g.lineTo(16, 0); g.stroke(); },
    cubos(){ g.strokeRect(3, 3, 6, 6); },
    graos(){ g.beginPath(); g.arc(4, 5, 2, 0, 7); g.arc(11, 11, 2.2, 0, 7); g.arc(13, 3, 1.4, 0, 7); g.fill(); },
    fino(){ for (let i = 0; i < 10; i++) g.fillRect((i * 7) % 16, (i * 11) % 16, 1.4, 1.4); },
    lascas(){ g.beginPath(); g.moveTo(2, 12); g.lineTo(9, 9); g.moveTo(8, 4); g.lineTo(14, 6); g.stroke(); },
    agulhas(){ g.beginPath(); g.moveTo(2, 2); g.lineTo(6, 14); g.moveTo(10, 2); g.lineTo(14, 14); g.stroke(); },
    pedras(){ g.beginPath(); g.ellipse(8, 8, 6, 4.5, .3, 0, 7); g.stroke(); },
    losangos(){ g.beginPath(); g.moveTo(8, 2); g.lineTo(14, 8); g.lineTo(8, 14); g.lineTo(2, 8); g.closePath(); g.stroke(); }
  };
  (P[tipo] || P.pontos)();
  const p = ctx.createPattern(c, "repeat"); padroes.set(k, p); return p;
}
const principal = f => { const ids = Object.keys(f.subs); return ids.find(id => SUBST[id].tipo === "solvente") || ids.find(id => SUBST[id].tipo !== "soluto") || ids[0]; };
function corFase(f){
  if (f.estado === "g") return "rgba(205,225,255,.55)";
  const ids = Object.keys(f.subs), sol = ids.find(id => SUBST[id].corSolucao);
  if (f.estado === "l" && sol && f.subs[sol] > 0) return SUBST[sol].corSolucao;
  return SUBST[principal(f)].cor;
}
export const descreverFase = (f, i) => `Fase ${i + 1}: ${f.nome}, estado ${({ s: "sólido", l: "líquido", g: "gasoso" })[f.estado]}, ${f.posicao}. Contém: ${Object.keys(f.subs).map(id => SUBST[id].nome).join(", ")}.`;

/* cria o visor num elemento; devolve controles */
export function criarVisor(el, { altura = 300, rotulos = true } = {}){
  el.classList.add("visor-sistema");
  el.innerHTML = `<div class="v3d"></div><canvas role="img" aria-label="Recipiente com o sistema"></canvas>
    <div class="vis-bts linha"><button type="button" class="bt mini" data-v="dim" aria-pressed="false">🎨 Ver em 2D com padrões</button><button type="button" class="bt mini" data-v="foto" hidden>📷 Foto</button><button type="button" class="bt mini" data-v="grav" hidden>⏺ Gravar vídeo</button></div>
    <div class="mol-leg dica" aria-live="polite"></div><div class="legenda-fases" aria-live="polite"></div>`;
  const cv = el.querySelector("canvas"), leg = el.querySelector(".legenda-fases"), ctx = cv.getContext("2d"), caixa3 = el.querySelector(".v3d"), molLeg = el.querySelector(".mol-leg");
  let R = null, dest = null, part = false, raf = 0, regioes = [], t0 = performance.now(), aoClicar = null, b3 = null, ctxT = {}, Lc = null, grav = null, morto = false;
  const parts = new Map();
  function tamanho(){ const w = Math.min(el.clientWidth || 360, 520), dpr = Math.min(devicePixelRatio || 1, 2); cv.width = w * dpr; cv.height = altura * dpr; cv.style.width = w + "px"; cv.style.height = altura + "px"; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); return w; }
  let W = tamanho();
  const ro = new ResizeObserver(() => { W = tamanho(); desenhar(); }); ro.observe(el);

  function layout(){
    regioes = []; if (!R) return;
    const bx = W * 0.22, bw = W * 0.56, by = 18, bh = altura - 40, base = by + bh;
    const fs = R.fases;
    const vol = f => Object.entries(f.subs).reduce((a, [id, m]) => { const s = SUBST[id]; return a + (s.tipo === "soluto" ? m * (s.vap ?? .4) : s.tipo === "gas" ? 0 : m / ((f.estado === "s" ? s.rho.s : s.rho.l || s.rho.s) || 1)); }, 0);
    const liq = fs.filter(f => f.estado === "l" && !f.disperso).sort((a, b) => b.rho - a.rho);
    const fundo = fs.filter(f => f.estado === "s" && !f.suspenso && (/fundo|recipiente/.test(f.posicao) || !liq.length)).sort((a, b) => b.rho - a.rho);
    const boia = fs.filter(f => f.estado === "s" && !f.suspenso && !fundo.includes(f));
    const susp = fs.filter(f => f.estado === "s" && f.suspenso);
    const total = [...liq, ...fundo, ...boia].reduce((a, f) => a + vol(f) * (f.estado === "s" ? 1.6 : 1), 0) || 1;
    const esc_ = Math.min(bh * 0.78 / total, bh * 0.78 / 120 * 4);
    let y = base;
    if (!liq.length && fundo.length) {        // só sólidos: um monte com grãos misturados
      const h = Math.max(30, Math.min(bh * .6, total * esc_)); y -= h;
      regioes.push({ tipo: "mistura-solida", x: bx, y, w: bw, h, fases: fundo });
    } else for (const f of fundo) { const h = Math.max(10, vol(f) * 1.6 * esc_); y -= h; regioes.push({ f, x: bx, y, w: bw, h }); }
    const topoSolidos = y;
    for (const f of liq) { const h = Math.max(14, vol(f) * esc_); y -= h; regioes.push({ f, x: bx, y, w: bw, h, susp: susp.filter(s => true), emulsao: f.emulsao }); }
    const topoLiq = y;
    // sólidos que boiam: entre camadas ou no topo
    for (const f of boia) {
      const h = Math.max(10, Math.min(36, vol(f) * 1.6 * esc_));
      const sobre = regioes.filter(r => r.f && r.f.estado === "l").find(r => r.f.rho > f.rho && !regioes.some(q => q.f && q.f.estado === "l" && q.y < r.y && q.f.rho > f.rho));
      const yy = (sobre ? sobre.y : topoLiq) - h * .55;
      regioes.push({ f, x: bx + bw * .12, y: yy, w: bw * .76, h, cubos: !!f.subs.agua });
    }
    const gas = fs.find(f => f.estado === "g");
    if (gas) regioes.push({ f: gas, x: bx, y: by, w: bw, h: Math.max(16, Math.min(topoLiq, topoSolidos) - by) });
    const disp = fs.filter(f => f.disperso);
    for (const f of disp) { const alvo = regioes.find(r => r.f && r.f.estado === "l" && !r.f.disperso) || regioes[0]; if (alvo) regioes.push({ f, x: alvo.x, y: alvo.y, w: alvo.w, h: alvo.h, disperso: true, sobre: alvo }); }
    regioes.forEach(r => { r.i = r.f ? R.fases.indexOf(r.f) : -1; });
    return { bx, by, bw, bh, base };
  }

  function desenhar(){
    if (b3) { Lc = layout(); return; }
    ctx.clearRect(0, 0, W, altura);
    const L = layout(); if (!L) { ctx.fillStyle = getComputedStyle(el).color; ctx.font = "14px system-ui"; ctx.fillText("Adicione materiais ao recipiente.", 12, 24); }
    const { bx, by, bw, bh, base } = L || { bx: W * .22, by: 18, bw: W * .56, bh: altura - 40, base: altura - 22 };
    const tempo = (performance.now() - t0) / 1000;
    ctx.save(); ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.clip();
    for (const r of regioes) {
      const apagado = dest !== null && r.i !== dest && !(r.tipo === "mistura-solida" && r.fases.some(f => R.fases.indexOf(f) === dest));
      ctx.globalAlpha = apagado ? .18 : 1;
      if (r.tipo === "mistura-solida") { desenharMistura(r, tempo); continue; }
      const f = r.f;
      if (r.disperso) { if (part || !f.micro) pontosDispersos(r, f, tempo, apagado); continue; }
      if (part) { particulas(r, f, tempo); continue; }
      const cor = corFase(f), pad = SUBST[principal(f)].padrao;
      ctx.fillStyle = padrao(ctx, pad, cor);
      if (r.cubos) { const n = Math.max(1, Math.min(5, Math.round(r.w / 40))); for (let k = 0; k < n; k++) { const s = Math.min(r.h, r.w / n - 6); ctx.fillRect(r.x + k * (r.w / n) + 3, r.y + (k % 2) * 3, s, s); ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.strokeRect(r.x + k * (r.w / n) + 3, r.y + (k % 2) * 3, s, s); } }
      else if (f.estado === "s" && r.f.posicao !== "no fundo") { ctx.beginPath(); ctx.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, r.h / 2, 0, 0, 7); ctx.fill(); }
      else ctx.fillRect(r.x, r.y, r.w, r.h);
      if (f.estado === "l") { ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fillRect(r.x, r.y, r.w, 2); }
      if (r.emulsao && !reduzMov()) { ctx.fillStyle = SUBST.oleo.cor; for (let k = 0; k < 40; k++) { const px = r.x + ((k * 53) % 100) / 100 * r.w, py = r.y + ((k * 37 + tempo * 6) % 100) / 100 * r.h; ctx.beginPath(); ctx.arc(px, py, 3, 0, 7); ctx.fill(); } }
      if (r.susp && r.susp.length) for (const s of r.susp) { ctx.fillStyle = SUBST[Object.keys(s.subs)[0]].cor; const n = Math.round(160 * (s.suspenso || .5)); for (let k = 0; k < n; k++) { const px = r.x + ((k * 97.3) % 100) / 100 * r.w, py = r.y + ((k * 61.7 + (reduzMov() ? 0 : tempo * 2)) % 100) / 100 * r.h; ctx.fillRect(px, py, 1.6, 1.6); } }
    }
    ctx.restore(); ctx.globalAlpha = 1;
    // recipiente
    ctx.strokeStyle = getComputedStyle(el).getPropertyValue("--vidro") || "#7fa3b8"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(bx - 4, by - 4); ctx.lineTo(bx, base); ctx.lineTo(bx + bw, base); ctx.lineTo(bx + bw + 4, by - 4); ctx.stroke();
    ctx.lineWidth = 1; for (let k = 1; k < 5; k++) { const yy = base - k * bh / 5; ctx.beginPath(); ctx.moveTo(bx + bw - 14, yy); ctx.lineTo(bx + bw, yy); ctx.stroke(); }
    // rótulos com número da fase
    if (rotulos && R) {
      ctx.font = "bold 12px system-ui"; ctx.textBaseline = "middle";
      const usados = [];
      regioes.filter(r => r.i >= 0 && !(r.disperso && r.f.micro && !part)).forEach(r => {
        let yy = r.y + r.h / 2; while (usados.some(u => Math.abs(u - yy) < 16)) yy += 16; usados.push(yy);
        const lado = r.disperso ? bx - 30 : bx + bw + 10;
        ctx.fillStyle = dest === r.i ? "#f59e0b" : "#0b5ea8"; ctx.beginPath(); ctx.arc(lado + 9, yy, 10, 0, 7); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.fillText(String(r.i + 1), lado + 5, yy + 1);
      });
      regioes.filter(r => r.tipo === "mistura-solida").forEach(r => r.fases.forEach((f, k) => { const yy = r.y + 12 + k * 22; const i = R.fases.indexOf(f); ctx.fillStyle = dest === i ? "#f59e0b" : "#0b5ea8"; ctx.beginPath(); ctx.arc(bx + bw + 19, yy, 10, 0, 7); ctx.fill(); ctx.fillStyle = "#fff"; ctx.fillText(String(i + 1), bx + bw + 15, yy + 1); }));
    }
    if (part || (R && R.fases.some(f => f.suspenso || f.emulsao))) { if (!reduzMov()) raf = requestAnimationFrame(desenhar); }
  }
  function desenharMistura(r, tempo){
    const n = 260; for (let k = 0; k < n; k++) {
      const f = r.fases[k % r.fases.length], s = SUBST[principal(f)], i = R.fases.indexOf(f);
      ctx.globalAlpha = dest !== null && i !== dest ? .15 : 1;
      const px = r.x + ((k * 73.1) % 100) / 100 * r.w, py = r.y + ((k * 41.3) % 100) / 100 * r.h, tam = Math.max(2, Math.min(9, (s.d || 1) * 1.2));
      ctx.fillStyle = s.cor; ctx.beginPath(); ctx.arc(px, py, tam, 0, 7); ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,.3)"; ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  function pontosDispersos(r, f, tempo, apagado){
    const s = SUBST[Object.keys(f.subs)[0]]; ctx.fillStyle = s.cor; ctx.strokeStyle = "rgba(0,0,0,.35)";
    for (let k = 0; k < 70; k++) { const px = r.x + ((k * 89.7 + (reduzMov() ? 0 : tempo * 3)) % 100) / 100 * r.w, py = r.y + ((k * 47.9) % 100) / 100 * r.h; ctx.beginPath(); ctx.arc(px, py, part ? 4 : 2, 0, 7); ctx.fill(); ctx.stroke(); }
  }
  /* partículas: sólido = arranjo ordenado vibrando; líquido = próximas e em movimento; gás = afastadas e rápidas */
  function particulas(r, f, tempo){
    ctx.fillStyle = f.estado === "g" ? "rgba(230,240,255,.35)" : "rgba(240,248,255,.6)"; ctx.fillRect(r.x, r.y, r.w, r.h);
    const ids = Object.keys(f.subs), mov = reduzMov() ? 0 : 1;
    const passo = f.estado === "s" ? 13 : f.estado === "l" ? 12 : 34;
    let k = 0;
    for (let yy = r.y + 7; yy < r.y + r.h - 4; yy += passo) for (let xx = r.x + 7 + ((yy / passo) % 2) * (f.estado === "s" ? 0 : 5); xx < r.x + r.w - 4; xx += passo, k++) {
      const id = ids.length > 1 && SUBST[ids[1]] && SUBST[ids[1]].tipo === "soluto" && k % 6 === 0 ? ids[1 + (k % (ids.length - 1))] : ids[k % Math.max(1, ids.filter(i => SUBST[i].tipo !== "soluto").length)] || ids[0];
      const s = SUBST[id]; let px = xx, py = yy;
      if (f.estado === "s") { px += Math.sin(tempo * 9 + k) * 1.2 * mov; py += Math.cos(tempo * 9 + k * 1.3) * 1.2 * mov; }
      else if (f.estado === "l") { px += Math.sin(tempo * 1.7 + k * 2.1) * 4 * mov; py += Math.cos(tempo * 1.3 + k * 1.7) * 3 * mov; }
      else { px = r.x + ((xx - r.x + tempo * 60 * mov * (1 + (k % 3))) % r.w); py = r.y + ((yy - r.y + tempo * 40 * mov * ((k % 2) ? 1 : -1) % r.h + r.h) % r.h); }
      ctx.fillStyle = s.cor === "#f4f6f8" || s.cor === "#fbf6ea" ? "#9aa5b1" : s.cor; ctx.beginPath(); ctx.arc(px, py, s.tipo === "soluto" ? 3 : 4.4, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.stroke();
    }
  }
  function legenda(){
    if (!R || !R.fases.length) { leg.innerHTML = ""; return; }
    leg.innerHTML = `<ol>${R.fases.map((f, i) => `<li><button type="button" class="fase-bt${dest === i ? " ativo" : ""}" data-i="${i}" aria-pressed="${dest === i}"><span class="amostra" style="background:${corFase(f)}"></span><b>Fase ${i + 1}</b> ${esc(f.nome)} <small>(${({ s: "sólido", l: "líquido", g: "gás" })[f.estado]}; ${esc(f.posicao)})</small></button></li>`).join("")}</ol>`;
    leg.querySelectorAll(".fase-bt").forEach(b => b.onclick = () => { const i = +b.dataset.i; api.destacar(dest === i ? null : i); if (aoClicar) aoClicar(dest); });
    cv.setAttribute("aria-label", `Recipiente com ${R.nFases} fase(s). ` + R.fases.map(descreverFase).join(" "));
  }
  cv.addEventListener("click", e => {
    const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    const r = [...regioes].reverse().find(r => r.i >= 0 && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h && !r.disperso);
    if (r) { api.destacar(dest === r.i ? null : r.i); if (aoClicar) aoClicar(dest); }
  });
  /* 3D realista (bequer3d.js, com o vidro do LABQUIM); o 2D com padrões fica como alternativa acessível */
  const bts = el.querySelector(".vis-bts");
  const sync3 = () => { if (!b3) return; Lc = layout(); b3.atualizar(R, regioes, Lc, ctxT); if (dest !== null) b3.destacar(dest); };
  const legMol = () => { if (!part || !R) { molLeg.innerHTML = ""; return; }
    const ids = [...new Set(R.fases.flatMap(f => Object.keys(f.subs)))];
    molLeg.innerHTML = `<b>Modelo de partículas</b> (ampliado cerca de 10 milhões de vezes; esquemático): ` + ids.map(id => `${esc(SUBST[id].nome)}: ${esc(infoMol(id).nome || "partícula")} ${elementosDe(id).map(e => `<span class="atomo" style="background:${corHex(e)}" title="${ELEM_NOME[e] || e}"></span>${ELEM_NOME[e] || e}`).join(" ")}`).join(" · "); };
  function ligar3D(){
    caixa3.hidden = false; cv.hidden = true;
    import("./bequer3d.js?v=20261226s").then(m => m.bequer3D(caixa3, { altura, corFase, aoEscolher: i => { api.destacar(dest === i ? null : i); if (aoClicar) aoClicar(dest); } }).then(b => {
      if (morto) { b && b.parar(); return; }
      if (!b) { desligar3D(); return; } b3 = b; if (part) b3.modo("mol"); sync3(); prepGrav();
    })).catch(() => desligar3D());
  }
  function desligar3D(){ if (b3) { b3.parar(); b3 = null; } caixa3.hidden = true; caixa3.innerHTML = ""; cv.hidden = false; desenhar(); prepGrav(); }
  function prepGrav(){
    import("./bequer3d.js?v=20261226s").then(m => { grav = m.gravador(b3 ? b3.canvas : cv, () => `${ctxT.T != null ? (Math.round(ctxT.T * 10) / 10 + " °C · ").replace(".", ",") : ""}${R ? R.nome + " · " + R.nFases + " fase(s), " + R.nComp + " componente(s)" : ""}`, "separalab-sistema");
      capAdm = () => { if (!el.isConnected || !grav) return; const pode = !b3 || m.ehAdmin(); bts.querySelector("[data-v=foto]").hidden = !pode; bts.querySelector("[data-v=grav]").hidden = !pode || !grav.podeGravar(); }; capAdm(); });
  }
  let capAdm = () => {}; document.addEventListener("geptec:login", () => capAdm());
  bts.onclick = e => { const b = e.target.closest("[data-v]"); if (!b) return;
    if (b.dataset.v === "dim") { const para2 = !!b3 || !caixa3.hidden; try { localStorage.setItem("sl_vis", para2 ? "2d" : "3d"); } catch (x) {} b.textContent = para2 ? "🧊 Ver em 3D realista" : "🎨 Ver em 2D com padrões"; b.setAttribute("aria-pressed", String(para2)); para2 ? desligar3D() : ligar3D(); }
    if ((b.dataset.v === "foto" || b.dataset.v === "grav") && bts.querySelector("[data-v=foto]").hidden) return;
    if (b.dataset.v === "foto" && grav) grav.foto();
    if (b.dataset.v === "grav" && grav) { const on = grav.gravar(); b.textContent = on ? "⏹ Parar e salvar o vídeo" : "⏺ Gravar vídeo"; b.classList.toggle("pri", on); } };
  if (usar3D()) ligar3D(); else { caixa3.hidden = true; bts.querySelector("[data-v=dim]").textContent = "🧊 Ver em 3D realista"; prepGrav(); }
  const api = {
    atualizar(r, c = {}){ R = r; ctxT = c; if (dest !== null && (!R || dest >= R.fases.length)) dest = null; cancelAnimationFrame(raf); if (b3) sync3(); else desenhar(); legenda(); legMol(); },
    destacar(i){ dest = i; cancelAnimationFrame(raf); if (b3) b3.destacar(i); else desenhar(); legenda(); },
    particulas(on){ part = on; cancelAnimationFrame(raf); if (b3) b3.modo(on ? "mol" : "real"); else desenhar(); legMol(); },
    get modoParticulas(){ return part; },
    aoClicar(fn){ aoClicar = fn; },
    parar(){ morto = true; cancelAnimationFrame(raf); ro.disconnect(); if (b3) b3.parar(); }
  };
  return api;
}
