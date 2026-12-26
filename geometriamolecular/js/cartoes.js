/* =========================================================
   GeoMol Quest · Cartões com QR Code
   Um cartão (105 × 148 mm, 300 dpi) para cada molécula, com foto do modelo 3D, geometrias e
   QR Codes que abrem a molécula em RA (#/ra/<id>) e/ou em RV (#/rv/<id>) no celular do estudante.
   Imprimir (4 por folha A4, com linhas de corte) ou baixar: um a um em PNG ou todos num ZIP.
   ========================================================= */
import { $, $$, esc, toast, formulaNoCanvas } from "./util.js";
import { Visor } from "./visor3d.js";
import { suporta3D } from "./lab.js";
import { montarZip, baixar } from "../../zip.js?v=1";

const MM = 300 / 25.4;                // px por mm a 300 dpi
const LARG = 105, ALT = 148;          // mm
const COR = { tinta: "#14213D", tinta2: "#3A4766", pri: "#0E9F8E", papel: "#F6F3EC", linha: "#DDD6C6", sol: "#FFC845", rosa: "#F2559A", ceu: "#2F9BF0" };
const FT = "'Bricolage Grotesque','Segoe UI',system-ui,sans-serif", FC = "'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif";

export async function montar(el, ctx){
  const { D } = ctx;
  const base = new URL(location.pathname, location.origin).href;
  el.innerHTML = `
  <div class="tit-linha"><h1>🔳 Cartões com QR Code</h1>
    <p class="sub">Imprima ou compartilhe um cartão por molécula. O estudante aponta a câmera do celular para o QR Code e a molécula abre em Realidade Aumentada ou em Realidade Virtual.</p></div>
  <section class="painel ct-ctrl">
    <div class="linha-campos">
      <label class="sel">Moléculas<select id="ctNivel">
        <option value="medio">Ensino Médio (${D.moleculas.filter(m => m.destaque_medio).length})</option>
        <option value="todas">Todas (${D.moleculas.length})</option></select></label>
      <label class="sel">O QR Code abre<select id="ctDest">
        <option value="ambos">RA e RV (dois códigos)</option><option value="ra">Só Realidade Aumentada</option><option value="rv">Só Realidade Virtual</option></select></label>
      <button type="button" class="btn pri" id="ctGerar">Gerar cartões</button>
      <button type="button" class="btn" id="ctImp" disabled>🖨️ Imprimir / PDF</button>
      <button type="button" class="btn" id="ctTodos" disabled>⬇️ Baixar todos (ZIP)</button>
    </div>
    <p class="dica">Os códigos apontam para <b style="overflow-wrap:anywhere">${esc(base)}</b>. Para a RA com rastreamento e a RV com giroscópio, o celular precisa abrir a página em HTTPS (o endereço do GEPTEC já é).
      Na impressão saem 4 cartões por folha A4, com linhas de corte.</p>
    <p class="dica" id="ctProg" aria-live="polite"></p>
  </section>
  <div class="ct-grade" id="ctGrade"></div>
  <div class="ct-off" aria-hidden="true"><div class="visor" id="ctVisor"></div></div>`;

  if (!suporta3D()) $("#ctProg").textContent = "Este navegador não desenha 3D (WebGL): os cartões sairão sem a foto do modelo.";
  let visor = null, gerando = false, cartoes = [], cancelado = false;
  const [logo, qrMod] = await Promise.all([carregarImg("geptec-circulo.png"), import("../vendor/qrcode/qrcode.js")]);
  const qrcode = qrMod.default;

  async function gerar(){
    if (gerando) return;
    gerando = true; cancelado = false;
    cartoes.forEach(c => URL.revokeObjectURL(c.url)); cartoes = [];
    $("#ctGrade").innerHTML = ""; $("#ctImp").disabled = $("#ctTodos").disabled = true;
    const lista = $("#ctNivel").value === "todas" ? D.moleculas : D.moleculas.filter(m => m.destaque_medio);
    const dest = $("#ctDest").value;
    await document.fonts.ready;
    if (!visor && suporta3D()) visor = new Visor($("#ctVisor"), { controles: false });
    for (let i = 0; i < lista.length && !cancelado; i++) {
      const m = lista[i];
      $("#ctProg").textContent = `Gerando cartão ${i + 1} de ${lista.length}: ${m.formula}…`;
      const foto = visor ? await fotoMolecula(visor, m) : null;
      const cv = desenharCartao(m, { foto, logo, dest, base, qrcode });
      const blob = await new Promise(r => cv.toBlob(r, "image/png"));
      const url = URL.createObjectURL(blob), nome = `geomol-quest-cartao-${m.id}.png`;
      cartoes.push({ url, nome, blob });
      const fig = document.createElement("figure");
      fig.className = "ct-card";
      fig.innerHTML = `<img src="${url}" alt="Cartão de ${esc(m.nome)} (${esc(m.formula)}): geometria ${esc(m.geo_molecular.nome)}, com QR Code para ${dest === "ambos" ? "RA e RV" : dest.toUpperCase()}">
        <figcaption><b>${esc(m.formula)}</b> ${esc(m.nome)} <a class="btn peq" href="${url}" download="${nome}">⬇️ PNG</a></figcaption>`;
      $("#ctGrade").appendChild(fig);
    }
    gerando = false;
    if (cancelado) return;
    $("#ctProg").textContent = `${cartoes.length} cartões prontos.`;
    $("#ctImp").disabled = $("#ctTodos").disabled = !cartoes.length;
  }

  $("#ctGerar").onclick = gerar;
  $("#ctImp").onclick = () => { document.body.classList.add("imprimindo-cartoes"); window.print(); setTimeout(() => document.body.classList.remove("imprimindo-cartoes"), 600); };
  $("#ctTodos").onclick = async () => {
    const b = $("#ctTodos"); b.disabled = true; b.textContent = "⏳ Montando o ZIP…";
    try { baixar(await montarZip(cartoes), "geomol-quest-cartoes-qr.zip"); toast(`ZIP com ${cartoes.length} cartões baixado.`, "ok"); }
    catch (e) { toast("Não foi possível montar o ZIP: " + esc(e.message), "erro"); }
    b.disabled = false; b.textContent = "⬇️ Baixar todos (ZIP)";
  };
  gerar();

  return { desmontar(){ cancelado = true; if (visor) visor.destruir(); cartoes.forEach(c => URL.revokeObjectURL(c.url)); } };
}

