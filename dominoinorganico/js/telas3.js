/* =========================================================
   Dominó Inorgânico · telas da versão 5.0: Laboratório 3D e cartões de RA
   #/laboratorio            experimentos em etapas (dissociação, ionização, neutralização, óxido + água)
   #/laboratorio/bancada    bancada virtual com as vidrarias do LABQUIM: indicadores, pHmetro, condutividade
   #/laboratorio/ph         escala de pH em tubos de ensaio
   #/laboratorio/pecas      as 28 peças em 3D
   #/cartoes                cartões impressos (QR Code + marcador)   #/cartoes/ler  leitor pela câmera
   Toda cena 3D tem a sua alternativa em 2D/texto, e RA, RV, foto e gravação pelo palco.
   ========================================================= */
import { COMPOSTOS, FUNCOES, ORDEM_FUNCOES, PECAS } from "./dados.js?v=20261226g";
import { ENSAIOS, FORMULAS_LAB, TESTES, LUZ_TXT, caraterPH, phTxt, conclusao, EXPERIMENTOS, experimento, CARTOES } from "./lab.js?v=20261226g";
import { PH, INDICADORES, corIndicador } from "./quimica.js?v=20261226g";
import * as L3 from "./lab3d.js?v=20261226g";
import * as MESA from "./mesa3d.js?v=20261226g";
import * as MOL from "./mol3d.js?v=20261226g";
import * as CT from "./cartoes.js?v=20261226g";

let C = null;
export function iniciar(ctx) { C = ctx; }
const $ = (s, el = document) => el.querySelector(s);
const escH = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const B = f => f.replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]);
const temWebGL = () => { try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { return false; } };
let palco = null, P3 = null, urlsCartoes = [];
export function parar() { if (palco) { palco.destruir(); palco = null; } }
async function novoPalco(el, rotulo) {
  parar(); P3 = await MESA.carregarP3();
  palco = new P3.Palco(el, { estrelas: false, rotuloAria: rotulo });
  return palco;
}
const ler = t => C && C.ler && C.ler(t);

const ABAS = [["", "⚗️ Experimentos"], ["bancada", "🧪 Bancada (LABQUIM)"], ["ph", "🌈 Escala de pH"], ["pecas", "🁫 Peças em 3D"]];
function topo(aba) {
  return `<h1>🔬 Laboratório 3D</h1>
  <p class="lead">Veja por dentro o que acontece com ácidos, bases, sais e óxidos na água. Toda cena gira com o dedo ou o mouse, abre em RA e RV e tem a versão em 2D e em texto.</p>
  <nav class="lab-abas" aria-label="Partes do laboratório">${ABAS.map(([k, t]) => `<a class="bt mini" href="#/laboratorio${k ? "/" + k : ""}" ${k === aba ? 'aria-current="page"' : ""}>${t}</a>`).join("")}
   <a class="bt mini" href="#/cartoes">🃏 Cartões com QR e RA</a></nav>`;
}

export function telaLaboratorio(rota) {
  const aba = ["bancada", "ph", "pecas"].includes(rota[1]) ? rota[1] : "";
  if (aba === "bancada") return telaBancada(rota);
  if (aba === "ph") return telaPH();
  if (aba === "pecas") return telaPecas();
  return telaExperimentos(rota);
}

