/* RadioLab 3D · Universo Nuclear (V1.1 + V6.0): o Universo Nuclear VR (oito salas com pontos, mira e modo sentado)
   e as cenas 3D, cada uma com RA (câmera do aparelho ou WebXR na mesa) e RV (tela cheia, óculos de papelão, giroscópio
   ou óculos VR). #/universo/sala/<sala> abre uma sala direto (é para onde apontam os QR Codes dos cartões).
   Nenhuma atividade obrigatória depende de RV: cada sala tem a lista dos pontos em 2D e em texto. */
import { esc } from "../../geometriamolecular/js/util.js";

export const EXEMPLOS = ["u-238", "ra-226", "rn-222", "bi-212", "pa-234m", "c-14", "f-18", "k-40", "co-60", "am-241"];

export function montar(el, ctx, [modo, sala]){
  const D = ctx.D, palcos = [];
  el.innerHTML = `
  <div class="cab"><h1>Universo Nuclear</h1><p>Visite as salas do <b>Universo Nuclear VR</b> e veja os núcleos, as emissões e as séries em 3D. Cada cena abre em <b>Realidade Aumentada</b> (📷 RA: o modelo sobre a imagem da câmera ou, em aparelhos com WebXR, em cima da mesa) e em <b>Realidade Virtual</b> (🥽 RV: tela cheia, com óculos de papelão, giroscópio ou óculos VR). O botão ✕ Sair fica sempre visível.</p></div>
  <p class="dica">Os modelos são representações didáticas: não são imagens reais do núcleo e não reproduzem a escala nem a estrutura quântica. A câmera é usada só no aparelho; nenhuma imagem é enviada ou guardada.</p>
  <h2 id="u-vr-t">Universo Nuclear VR</h2>
  <p>Escolha uma sala. Para mudar de ponto, toque no anel amarelo, use ◀ ▶ ou, em RV, olhe para o anel por um segundo e meio (a mira fica no centro da tela). Com <b>Sentado, sem deslocamento</b>, a sala não se move: o ponto troca no lugar. Nada pisca e a câmera não gira sozinha.</p>
  <div class="c3d-slot" id="u-vr"></div>
  <p class="dica">Cartões impressos com marcador: <a href="#/cartoesra">imprimir os cartões</a> e abrir o <a href="#/ra">RadioLab RA</a> (no iPhone, com Quick Look).</p>
  <h2>O núcleo e as emissões</h2><div class="c3d-slot" id="u-nuc"></div>
  <h2>As séries radioativas</h2><div class="c3d-slot" id="u-ser"></div>
  <h2>A carta dos nuclídeos</h2><div class="c3d-slot" id="u-carta"></div>`;
  Promise.all([import("./cenas3d.js"), import("./salas.js"), import("./palco3d.js")]).then(([C, S, { montarCena }]) => {
    if (!el.isConnected) return;
    const i0 = Math.max(0, S.SALAS.findIndex(s => modo === "sala" && s.id === sala));
    palcos.push(montarCena(el.querySelector("#u-vr"), { titulo: "Universo Nuclear VR", inicial: i0, itens: S.SALAS.map(s => ({ rot: `${s.ic} ${s.nome}`, f: S.cSala, a: { D, sala: s.id } })) }));
    if (modo === "sala") el.querySelector("#u-vr-t").scrollIntoView({ block: "start" });
    palcos.push(montarCena(el.querySelector("#u-nuc"), { titulo: "O núcleo e as emissões", itens: EXEMPLOS.filter(id => D.porId.has(id)).map(id => ({ rot: D.porId.get(id).nome, f: C.cNucleo, a: { D, id } })) }));
    palcos.push(montarCena(el.querySelector("#u-ser"), { titulo: "As séries em 3D", itens: D.series.map(s => ({ rot: s.nome.replace("Série do ", ""), f: C.cSerie, a: { D, sid: s.id } })) }));
    palcos.push(montarCena(el.querySelector("#u-carta"), { titulo: "A carta dos nuclídeos em 3D", itens: [{ rot: "Todos", f: C.cCarta, a: { D } }] }));
  }).catch(e => el.querySelectorAll(".c3d-slot").forEach(s => { s.innerHTML = `<p class="vazio">O 3D não carregou neste aparelho (${esc(e.message)}).</p>`; }));
  return { desmontar(){ palcos.forEach(p => p.destruir()); } };
}
