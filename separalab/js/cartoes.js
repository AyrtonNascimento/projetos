/* SeparaLab 360° · cartões com QR Code para imprimir: cada técnica de separação (ficha, cena 3D, RA e RV)
   e cada área da plataforma. O QR é gerado no próprio navegador com a biblioteca do LABQUIM. */
import { $, esc, t } from "./util.js?v=20261225w";
import { METODOS, PROPRIEDADES } from "./metodos.js?v=20261225w";
import { FICHAS } from "./fichas.js?v=20261225w";
import { imprimir } from "./relatorio.js?v=20261225w";
import qrcode from "../../vidrariasequipamentos/lib/qrcode/qrcode.js";

/* no computador de teste o endereço local não serviria no celular: usa o endereço público */
const BASE = /^(localhost|127\.|\[::1\]|192\.168\.|10\.)/.test(location.hostname) || location.protocol === "file:"
  ? "https://institutoidv.org/geptec/separalab/" : location.origin + location.pathname.replace(/[^/]*$/, "");
const link = rota => BASE + "#/" + rota;

const AREAS = [
  ["materia", "🧱", "Matéria e suas transformações", "Matéria, corpo, objeto, estados físicos, propriedades e fenômenos físicos e químicos."],
  ["substancias", "⚛️", "Substâncias puras e misturas", "Substâncias simples e compostas, misturas homogêneas e heterogêneas, coloides e azeótropos."],
  ["fases", "🧪", "Fases e Componentes", "Sistema, fase, componente e interface; quantas fases e quantos componentes há em cada sistema."],
  ["propriedades", "📏", "Propriedades físicas", "Densidade, solubilidade, temperaturas de fusão e ebulição e outras propriedades usadas para separar."],
  ["mixbuilder", "🥣", "MixBuilder", "Construa misturas, agite, aqueça, resfrie e classifique o sistema com o FaseCheck."],
  ["simular", "🌡️", "Simular", "Mudanças de estado e curvas de aquecimento e resfriamento."],
  ["processos", "🔬", "Processos de separação", "As técnicas de separação com ficha, cena 3D, realidade aumentada e realidade virtual."],
  ["comparador", "⚖️", "Comparador de métodos", "Compare tempo, energia, pureza e resíduos de cada técnica."],
  ["destilacao", "🔥", "Destilação guiada", "Monte e conduza uma destilação simples passo a passo."],
  ["separaflow", "🧩", "SeparaFlow", "Monte a sequência de separação em blocos e execute no laboratório virtual."],
  ["missoes", "🎯", "Missões científicas", "Desafios com mais de uma solução: água limpa, reciclagem, refinaria, salina e outros."],
  ["vidrarias", "🧫", "Vidrarias 3D · RA · RV", "As vidrarias e os equipamentos do LABQUIM em 3D, na sua mesa (RA) e em RV."],
  ["laboratorios", "🏭", "Laboratórios temáticos", "Refinaria, salina, estação de tratamento de água, separação do ar e outros."],
  ["quiz", "❓", "Quiz", "Questões do material didático e questões autorais, com explicação."]
];

