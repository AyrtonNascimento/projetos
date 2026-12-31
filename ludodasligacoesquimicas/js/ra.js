/* Ludo das Ligações Químicas · leitor dos cartões de RA (#/ra).
   Abre a câmera, acha o marcador do cartão impresso e põe a molécula em 3D em pé sobre ele. */
import { $, esc } from "./util.js";
import { abrirLeitor } from "./leitorra.js";
import { catalogo } from "./moleculas.js";

export async function montar(el){
  el.innerHTML = `<section class="pagina"><h1>Leitor de Realidade Aumentada</h1>
    <p class="lead">Imprima os <a href="#/cartoesra">cartões de RA</a>, toque em <b>Abrir a câmera</b> e aponte para o quadrado preto do cartão. A molécula aparece em pé sobre o papel, e você pode girar e inclinar o cartão para vê-la de todos os lados. Dá para ler vários cartões ao mesmo tempo.</p>
    <div class="cartao mk-ab"><p><button type="button" class="bt" id="rA">📷 Abrir a câmera</button> <a class="bt sec" href="#/cartoesra">🖨 Imprimir os cartões</a> <a class="bt sec" href="#/moleculas">🧬 Moléculas sem câmera</a></p>
      <p class="mini" id="rM" role="status"></p>
      <ul class="mini mk-dicas"><li>Use luz boa e evite reflexo no papel.</li><li>O marcador precisa aparecer inteiro, com a borda branca em volta.</li><li>Nada é gravado nem enviado: a imagem da câmera fica só no aparelho.</li></ul></div></section>`;
  let leitor = null, saiu = false;
  $("#rA", el).onclick = async () => {
    const b = $("#rA", el), m = $("#rM", el); b.disabled = true; m.textContent = "Abrindo a câmera…";
    try { leitor = await abrirLeitor({ catalogo }); if (!saiu) m.textContent = ""; }
    catch (e) { if (!saiu) m.innerHTML = `Não foi possível abrir a câmera: ${esc(e.message)} Sem câmera, veja as moléculas em <a href="#/moleculas">Moléculas em 3D</a>.`; }
    b.disabled = false;
  };
  return { desmontar(){ saiu = true; if (leitor) leitor.fechar(); } };
}