/* foto do modelo 3D (fundo transparente; o cartão desenha o fundo escuro) */
async function fotoMolecula(visor, m){
  visor.mostrar(m, { rotulos: true, angulos: false, poliedro: "nenhum", dipolo: false, pares: true });
  visor.pivo.rotation.set(0, 0, 0);
  visor.enquadrar();
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  return carregarImg(visor.imagemPNG());
}

function desenharCartao(m, { foto, logo, dest, base, qrcode }){
  const cv = document.createElement("canvas");
  cv.width = Math.round(LARG * MM); cv.height = Math.round(ALT * MM);
  const c = cv.getContext("2d");
  c.scale(MM, MM);
  c.fillStyle = "#fff"; c.fillRect(0, 0, LARG, ALT);

  // moldura do cartão
  const x0 = 4, y0 = 4, w = LARG - 8, h = ALT - 8;
  ret(c, x0, y0, w, h, 5); c.fillStyle = COR.papel; c.fill();
  c.lineWidth = 0.7; c.strokeStyle = COR.tinta; c.stroke();

  // faixa do título
  c.save(); ret(c, x0, y0, w, 17, 5); c.clip();
  c.fillStyle = COR.pri; c.fillRect(x0, y0, w, 17); c.restore();
  c.beginPath(); c.moveTo(x0, y0 + 17); c.lineTo(x0 + w, y0 + 17); c.stroke();
  c.fillStyle = "#fff"; c.font = `800 6px ${FT}`; c.textBaseline = "alphabetic";
  c.fillText("GeoMol Quest", x0 + 5, y0 + 8.6);
  c.font = `700 2.7px ${FC}`; c.fillText("GEOMETRIA MOLECULAR · RA · RV · GEPTEC/IFAL", x0 + 5, y0 + 13.2);
  if (logo) { c.save(); c.beginPath(); c.arc(x0 + w - 9.5, y0 + 8.5, 6.4, 0, 2 * Math.PI); c.fillStyle = "#fff"; c.fill(); c.lineWidth = 0.5; c.stroke(); c.clip();
    c.drawImage(logo, x0 + w - 15.5, y0 + 2.5, 12, 12); c.restore(); }

  // fórmula e nome
  c.fillStyle = COR.tinta; c.textAlign = "center";
  formulaNoCanvas(c, m.formula, LARG / 2, y0 + 31, 12, 800, FT);
  c.font = `700 4px ${FC}`; linhas(c, m.nome, w - 10).slice(0, 2).forEach((l, i) => c.fillText(l, LARG / 2, y0 + 37 + i * 4.6));

  // foto do modelo 3D sobre "tela" escura
  const fy = y0 + 43, fh = 40;
  ret(c, x0 + 5, fy, w - 10, fh, 3);
  const gr = c.createRadialGradient(LARG / 2, fy + fh * 0.4, 2, LARG / 2, fy + fh / 2, 50);
  gr.addColorStop(0, "#22345f"); gr.addColorStop(1, COR.tinta);
  c.fillStyle = gr; c.fill(); c.lineWidth = 0.6; c.stroke();
  if (foto) {
    const r = Math.min((w - 12) / foto.width, (fh - 2) / foto.height), fw = foto.width * r, fhh = foto.height * r;
    c.save(); ret(c, x0 + 5, fy, w - 10, fh, 3); c.clip();
    c.drawImage(foto, LARG / 2 - fw / 2, fy + fh / 2 - fhh / 2, fw, fhh); c.restore();
  }

  // dados
  c.textAlign = "left";
  let y = fy + fh + 6;
  const dado = (rot, val, cor) => {
    c.fillStyle = cor; c.fillRect(x0 + 5, y - 3.1, 1.2, 4);
    c.fillStyle = COR.tinta2; c.font = `700 2.7px ${FC}`; c.fillText(rot, x0 + 8, y - 0.9);
    // o valor precisa caber na coluna (metade do cartão): diminui a fonte e, no limite, corta com "…"
    const larg = w / 2 - 13;
    let tam = 3.6, txt = String(val);
    c.font = `800 ${tam}px ${FC}`;
    while (c.measureText(txt).width > larg && tam > 2.5) { tam -= 0.1; c.font = `800 ${tam.toFixed(1)}px ${FC}`; }
    while (c.measureText(txt).width > larg && txt.length > 4) txt = txt.slice(0, -2) + "…";
    c.fillStyle = COR.tinta; c.fillText(txt, x0 + 8, y + 3);
  };
  dado("GEOMETRIA MOLECULAR", m.geo_molecular.nome, COR.rosa);
  c.save(); c.translate(w / 2, 0); dado("GEOMETRIA ELETRÔNICA", m.geo_eletronica.nome, COR.ceu); c.restore();
  y += 9;
  dado("NOTAÇÃO AXE", m.axe || "—", COR.sol);
  c.save(); c.translate(w / 2, 0);
  dado("POLARIDADE", m.polaridade ? (m.polaridade.polar ? "polar" : "apolar") : "—", COR.pri); c.restore();

  // QR Codes
  const qy = y + 6.5, qs = 25;
  const alvos = dest === "ambos" ? [["ra", "Realidade Aumentada"], ["rv", "Realidade Virtual"]] : [[dest, dest === "ra" ? "Realidade Aumentada" : "Realidade Virtual"]];
  const xs = alvos.length === 2 ? [x0 + 9, x0 + w - 9 - qs] : [LARG / 2 - qs / 2];
  alvos.forEach(([tipo, rot], i) => {
    const q = qrcode(0, "M"); q.addData(`${base}#/${tipo}/${m.id}`); q.make();
    desenharQR(c, q, xs[i], qy, qs);
    c.textAlign = "center"; c.fillStyle = COR.tinta; c.font = `800 2.8px ${FC}`;
    c.fillText((tipo === "ra" ? "📱 " : "🥽 ") + rot, xs[i] + qs / 2, qy + qs + 3.4);
    // o botão a tocar na página que o código abre
    botao(c, tipo === "ra" ? "📷 Câmera sobreposta" : "🥽 Óculos VR Box", xs[i] + qs / 2, qy + qs + 7.4);
  });
  c.fillStyle = COR.tinta2; c.font = `600 2.5px ${FC}`; c.textAlign = "center";
  // passo a passo: entre os dois códigos ou, com um só, à esquerda dele
  const px = alvos.length === 2 ? LARG / 2 : x0 + 20;
  [["1. Leia o código", 800], ["com a câmera", 600], ["do celular.", 600], null, ["2. Na página,", 800], ["toque no botão", 600], ["amarelo indicado.", 600]]
    .forEach((l, i) => { if (!l) return; c.font = `${l[1]} 2.6px ${FC}`; c.fillText(l[0], px, qy + 4 + i * 3.3); });

  // linhas de corte (fora da moldura)
  c.strokeStyle = "#9aa1b5"; c.lineWidth = 0.2; c.setLineDash([1.2, 1.2]);
  c.strokeRect(0.3, 0.3, LARG - 0.6, ALT - 0.6);
  return cv;
}