/* QR com o símbolo do GEPTEC no centro: correção de erro H (até 30%); o símbolo cobre ~6% da área */
const LOGO = new URL("../../geptec/geptec-circulo.png", import.meta.url).href, LOGO_H = new URL("../../geptec/geptec-horizontal.png", import.meta.url).href;
function qrSvg(txt, rot){
  const q = qrcode(0, "H"); q.addData(txt); q.make();
  const n = q.getModuleCount(), m = n + 8, c0 = m / 2, L = n * .24; let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + 4} ${r + 4}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m} ${m}" role="img" aria-label="QR Code: ${esc(rot)}"><rect width="${m}" height="${m}" fill="#fff"/><path d="${d}" fill="#000" shape-rendering="crispEdges"/>
    <circle cx="${c0}" cy="${c0}" r="${L / 2 + .9}" fill="#fff"/><image href="${LOGO}" x="${c0 - L / 2}" y="${c0 - L / 2}" width="${L}" height="${L}"/></svg>`;
}

const corte = s => s.length > 170 ? s.slice(0, s.lastIndexOf(" ", 165)) + "…" : s;
function itens(){
  const proc = Object.values(METODOS).filter(m => FICHAS[m.id]).map(m => ({
    id: "p:" + m.id, grupo: "proc", rota: "processo/" + encodeURIComponent(m.id), emoji: "🔬", nome: m.nome,
    selo: [m.material ? "Tópico 5" : "", FICHAS[m.id].virtual ? "só virtual" : "", m.tipo === "hom" ? "mistura homogênea" : "mistura heterogênea"].filter(Boolean),
    prop: m.props.map(p => PROPRIEDADES[p]).join(", "), texto: corte(t(FICHAS[m.id].conceito)), mat: m.material, tipo: m.tipo }));
  const areas = AREAS.map(([r, e, nome, txt]) => ({ id: "a:" + r, grupo: "area", rota: r, emoji: e, nome, selo: ["área"], prop: "", texto: txt }));
  return [...proc, ...areas];
}

const cartaoHtml = x => `<article class="qr-cartao">
  <div class="qr-qr">${qrSvg(link(x.rota), x.nome)}</div>
  <div class="qr-txt"><p class="qr-marca"><img src="${LOGO_H}" alt="GEPTEC"><span>SeparaLab 360°</span></p><h3>${x.emoji} ${esc(x.nome)}</h3>
    ${x.selo.length ? `<p class="qr-selos">${x.selo.map(s => `<span>${esc(s)}</span>`).join("")}</p>` : ""}
    ${x.prop ? `<p class="qr-prop"><b>Propriedade:</b> ${esc(x.prop)}</p>` : ""}<p class="qr-desc">${esc(x.texto)}</p>
    <p class="qr-acao">📱 Aponte a câmera${x.grupo === "proc" ? ": ficha, cena 3D, RA e RV" : ""}</p></div></article>`;

export function montar(el){
  const TODOS = itens(), marcados = new Set(TODOS.map(x => x.id));
  el.innerHTML = `<h1>🔳 Cartões com QR Code</h1>
    <p>Imprima e espalhe pela sala ou pela bancada: ao apontar a câmera do celular, o estudante abre direto a técnica (com a ficha, a cena 3D, a realidade aumentada e a RV) ou a área da plataforma.</p>
    <section class="painel qr-ctl">
      <label>Mostrar <select id="qrGrupo"><option value="proc">Processos de separação</option><option value="area">Áreas da plataforma</option><option value="todos">Tudo</option></select></label>
      <label>Filtro <select id="qrFiltro"><option value="">todos</option><option value="t5">só do Tópico 5</option><option value="het">misturas heterogêneas</option><option value="hom">misturas homogêneas</option></select></label>
      <label>Buscar <input id="qrBusca" type="search" placeholder="ex.: destilação"></label>
      <label>Tamanho <select id="qrTam"><option value="8">até 8 por folha</option><option value="2">2 por folha (grandes, para a bancada)</option></select></label>
      <div class="linha"><button class="bt" id="qrTodos">Marcar todos</button><button class="bt" id="qrNenhum">Desmarcar todos</button>
        <button class="bt pri" id="qrPdf">🖨️ Imprimir / PDF</button></div>
      <p class="dica" id="qrConta" role="status"></p>
      <p class="dica">Os QR apontam para <b>${esc(BASE)}</b>. A impressão abre o diálogo do navegador: escolha “Salvar como PDF” ou a impressora. Use papel A4 e recorte na linha tracejada.</p>
    </section>
    <div class="qr-grade" id="qrGrade"></div>`;
  const visiveis = () => {
    const g = $("#qrGrupo", el).value, f = $("#qrFiltro", el).value, b = $("#qrBusca", el).value.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return TODOS.filter(x => (g === "todos" || x.grupo === g) && (!f || x.grupo !== "proc" || (f === "t5" ? x.mat : x.tipo === f))
      && (!b || (x.nome + " " + x.prop).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(b)));
  };
  const desenhar = () => {
    const V = visiveis();
    $("#qrGrade", el).innerHTML = V.map(x => `<label class="qr-item${marcados.has(x.id) ? "" : " fora"}"><input type="checkbox" data-id="${x.id}" ${marcados.has(x.id) ? "checked" : ""} aria-label="Incluir o cartão ${esc(x.nome)}">${cartaoHtml(x)}</label>`).join("") || `<p class="vazio">Nenhum cartão com esse filtro.</p>`;
    const n = V.filter(x => marcados.has(x.id)).length;
    $("#qrConta", el).textContent = `${n} de ${V.length} cartões marcados para imprimir (${Math.ceil(n / +$("#qrTam", el).value) || 0} folha(s)).`;
  };
  $("#qrGrade", el).onchange = e => { const c = e.target.closest("input[data-id]"); if (!c) return; c.checked ? marcados.add(c.dataset.id) : marcados.delete(c.dataset.id); desenhar(); };
  ["#qrGrupo", "#qrFiltro", "#qrTam"].forEach(s => $(s, el).onchange = desenhar);
  $("#qrBusca", el).oninput = desenhar;
  $("#qrTodos", el).onclick = () => { visiveis().forEach(x => marcados.add(x.id)); desenhar(); };
  $("#qrNenhum", el).onclick = () => { visiveis().forEach(x => marcados.delete(x.id)); desenhar(); };
  $("#qrPdf", el).onclick = () => {
    const L = visiveis().filter(x => marcados.has(x.id));
    if (!L.length) { $("#qrConta", el).textContent = "Marque ao menos um cartão para imprimir."; return; }
    const tam = $("#qrTam", el).value;
    imprimir({ titulo: "Cartões com QR Code", subtitulo: `${L.length} cartão(ões) · recorte na linha tracejada`, corpo: `<div class="qr-grade qr-imp q${tam}">${L.map(cartaoHtml).join("")}</div>`, arquivo: "separalab-cartoes-qr" });
  };
  desenhar();
}