/* ---------- experimentos ---------- */
function telaExperimentos(rota) {
  const exp = experimento(rota[2]) || EXPERIMENTOS[0], estado = { k: 0 };
  C.main.innerHTML = `${topo("")}
  <label class="campo">Experimento<select id="expSel">${EXPERIMENTOS.map(e => `<option value="${e.id}" ${e.id === exp.id ? "selected" : ""}>${escH(e.titulo)}</option>`).join("")}</select></label>
  <div class="lab-grade">
    <div><div id="expPalco" ${temWebGL() ? "" : "hidden"}></div><div id="expBarra"></div></div>
    <section class="cartao" aria-label="Etapas">
      <p class="selo">${escH(exp.tipo)}</p><h2 style="margin:.2rem 0">${escH(exp.eq)}</h2>
      <div class="lab-etapas" role="group" aria-label="Etapas">${exp.etapas.map((e, i) => `<button type="button" class="bt mini" data-k="${i}" ${i === 0 ? 'aria-current="step"' : ""}>${i + 1}. ${escH(e.titulo)}</button>`).join("")}</div>
      <div class="lab-texto" id="expTexto" aria-live="polite"></div>
      <p class="linha"><button type="button" class="bt mini" id="expAnt">◀ Etapa anterior</button><button type="button" class="bt mini pri" id="expProx">Próxima etapa ▶</button>
        <button type="button" class="bt mini" id="expAuto" aria-pressed="false">▶ Passar sozinho</button><button type="button" class="bt mini" id="expOuvir">🔊 Ouvir</button></p>
    </section>
  </div>
  <h2>Em 2D: as etapas lado a lado</h2>
  <div class="lab-2d">${L3.expSVG(exp)}</div>
  <p class="dica">Cores dos átomos (padrão CPK) com o símbolo escrito em cada um. Linha cheia: ligação covalente (dupla = duas linhas). Linha tracejada: atração entre íons ou entre o H e o oxigênio da água.</p>`;
  $("#expSel").addEventListener("change", e => { location.hash = "#/laboratorio/exp/" + e.target.value; });
  const mostrarTexto = () => { const e = exp.etapas[estado.k]; $("#expTexto").innerHTML = `<h3>Etapa ${estado.k + 1}: ${escH(e.titulo)}</h3><p>${escH(e.texto)}</p>`;
    C.main.querySelectorAll("[data-k]").forEach(b => { if (+b.dataset.k === estado.k) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); }); };
  const ir = k => { estado.k = Math.max(0, Math.min(exp.etapas.length - 1, k)); mostrarTexto(); estado.irPara && estado.irPara(estado.k, !!(palco && palco.pausado)); };
  C.main.querySelectorAll("[data-k]").forEach(b => b.addEventListener("click", () => ir(+b.dataset.k)));
  $("#expAnt").addEventListener("click", () => ir(estado.k - 1));
  $("#expProx").addEventListener("click", () => ir(estado.k + 1 >= exp.etapas.length ? 0 : estado.k + 1));
  $("#expOuvir").addEventListener("click", () => { const e = exp.etapas[estado.k]; ler(`${exp.titulo}. Etapa ${estado.k + 1}: ${e.titulo}. ${e.texto}`); });
  let auto = null;
  $("#expAuto").addEventListener("click", e => { const b = e.currentTarget, on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", String(on)); b.textContent = on ? "⏸ Parar" : "▶ Passar sozinho";
    clearInterval(auto); if (on) auto = setInterval(() => { if (!document.body.contains(b)) return clearInterval(auto); ir(estado.k + 1 >= exp.etapas.length ? 0 : estado.k + 1); }, 4500); });
  mostrarTexto();
  if (!temWebGL()) return;
  novoPalco($("#expPalco"), exp.titulo).then(p => {
    $("#expBarra").innerHTML = P3.barraPalco({ ra: true, rv: true, falar: true });
    P3.ligarBarra($("#expBarra").firstElementChild, p, { construir: o => L3.construtorExp(P3, exp, { k: estado.k }, { ciclo: true })(o), titulo: exp.titulo, descrever: () => $("#expOuvir").click() });
    p.mostrar(L3.construtorExp(P3, exp, estado)());
  }).catch(x => { $("#expPalco").innerHTML = `<p class="msg">⚠️ O 3D não abriu (${escH(x.message)}). As etapas em 2D estão logo abaixo.</p>`; });
}

