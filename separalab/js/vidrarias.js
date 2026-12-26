/* SeparaLab 360° · Vidrarias e equipamentos: acervo do LABQUIM com 3D, RA e RV (reaproveitados, não copiados) */
import { $, $$, esc, embaralhar, pontuar, registrar, aviso } from "./util.js?v=20261226r";
import { ACERVO, painel3D } from "./lab3d.js?v=20261226r";

const BASE = "../vidrariasequipamentos/";
// peças do acervo que aparecem nos processos de separação deste projeto
export const USADAS = ["bequer", "erlenmeyer", "proveta", "balao-destilacao", "balao-fundo-redondo", "condensador", "funil-vidro", "funil-bromo", "funil-buchner",
  "kitassato", "papel-filtro", "suporte", "garra", "argola", "tela", "tripe", "bico-bunsen", "manta", "termometro", "centrifuga", "capsula", "cadinho",
  "vidro-relogio", "bastao", "balanca", "oculos", "luvas", "jaleco", "capela", "agitador", "tubo-ensaio", "placa-petri", "pisseta", "almofariz", "estufa", "dessecador"];
// o que o LABQUIM ainda não tem (citado com honestidade, sem modelo inventado)
const FALTAM = ["Coluna de fracionamento (Vigreux)", "Peneiras granulométricas", "Ímã", "Bomba de vácuo / trompa d'água", "Extrator Soxhlet", "Coluna cromatográfica"];

export function montar(el){
  const todos = ACERVO();
  if (!todos.length) { el.innerHTML = `<h1>⚗️ Vidrarias e equipamentos</h1><p class="feedback erro">O acervo do LABQUIM não carregou. Recarregue a página.</p>`; return; }
  let filtro = "usadas", p3d = null;
  el.innerHTML = `<h1>⚗️ Vidrarias e equipamentos</h1>
    <p class="lead">O acervo, os modelos 3D, a Realidade Aumentada e a Realidade Virtual vêm do <a href="${BASE}index.html" target="_blank" rel="noopener">LABQUIM – Vidrarias e Equipamentos</a>. Escolha uma peça para vê-la girando, colocá-la na mesa com o celular ou entrar numa bancada virtual.</p>
    <div class="chips" role="group" aria-label="Filtro"><button type="button" class="chip" data-f="usadas" aria-pressed="true">Usadas na separação de misturas</button><button type="button" class="chip" data-f="todas" aria-pressed="false">Todo o acervo (${todos.length})</button></div>
    <div id="vdPainel"></div>
    <div class="grade" id="vdGrade"></div>
    <p class="nota">Ainda sem modelo no LABQUIM: ${FALTAM.join(", ")}. Nos processos que os usam, eles aparecem apenas em desenho e descrição.</p>
    <section class="painel"><h2 style="margin-top:0">🎯 Reconheça a vidraria</h2><p class="dica">Veja a foto e escolha o nome. Conta para o painel em “Identificação de vidrarias”.</p><div id="vdJogo"></div></section>`;
  const desenhar = () => {
    const lista = filtro === "usadas" ? todos.filter(m => USADAS.includes(m.id)) : todos;
    $("#vdGrade", el).innerHTML = lista.map(m => `<button type="button" class="cartao" data-m="${m.id}" style="text-align:left;cursor:pointer;font:inherit">
      <img src="${BASE + encodeURI(m.imagem)}" alt="" loading="lazy" style="width:100%;aspect-ratio:4/3;object-fit:contain;background:#fff;border-radius:10px">
      <b>${esc(m.nome)}</b><span>${esc(m.resumo || "")}</span><em class="selo">${esc(m.categoria)}</em></button>`).join("");
    $$("[data-m]", el).forEach(b => b.onclick = () => abrir([b.dataset.m]));
  };
  const abrir = ids => { if (p3d) p3d.parar(); p3d = painel3D($("#vdPainel", el), ids, { titulo: ACERVO().find(m => m.id === ids[0])?.nome || "", aberto: true }); $("#vdPainel", el).scrollIntoView({ behavior: "smooth", block: "start" }); };
  $$("[data-f]", el).forEach(b => b.onclick = () => { filtro = b.dataset.f; $$("[data-f]", el).forEach(x => x.setAttribute("aria-pressed", String(x === b))); desenhar(); });
  desenhar();
  // jogo de identificação (10 rodadas)
  const pool = embaralhar(todos.filter(m => USADAS.includes(m.id) && m.imagem)).slice(0, 10); let k = 0, ac = 0;
  const rodada = () => {
    const box = $("#vdJogo", el);
    if (k >= pool.length) { aviso(box, "ok", `Você reconheceu ${ac} de ${pool.length} peças. <button type="button" class="bt mini" id="vdDe">Jogar de novo</button>`); pontuar("vidrarias", ac * 5, pool.length * 5); $("#vdDe", el).onclick = () => { k = 0; ac = 0; rodada(); }; return; }
    const m = pool[k], ops = embaralhar([m, ...embaralhar(todos.filter(x => x.id !== m.id && x.categoria === m.categoria)).slice(0, 2), ...embaralhar(todos.filter(x => x.categoria !== m.categoria)).slice(0, 1)]);
    box.innerHTML = `<p><b>${k + 1}/${pool.length}.</b> Que peça é esta?</p><img src="${BASE + encodeURI(m.imagem)}" alt="Foto de uma peça de laboratório" style="max-width:240px;width:100%;background:#fff;border-radius:12px">
      <div class="ops">${ops.map(o => `<button type="button" class="op" data-o="${o.id}">${esc(o.nome)}</button>`).join("")}</div><div class="fb" aria-live="polite"></div>`;
    $$("[data-o]", box).forEach(b => b.onclick = () => {
      const ok = b.dataset.o === m.id; ac += ok; registrar("vidrarias", ok, "pratica", m.id);
      $$("[data-o]", box).forEach(x => { x.disabled = true; if (x.dataset.o === m.id) x.classList.add("certa"); else if (x === b) x.classList.add("errada"); });
      aviso($(".fb", box), ok ? "ok" : "erro", `${ok ? "✅" : "❌"} ${esc(m.nome)}: ${esc(m.funcao || m.resumo || "")} <button type="button" class="bt mini" id="vdProx">Próxima</button>`);
      $("#vdProx", box).onclick = () => { k++; rodada(); };
    });
  };
  rodada();
  return { desmontar(){ if (p3d) p3d.parar(); } };
}