/* nome do botão da página, como uma pílula amarela centrada em x */
function botao(c, txt, x, y){
  c.font = `800 2.6px ${FC}`;
  const l = c.measureText(txt).width + 3;
  ret(c, x - l / 2, y - 3, l, 4.2, 1.2); c.fillStyle = "#fff3c4"; c.fill(); c.lineWidth = 0.3; c.strokeStyle = "#d79b00"; c.stroke();
  c.fillStyle = COR.tinta; c.fillText(txt, x, y);
}
function desenharQR(c, q, x, y, tam){
  const n = q.getModuleCount(), mg = 2, cel = tam / (n + mg * 2);
  c.fillStyle = "#fff"; c.fillRect(x, y, tam, tam);
  c.lineWidth = 0.4; c.strokeStyle = COR.tinta; c.strokeRect(x, y, tam, tam);
  c.fillStyle = "#000";
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++)
    if (q.isDark(r, k)) c.fillRect(x + (k + mg) * cel, y + (r + mg) * cel, cel + 0.02, cel + 0.02);
}
function ret(c, x, y, w, h, r){
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function linhas(c, t, larg){
  const out = []; let a = "";
  String(t).split(/\s+/).forEach(p => { const n = a ? a + " " + p : p; if (c.measureText(n).width > larg && a) { out.push(a); a = p; } else a = n; });
  if (a) out.push(a);
  return out;
}
const carregarImg = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
