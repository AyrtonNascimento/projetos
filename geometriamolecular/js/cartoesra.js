/* =========================================================
   GeoMol Quest · Cartões de Realidade Aumentada
   Cartões impressos com marcador: a câmera do celular reconhece o cartão e a molécula 3D
   aparece em pé sobre ele. #/cartoes-ra/ler abre o leitor direto (é o endereço do QR do cartão).
   ========================================================= */
import { $, esc, toast, msgErro } from "./util.js";
import { montarZip, baixar } from "../../zip.js?v=1";
import { abrirLeitor, desenharCartaoRA, imprimirImagens, carregarImg } from "./marcador.js?v=20261220a";

export async function montar(el, ctx, params){
  const { D, G } = ctx;
  el.innerHTML = `
  <div class="tit-linha"><h1>🃏 Cartões de Realidade Aumentada</h1>
    <p class="sub">Aponte a câmera do celular para o cartão impresso e a molécula 3D aparece em cima dele. Gire e incline o cartão para ver todos os lados.</p></div>
  <section class="painel ct-ctrl mk-abrir">
    <button type="button" class="btn pri grande" id="mkLer">📷 Abrir a câmera e apontar para o cartão</button>
    <ol class="lst mk-passos">
      <li>Imprima os cartões abaixo (ou mostre um cartão na tela de outro aparelho).</li>
      <li>Toque no botão acima e permita o uso da câmera.</li>
      <li>Aponte para o <b>quadrado preto</b>. Se não aparecer, aproxime, melhore a luz e evite reflexo no papel.</li>
    </ol>
    <p class="dica">A imagem da câmera é processada só no seu aparelho; nada é gravado nem enviado. Vários cartões podem aparecer ao mesmo tempo.</p>
  </section>
  <section class="painel ct-ctrl">
    <h2>🖨️ Cartões para imprimir</h2>
    <div class="linha-campos">
      <label class="sel">Moléculas<select id="mkNivel">
        <option value="medio">Ensino Médio (${D.moleculas.filter(m => m.destaque_medio).length})</option>
        <option value="todas">Todas (${D.moleculas.length})</option></select></label>
      <button type="button" class="btn" id="mkGerar">Gerar cartões</button>
      <button type="button" class="btn" id="mkImp" disabled>🖨️ Imprimir / PDF</button>
      <button type="button" class="btn" id="mkTodos" disabled>⬇️ Baixar todos (ZIP)</button>
    </div>
    <p class="dica">Saem 4 cartões por folha A4 (10,5 × 14,8 cm). Imprima em tamanho real e, se puder, em papel fosco: brilho atrapalha a leitura.
      Quer os cartões que abrem a molécula pelo QR Code? Eles continuam em <a href="#/cartoes">Cartões com QR Code</a>.</p>
    <p class="dica" id="mkProg" aria-live="polite"></p>
  </section>
  <div class="ct-grade" id="mkGrade"></div>`;

  let leitor = null, cartoes = [], gerando = false, cancelado = false;
  const ler = async () => {
    try { leitor = await abrirLeitor(ctx, { G }); }
    catch (e) { msgErro(new Error("Não foi possível abrir o leitor: " + e.message)); }
  };
  $("#mkLer").onclick = ler;

  const [logo, qr] = await Promise.all([carregarImg("geptec-circulo.png"), import("../vendor/qrcode/qrcode.js")]);
  async function gerar(){
    if (gerando) return;
    gerando = true;
    cartoes.forEach(c => URL.revokeObjectURL(c.url)); cartoes = [];
    $("#mkGrade").innerHTML = ""; $("#mkImp").disabled = $("#mkTodos").disabled = true;
    const lista = $("#mkNivel").value === "todas" ? D.moleculas : D.moleculas.filter(m => m.destaque_medio);
    await document.fonts.ready;
    try {
      for (let i = 0; i < lista.length && !cancelado; i++) {
        const m = lista[i];
        $("#mkProg").textContent = `Gerando cartão ${i + 1} de ${lista.length}: ${m.formula}…`;
        const cv = await desenharCartaoRA(m, { logo, qrcode: qr.default });
        const blob = await new Promise(r => cv.toBlob(r, "image/png"));
        const url = URL.createObjectURL(blob), nome = `geomol-quest-cartao-ra-${m.id}.png`;
        cartoes.push({ url, nome, blob });
        const fig = document.createElement("figure");
        fig.className = "ct-card";
        fig.innerHTML = `<img src="${url}" alt="Cartão de Realidade Aumentada de ${esc(m.nome)} (${esc(m.formula)}), com o marcador para a câmera">
          <figcaption><b>${esc(m.formula)}</b> ${esc(m.nome)} <a class="btn peq" href="${url}" download="${nome}">⬇️ PNG</a></figcaption>`;
        $("#mkGrade").appendChild(fig);
      }
    } catch (e) { msgErro(e); }
    gerando = false;
    if (cancelado) return;
    $("#mkProg").textContent = `${cartoes.length} cartões prontos.`;
    $("#mkImp").disabled = $("#mkTodos").disabled = !cartoes.length;
  }
  $("#mkGerar").onclick = gerar;
  $("#mkNivel").onchange = gerar;
  $("#mkImp").onclick = () => { imprimirImagens(cartoes.map(c => c.url)); toast("Na impressão, escolha tamanho real (100%).", "info"); };
  $("#mkTodos").onclick = async () => {
    const b = $("#mkTodos"); b.disabled = true; b.textContent = "⏳ Montando o ZIP…";
    try { baixar(await montarZip(cartoes), "geomol-quest-cartoes-ra.zip"); toast(`ZIP com ${cartoes.length} cartões baixado.`, "ok"); }
    catch (e) { toast("Não foi possível montar o ZIP: " + esc(e.message), "erro"); }
    b.disabled = false; b.textContent = "⬇️ Baixar todos (ZIP)";
  };
  gerar();
  if (params[0] === "ler") ler();

  return { desmontar(){ cancelado = true; if (leitor) leitor.fechar(); cartoes.forEach(c => URL.revokeObjectURL(c.url)); } };
}