/* ---------- bancada ---------- */
function telaBancada(rota) {
  const f0 = FORMULAS_LAB.includes(rota[2]) ? rota[2] : "HCl";
  let f = f0, teste = null, respondeu = false;
  C.main.innerHTML = `${topo("bancada")}
  <p>Escolha uma substância das peças, faça os ensaios e depois diga a função. As vidrarias (béquer, conta-gotas, pHmetro e tubos) são os modelos 3D do <a href="../vidrariasequipamentos/">LABQUIM</a>, do mesmo grupo GEPTEC.</p>
  <label class="campo">Substância<select id="bSel">${PECAS.map(p => p.formula).map(k => `<option value="${k}" ${k === f ? "selected" : ""}>${B(k)} · ${escH(COMPOSTOS[k].nome)}</option>`).join("")}</select></label>
  <div class="testes" role="group" aria-label="Ensaios"><button type="button" class="bt mini" data-t="" aria-pressed="true">🫙 Só na água</button>${TESTES.map(t => `<button type="button" class="bt mini" data-t="${t.id}" aria-pressed="false">${t.icone} ${escH(t.nome)}</button>`).join("")}</div>
  <div class="lab-grade" style="margin-top:.6rem">
    <div><div id="bPalco" ${temWebGL() ? "" : "hidden"}></div><div id="bBarra"></div><p class="msg" id="bLq"></p></div>
    <section class="cartao"><div id="bRes" aria-live="polite"></div>
      <h3>Qual é a função de <span id="bF"></span>?</h3>
      <div class="linha" id="bResp">${ORDEM_FUNCOES.map(k => `<button type="button" class="bt mini" data-f="${k}"><span aria-hidden="true">${FUNCOES[k].simbolo}</span> ${FUNCOES[k].nome}</button>`).join("")}</div>
      <div id="bFeed" aria-live="polite"></div></section>
  </div>`;
  const resultado = () => {
    const e = ENSAIOS[f], r = L3.corDoTeste(f, teste), t = TESTES.find(x => x.id === teste);
    let linha = "";
    if (!teste) linha = `Na água: <b>${e.sol}</b>.${e.solido !== undefined ? " Sobra sólido no fundo do béquer." : ""}`;
    else if (teste === "phmetro") linha = `📟 pHmetro: <b>pH ≈ ${phTxt(e.ph)}</b> (meio ${caraterPH(e.ph)}).`;
    else if (teste === "condutividade") linha = `💡 Lâmpada: <b>${LUZ_TXT[e.luz]}</b>.`;
    else linha = `${t.icone} ${escH(t.nome)}: <b><span class="cor-amostra" style="background:#${(teste === "tornassol" ? r.papel : r.hex).toString(16).padStart(6, "0")}"></span>${escH(r.nome)}</b> → meio ${caraterPH(e.ph)}.`;
    $("#bRes").innerHTML = `<h2 style="margin-top:0">${B(f)} · ${escH(COMPOSTOS[f].nome)}</h2><div class="resultado-lab"><p>${linha}</p><p><b>Na água:</b> ${escH(e.ions)}</p><p>${escH(e.obs)}</p></div>
      <details><summary>Todos os ensaios desta substância (texto)</summary><ul>${INDICADORES.filter(i => i.nome !== "Alaranjado de metila").map(i => `<li>${escH(i.nome)}: ${corIndicador(i, e.ph).cor}</li>`).join("")}
       <li>pHmetro: pH ≈ ${phTxt(e.ph)} (${caraterPH(e.ph)})</li><li>Condutividade: ${LUZ_TXT[e.luz]}</li><li>Solubilidade: ${e.sol}</li></ul><p class="dica">Valores aproximados, em solução de cerca de 0,1 mol/L a 25 °C (ou saturada, quando a substância é pouco solúvel).</p></details>`;
    $("#bF").textContent = B(f);
  };
  const cena = () => palco && palco.mostrar(L3.construtorBancada(P3, f, teste)(), { manterCamera: true });
  $("#bSel").addEventListener("change", e => { f = e.target.value; respondeu = false; $("#bFeed").innerHTML = ""; resultado(); cena(); });
  C.main.querySelectorAll("[data-t]").forEach(b => b.addEventListener("click", () => { teste = b.dataset.t || null; C.main.querySelectorAll("[data-t]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); resultado(); cena(); }));
  C.main.querySelectorAll("[data-f]").forEach(b => b.addEventListener("click", () => {
    const certo = COMPOSTOS[f].funcao, ok = b.dataset.f === certo;
    $("#bFeed").innerHTML = `<div class="aviso ${ok ? "ok" : "erro"}"><p><b>${ok ? "✅ Isso mesmo!" : `💡 Quase: ${B(f)} é ${FUNCOES[certo].nome.toLowerCase()}.`}</b></p><p>${escH(conclusao(f))}</p></div>`;
    if (ok && !respondeu && C.ganharXP) { C.ganharXP(5); C.salvar && C.salvar(); }
    respondeu = true;
  }));
  resultado();
  if (!temWebGL()) return;
  Promise.all([novoPalco($("#bPalco"), "Bancada do laboratório"), L3.carregarLabquim()]).then(([p]) => {
    $("#bLq").textContent = L3.labquimOk() ? "🧪 Vidrarias 3D do LABQUIM carregadas." : "O LABQUIM não respondeu: a bancada usa um béquer simples.";
    $("#bBarra").innerHTML = P3.barraPalco({ ra: true, rv: true, falar: true });
    P3.ligarBarra($("#bBarra").firstElementChild, p, { construir: o => L3.construtorBancada(P3, f, teste)(o), titulo: () => `Bancada ${f}`, descrever: () => ler($("#bRes").innerText) });
    p.mostrar(L3.construtorBancada(P3, f, teste)());
  }).catch(x => { $("#bPalco").innerHTML = `<p class="msg">⚠️ O 3D não abriu (${escH(x.message)}). Os resultados em texto continuam ao lado.</p>`; });
}

/* ---------- escala de pH ---------- */
function telaPH() {
  const estado = { ph: 7 };
  const doDomino = FORMULAS_LAB.map(f => ({ f, ph: ENSAIOS[f].ph }));
  C.main.innerHTML = `${topo("ph")}
  <div class="lab-grade">
    <div><div id="pPalco" ${temWebGL() ? "" : "hidden"}></div><div id="pBarra"></div></div>
    <section class="cartao">
      <label class="campo">pH: <b id="pV">7</b><input type="range" id="pR" min="0" max="14" step="1" value="7" aria-describedby="pInfo"></label>
      <div class="ph-faixa" aria-hidden="true">${Array.from({ length: 15 }, (_, i) => `<i style="background:${L3.corUniversal(i)}" data-i="${i}">${i}</i>`).join("")}</div>
      <div id="pInfo" aria-live="polite"></div>
    </section>
  </div>
  <p class="dica">Indicador universal: a cor muda aos poucos do vermelho (muito ácido) ao violeta (muito básico). O número e o texto vêm sempre junto da cor. Para ver todos os indicadores, abra <a href="#/aprender/ph">Aprender › Escala de pH</a>.</p>`;
  const mostrar = () => {
    const v = estado.ph; $("#pV").textContent = v; C.main.querySelectorAll(".ph-faixa i").forEach(i => i.classList.toggle("atual", +i.dataset.i === v));
    const dia = PH.filter(x => Math.abs(x.ph - v) <= 0.6), dom = doDomino.filter(x => Math.abs(x.ph - v) <= 0.6);
    $("#pInfo").innerHTML = `<p><b>pH ${v}: meio ${v < 7 ? "ácido" : v > 7 ? "básico" : "neutro"}.</b> ${v < 7 ? `Há mais H₃O⁺ que OH⁻ (cada unidade a menos = 10 vezes mais ácido).` : v > 7 ? "Há mais OH⁻ que H₃O⁺." : "H₃O⁺ e OH⁻ em quantidades iguais."}</p>
      ${dia.length ? `<p>🌍 No dia a dia: ${dia.map(x => escH(x.nome)).join(", ")}.</p>` : ""}
      ${dom.length ? `<p>🁫 Das peças: ${dom.map(x => `<a href="#/laboratorio/bancada/${encodeURIComponent(x.f)}">${B(x.f)}</a>`).join(", ")}.</p>` : ""}`;
  };
  $("#pR").addEventListener("input", e => { estado.ph = +e.target.value; mostrar(); });
  mostrar();
  if (!temWebGL()) return;
  Promise.all([novoPalco($("#pPalco"), "Escala de pH"), L3.carregarLabquim()]).then(([p]) => {
    $("#pBarra").innerHTML = P3.barraPalco({ ra: true, rv: true, falar: true });
    P3.ligarBarra($("#pBarra").firstElementChild, p, { construir: o => L3.construtorPH(P3, estado)(o), titulo: "Escala de pH", descrever: () => ler($("#pInfo").innerText) });
    p.mostrar(L3.construtorPH(P3, estado)());
  }).catch(x => { $("#pPalco").innerHTML = `<p class="msg">⚠️ O 3D não abriu (${escH(x.message)}).</p>`; });
}

/* ---------- as 28 peças ---------- */
function telaPecas() {
  const mesa = PECAS.map(p => ({ id: p.id, lados: [{ tipo: "funcao", valor: p.rotulo }, { tipo: "formula", valor: p.formula }] }));
  C.main.innerHTML = `${topo("pecas")}
  <p>As 28 peças do jogo, em 3D, na ordem dos apêndices do capítulo (peça 1 no canto de cima, à esquerda; as fileiras seguem em zigue-zague). Lembre: a função escrita numa ponta não é a da fórmula da outra ponta.</p>
  <div id="pcPalco" ${temWebGL() ? "" : "hidden"}></div><div id="pcBarra"></div>
  <details><summary>Lista das peças (texto)</summary><ol>${PECAS.map(p => `<li>${FUNCOES[p.rotulo].nome} | ${B(p.formula)}</li>`).join("")}</ol></details>`;
  if (!temWebGL()) return;
  novoPalco($("#pcPalco"), "As 28 peças em 3D").then(p => {
    const cons = MESA.construirMesa(mesa, null, { porLinha: innerWidth < 700 ? 4 : 7 });
    $("#pcBarra").innerHTML = P3.barraPalco({ ra: true, rv: true, falar: false });
    P3.ligarBarra($("#pcBarra").firstElementChild, p, { construir: cons, titulo: "As 28 peças do Dominó Inorgânico" });
    p.mostrar(cons());
  }).catch(x => { $("#pcPalco").innerHTML = `<p class="msg">⚠️ O 3D não abriu (${escH(x.message)}).</p>`; });
}

/* ---------- cartões ---------- */
export function telaCartoes(rota) {
  if (rota[1] === "ler") return telaLeitor();
  C.main.innerHTML = `<h1>🃏 Cartões com QR Code e RA</h1>
  <p class="lead">Um cartão para cada substância das 28 peças. O <b>QR Code</b> abre a molécula no celular (3D, RA e RV). O <b>quadrado preto</b> é um marcador: no leitor, a molécula aparece em pé sobre o cartão e acompanha quando você gira ou inclina.</p>
  <p class="linha"><a class="bt pri" href="#/cartoes/ler">📷 Ler cartão impresso</a><button type="button" class="bt" id="ctImp" disabled>🖨️ Imprimir todos (4 por folha A4)</button><a class="bt" href="#/laboratorio">🔬 Laboratório 3D</a></p>
  <p class="dica">Imprima em tamanho real (10,5 × 14,8 cm), sem “ajustar à página”. O leitor precisa de câmera e de HTTPS. Ilumine bem o cartão e evite reflexo no quadrado.</p>
  <div class="cartoes-grade" id="ctGrade" aria-live="polite"><p>Gerando os cartões…</p></div>`;
  urlsCartoes.forEach(u => URL.revokeObjectURL(u.url)); urlsCartoes = [];
  CT.gerarTodos().then(lista => {
    urlsCartoes = lista; if (!$("#ctGrade")) return;
    $("#ctGrade").innerHTML = lista.map(({ f, url }) => `<figure><img src="${url}" alt="Cartão de ${escH(COMPOSTOS[f].nome)} (${B(f)}), com QR Code e marcador de RA" loading="lazy"><figcaption><a class="bt mini" href="${url}" download="domino-cartao-${CARTOES.indexOf(f) + 1}-${f.replace(/[()]/g, "")}.png">⬇️ ${B(f)}</a></figcaption></figure>`).join("");
    const b = $("#ctImp"); b.disabled = false; b.addEventListener("click", () => CT.imprimirImagens(lista.map(x => x.url)));
  }).catch(x => { $("#ctGrade").innerHTML = `<p class="msg">⚠️ Não foi possível gerar os cartões (${escH(x.message)}).</p>`; });
}
function telaLeitor() {
  C.main.innerHTML = `<h1>📷 Ler cartão impresso</h1>
  <p>Aponte a câmera traseira para o quadrado preto de um cartão do Dominó Inorgânico. A molécula aparece em 3D sobre o cartão.</p>
  <p class="linha"><button type="button" class="bt pri" id="lAbrir">📷 Abrir a câmera</button><a class="bt" href="#/cartoes">🃏 Ver e imprimir os cartões</a></p>
  <p class="dica">A imagem da câmera é usada só no seu aparelho: nada é gravado nem enviado. Sem câmera? Leia o QR Code do cartão ou abra a molécula em <a href="#/aprender/moleculas">Aprender › Moléculas</a>.</p>
  <p class="msg" id="lMsg" aria-live="polite"></p>`;
  $("#lAbrir").addEventListener("click", async () => {
    $("#lMsg").textContent = "Abrindo a câmera…";
    try { await MOL.carregar(); P3 = await MESA.carregarP3();
      await CT.abrirLeitor({ P3, construtor: f => MOL.construtor(f, { rotulos: false }), aoVer: f => { $("#lMsg").textContent = `Cartão reconhecido: ${B(f)}.`; } });
      $("#lMsg").textContent = "";
    } catch (x) { $("#lMsg").textContent = "⚠️ " + x.message; }
  });
}
