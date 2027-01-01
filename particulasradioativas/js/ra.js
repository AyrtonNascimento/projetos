/* RadioLab 3D · RadioLab RA (V6.0, #/ra e #/ra/<id>).
   Leitor dos cartões impressos (marcadores ArUco próprios), modo experimental de duas cartas (núcleo + emissão),
   seleção manual equivalente para quem não tem câmera ou não consegue ler as duas cartas juntas, e Quick Look no iPhone.
   A câmera é processada só no aparelho: nada é gravado nem enviado. */
import { esc } from "../../geometriamolecular/js/util.js";
import { opcoesNuclideos } from "./modelos.js";
import { EMISSAO, transformar, modoDa } from "./leitorra.js";

const $ = (q, r) => r.querySelector(q);
const temQuickLook = () => { const a = document.createElement("a"); return !!(a.relList && a.relList.supports && a.relList.supports("ar")); };

export function montar(el, ctx, [id0]){
  const D = ctx.D, inicial = D.porId.has(id0) ? id0 : "u-238";
  el.innerHTML = `
  <div class="cab"><h1>RadioLab RA</h1><p>Imprima os <a href="#/cartoesra">cartões de RA</a>, toque em <b>Abrir a câmera</b> e aponte para o quadrado preto do cartão.
  O núcleo (ou a emissão) aparece em pé sobre o papel. Ponha uma carta de núcleo e uma de emissão lado a lado: se aquela emissão for um modo de decaimento do núcleo, ele vira o produto.</p></div>
  <p class="dica">Os modelos são representações didáticas, fora de escala. A imagem da câmera é processada só neste aparelho: nada é gravado nem enviado.</p>
  <section class="painel"><h2>📷 Com a câmera</h2>
    <p class="ra-bts"><button type="button" class="btn" id="raA">📷 Abrir a câmera</button> <a class="btn sec" href="#/cartoesra">🖨 Imprimir os cartões</a></p>
    <p class="dica" id="raM" role="status"></p>
    <ul class="ra-dicas"><li>Use luz boa e evite reflexo no papel.</li><li>O marcador precisa aparecer inteiro, com a borda branca em volta.</li>
      <li>Duas cartas (modo experimental): uma de núcleo e uma de emissão, as duas inteiras na imagem.</li></ul></section>
  <section class="painel"><h2>🖐 Sem câmera ou com uma carta só</h2>
    <p>Escolha o núcleo e a emissão: é o mesmo que pôr as duas cartas na mesa.</p>
    <div class="ra-sel"><label>Núcleo <select id="raN">${opcoesNuclideos(D, inicial)}</select></label>
      <label>Emissão <select id="raE"><option value="">(só o núcleo)</option>${Object.entries(EMISSAO).map(([k, e]) => `<option value="${k}">${esc(e.s)} · ${esc(e.nome)}</option>`).join("")}</select></label></div>
    <p class="ra-res" id="raR" aria-live="polite"></p>
    <div class="c3d-slot" id="raP"></div>
    <p class="ra-bts"><button type="button" class="btn sec" id="raQ" hidden>🍎 Ver na mesa (Quick Look)</button></p>
    <p class="dica" id="raQm"></p></section>`;
  let leitor = null, saiu = false, palco = null, C = null;
  $("#raA", el).onclick = async () => { document.dispatchEvent(new CustomEvent("radiolab:uso", { detail: "ra" })); /* V9.0: conta o uso da RA */
    const b = $("#raA", el), m = $("#raM", el); b.disabled = true; m.textContent = "Abrindo a câmera…";
    try { const { abrirLeitor } = await import("./leitorra.js"); leitor = await abrirLeitor({ D }); if (!saiu) m.textContent = ""; }
    catch (e) { if (!saiu) m.innerHTML = `Não foi possível abrir a câmera: ${esc(e.message)} Use a escolha manual abaixo.`; }
    b.disabled = false;
  };
  function atualizar(){
    if (!C || saiu) return;
    const n = D.porId.get($("#raN", el).value), em = $("#raE", el).value;
    let itens, texto = "";
    if (em) { const r = transformar(D, C, n, em); texto = r.texto; const m = modoDa(n, em); itens = m ? [{ rot: `${n.nome} + ${EMISSAO[em].s}`, f: C.cTransformacao, a: { D, id: n.id, tipo: m.tipo } }] : [{ rot: n.nome, f: C.cNucleo, a: { D, id: n.id } }]; }
    else { itens = [{ rot: n.nome, f: C.cNucleo, a: { D, id: n.id } }]; texto = `${n.nome}: ${n.Z} prótons e ${n.N} nêutrons${n.estavel ? " (estável)" : ""}.`; }
    $("#raR", el).textContent = texto;
    if (palco) palco.trocar(itens); else import("./palco3d.js").then(({ montarCena }) => { if (!saiu) palco = montarCena($("#raP", el), { titulo: "Núcleo e emissão", itens }); });
    history.replaceState(null, "", "#/ra/" + n.id);
  }
  $("#raN", el).onchange = atualizar; $("#raE", el).onchange = atualizar;
  import("./cenas3d.js").then(m => { C = m; atualizar(); }).catch(e => { $("#raR", el).textContent = "O 3D não carregou neste aparelho: " + e.message; });
  /* Quick Look (iPhone e iPad): o núcleo escolhido em USDZ, para pôr na mesa sem WebXR */
  if (temQuickLook()) $("#raQ", el).hidden = false;
  else $("#raQm", el).textContent = "No iPhone e no iPad aparece aqui o botão Quick Look, para pôr o núcleo na mesa. Neste aparelho, use a câmera ou o botão RA do visor acima.";
  $("#raQ", el).onclick = async () => {
    const b = $("#raQ", el); b.disabled = true; b.textContent = "Preparando…";
    try {
      const u = URL.createObjectURL(await usdz(D.porId.get($("#raN", el).value)));
      const a = document.createElement("a"); a.rel = "ar"; a.href = u; a.appendChild(document.createElement("img")); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
    } catch (e) { $("#raQm", el).textContent = "Não foi possível preparar o modelo: " + e.message; }
    b.disabled = false; b.textContent = "🍎 Ver na mesa (Quick Look)";
  };
  return { desmontar(){ saiu = true; if (leitor) leitor.fechar(); if (palco) palco.destruir(); } };
}

/* o núcleo em USDZ, com uns 15 cm de diâmetro sobre a mesa */
export async function usdz(n){
  const [THREE, C, { USDZExporter }] = await Promise.all([import("three"), import("./cenas3d.js"), import("../../geometriamolecular/vendor/three/addons/exporters/USDZExporter.js")]);
  const cena = new THREE.Scene(), g = C.nucleoGrupo(n); g.traverse(o => { if (o.isSprite) o.visible = false; });
  g.scale.setScalar(0.075 / (g.userData.R || 1)); g.position.y = 0.075; cena.add(g); cena.updateMatrixWorld(true);
  const arr = await new USDZExporter().parseAsync(cena, { quickLookCompatible: true });
  return new Blob([arr], { type: "model/vnd.usdz+zip" });
}
