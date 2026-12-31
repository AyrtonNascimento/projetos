/* RadioLab 3D · Universo Nuclear (V1.1): as cenas 3D numa página só, cada uma com RA (câmera do aparelho ou WebXR na mesa)
   e RV (tela cheia, óculos de papelão, giroscópio ou óculos VR). O que ainda não existe aparece como "em desenvolvimento". */
import { esc } from "../../geometriamolecular/js/util.js";

export const EXEMPLOS = ["u-238", "ra-226", "rn-222", "bi-212", "pa-234m", "c-14", "f-18", "k-40", "co-60", "am-241"];

export function montar(el, ctx){
  const D = ctx.D, palcos = [];
  el.innerHTML = `
  <div class="cab"><h1>Universo Nuclear</h1><p>Os núcleos, as emissões e as séries em 3D. Cada cena abre em <b>Realidade Aumentada</b> (📷 RA: o modelo sobre a imagem da câmera ou, em aparelhos com WebXR, em cima da mesa) e em <b>Realidade Virtual</b> (🥽 RV: tela cheia no espaço, com óculos de papelão, giroscópio ou óculos VR). O botão ✕ Sair fica sempre visível.</p></div>
  <p class="dica">Os modelos são representações didáticas: não são imagens reais do núcleo e não reproduzem a escala nem a estrutura quântica. A câmera é usada só no aparelho; nenhuma imagem é enviada ou guardada.</p>
  <h2>O núcleo e as emissões</h2><div class="c3d-slot" id="u-nuc"></div>
  <h2>As séries radioativas</h2><div class="c3d-slot" id="u-ser"></div>
  <h2>A carta dos nuclídeos</h2><div class="c3d-slot" id="u-carta"></div>
  <section class="painel" style="margin-top:22px"><h2>Ainda em desenvolvimento</h2><ul>
    <li>Cartões impressos com marcador (ArUco e QR Code), para ver o núcleo sobre a carta: entram na V6.0, sobre as <a href="#/cartas">cartas digitais</a> que já existem desde a V2.0.</li>
    <li>As salas do Universo Nuclear VR (museu, galeria dos cientistas, observatório da meia-vida, aplicações médicas e industriais): V6.0.</li>
    <li>Quick Look no iPhone (modelo para a mesa sem WebXR): V6.0.</li></ul></section>`;
  import("./cenas3d.js").then(async C => {
    const { montarCena } = await import("./palco3d.js");
    if (!el.isConnected) return;
    palcos.push(montarCena(el.querySelector("#u-nuc"), { titulo: "O núcleo e as emissões", itens: EXEMPLOS.filter(id => D.porId.has(id)).map(id => ({ rot: D.porId.get(id).nome, f: C.cNucleo, a: { D, id } })) }));
    palcos.push(montarCena(el.querySelector("#u-ser"), { titulo: "As séries em 3D", itens: D.series.map(s => ({ rot: s.nome.replace("Série do ", ""), f: C.cSerie, a: { D, sid: s.id } })) }));
    palcos.push(montarCena(el.querySelector("#u-carta"), { titulo: "A carta dos nuclídeos em 3D", itens: [{ rot: "Todos", f: C.cCarta, a: { D } }] }));
  }).catch(e => el.querySelectorAll(".c3d-slot").forEach(s => { s.innerHTML = `<p class="vazio">O 3D não carregou neste aparelho (${esc(e.message)}).</p>`; }));
  return { desmontar(){ palcos.forEach(p => p.destruir()); } };
}
