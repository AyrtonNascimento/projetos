/* Ludo das Ligações Químicas · Banco de questões: consultar, filtrar, ver a resposta, exportar;
   e as questões do professor (criar, editar, excluir, importar e exportar), guardadas neste aparelho.
   Para compartilhar, exporta-se o arquivo JSON e outra pessoa o importa. As questões do professor não somam XP. */
import { $, $$, esc, guardado, guardar, aviso } from "./util.js";
import { QUESTOES } from "./conteudo/questoes.js";
import { TEMAS } from "./cartas.js";
import { NIVEIS, FORMATOS, TIPOS_Q, validar } from "./conteudo/regras-questoes.js";

const POR_PAG = 30, MAX_MINHAS = 500;
export const minhas = () => (guardado("minhasQ", []) || []).map(validar).filter(Boolean);
const gravarMinhas = L => guardar("minhasQ", L.slice(0, MAX_MINHAS));

function baixar(nome, conteudo, tipo){ const u = URL.createObjectURL(new Blob([conteudo], { type: tipo })), a = document.createElement("a"); a.href = u; a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
const csvCel = s => `"${String(s ?? "").replace(/"/g, '""')}"`;
function csv(L){
  const cab = ["id", "tema", "nivel", "formato", "tipo", "origem", "pergunta", "resposta_certa", "alternativas_erradas", "explicacao"];
  const certa = q => q.f === "me" ? q.a[0] : q.f === "vf" ? (q.v ? "Verdadeiro" : "Falso") : q.f === "classif" ? q.itens.map(x => `${x[0]} → ${q.grupos[x[1]]}`).join("; ") : q.pares.map(x => `${x[0]} → ${x[1]}`).join("; ");
  return "\ufeff" + [cab, ...L.map(q => [q.id, TEMAS[q.t], NIVEIS[q.n], FORMATOS[q.f], TIPOS_Q[q.k] || "", { d: "dados", a: "autoral", p: "professor" }[q.o], q.p, certa(q), q.f === "me" ? q.a.slice(1).join(" | ") : "", q.e])].map(l => l.map(csvCel).join(";")).join("\r\n");
}
const resposta = q => q.f === "me" ? `<p><b>Resposta:</b> ${esc(q.a[0])}</p><p class="mini">Erradas: ${q.a.slice(1).map(esc).join(" · ")}</p>` :
  q.f === "vf" ? `<p><b>Resposta:</b> ${q.v ? "Verdadeiro" : "Falso"}</p>` :
  q.f === "classif" ? `<ul>${q.itens.map(x => `<li>${esc(x[0])} → <b>${esc(q.grupos[x[1]])}</b></li>`).join("")}</ul>` : `<ul>${q.pares.map(x => `<li>${esc(x[0])} → <b>${esc(x[1])}</b></li>`).join("")}</ul>`;

export function montar(el){
  const F = { tema: "", nivel: "", formato: "", origem: "", busca: "" }; let pag = 1, editando = null;
  const sem = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const porN = [1, 2, 3, 4, 5].map(n => QUESTOES.filter(q => q.n === n).length), auto = QUESTOES.filter(q => q.o === "a").length;
  el.innerHTML = `<section class="pagina"><h1>Banco de questões</h1>
  <p class="lead">${QUESTOES.length} questões em cinco níveis, para os <a href="#/desafio">Desafios</a>. ${QUESTOES.length - auto} foram geradas dos dados já conferidos do LabLigações e do GeoMol (elementos, íons, geometria, ângulos e polaridade), e ${auto} foram escritas à mão, com situações do dia a dia e no estilo do ENEM.</p>
  <table class="tabela"><caption>Questões por nível</caption><thead><tr>${Object.values(NIVEIS).map(v => `<th scope="col">${v}</th>`).join("")}</tr></thead><tbody><tr>${porN.map(n => `<td>${n}</td>`).join("")}</tr></tbody></table>
  <p class="mini">As questões ainda aguardam a revisão da equipe do GEPTEC. Quem achar um erro pode avisar pelo <a href="contato.html">Contato</a>.</p>
  <h2>Consultar</h2>
  <form id="bqF" class="bq-filtros" role="search">
    <label class="campo">Tema<select name="tema"><option value="">Todos</option>${Object.entries(TEMAS).map(([t, v]) => `<option value="${t}">${esc(v)}</option>`).join("")}</select></label>
    <label class="campo">Nível<select name="nivel"><option value="">Todos</option>${Object.entries(NIVEIS).map(([n, v]) => `<option value="${n}">${n} · ${v}</option>`).join("")}</select></label>
    <label class="campo">Formato<select name="formato"><option value="">Todos</option>${Object.entries(FORMATOS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
    <label class="campo">Origem<select name="origem"><option value="">Todas</option><option value="d">Gerada dos dados conferidos</option><option value="a">Autoral</option><option value="p">Do professor (neste aparelho)</option></select></label>
    <label class="campo bq-busca">Procurar<input type="search" name="busca" placeholder="Palavra da pergunta, como amônia" autocomplete="off"></label>
  </form>
  <p id="bqConta" class="mini" aria-live="polite"></p><ol id="bqLista" class="bq-lista"></ol><p><button type="button" class="bt sec" data-a="mais" hidden>Mostrar mais</button></p>
  <p><button type="button" class="bt sec" data-a="csv">Exportar a lista filtrada (CSV, planilha)</button> <button type="button" class="bt sec" data-a="json">Exportar a lista filtrada (JSON)</button></p>
  <h2 id="bqMinhasT">Questões do professor</h2>
  <p>Crie suas próprias questões de múltipla escolha ou de verdadeiro ou falso. Elas ficam guardadas neste aparelho e entram nos Desafios quando você marca essa opção. Para levar a outro aparelho ou compartilhar com colegas, exporte o arquivo e importe do outro lado.</p>
  <form id="bqNova" class="cfg bq-nova" aria-labelledby="bqMinhasT">
    <fieldset><legend id="bqNovaL">Nova questão</legend>
      <label class="campo">Tema<select name="t">${Object.entries(TEMAS).map(([t, v]) => `<option value="${t}">${esc(v)}</option>`).join("")}</select></label>
      <label class="campo">Nível<select name="n">${Object.entries(NIVEIS).map(([n, v]) => `<option value="${n}">${n} · ${v}</option>`).join("")}</select></label>
      <label class="campo">Formato<select name="f"><option value="me">Múltipla escolha</option><option value="vf">Verdadeiro ou falso</option></select></label>
      <label class="campo">Pergunta (ou afirmação, no verdadeiro ou falso)<textarea name="p" rows="2" maxlength="400" required></textarea></label>
      <div data-so="me"><label class="campo">Resposta certa<input name="a0" maxlength="200"></label>
        <label class="campo">Alternativa errada 1<input name="a1" maxlength="200"></label><label class="campo">Alternativa errada 2<input name="a2" maxlength="200"></label><label class="campo">Alternativa errada 3<input name="a3" maxlength="200"></label></div>
      <div data-so="vf" hidden><label class="campo">A afirmação é<select name="v"><option value="1">Verdadeira</option><option value="0">Falsa</option></select></label></div>
      <label class="campo">Explicação (aparece depois da resposta)<textarea name="e" rows="2" maxlength="800"></textarea></label>
      <p class="erro" id="bqErro" role="alert" hidden></p>
      <p><button type="submit" class="bt">Guardar a questão</button> <button type="button" class="bt sutil" data-a="cancelar" hidden>Cancelar a edição</button></p>
    </fieldset></form>
  <ul id="bqMinhas" class="bq-minhas"></ul>
  <p><button type="button" class="bt sec" data-a="exp-minhas">Exportar minhas questões</button> <label class="bt sec bq-imp">Importar questões (JSON)<input type="file" accept=".json,application/json" hidden></label></p>
  </section>`;
  const lista = $("#bqLista", el), mais = $("[data-a=mais]", el), fNova = $("#bqNova", el), erro = $("#bqErro", el);
  const todas = () => [...QUESTOES, ...minhas()];
  const filtradas = () => { const b = sem(F.busca); return todas().filter(q => (!F.tema || q.t === F.tema) && (!F.nivel || q.n === +F.nivel) && (!F.formato || q.f === F.formato) && (!F.origem || q.o === F.origem) && (!b || sem(q.p + " " + q.e).includes(b))); };
  const item = q => `<li class="bq-it"><p class="q-meta"><span class="q-selo">${esc(NIVEIS[q.n])}</span> ${esc(TEMAS[q.t])} · ${esc(FORMATOS[q.f])}${TIPOS_Q[q.k] ? " · " + esc(TIPOS_Q[q.k]) : ""} · <code>${esc(q.id)}</code></p>
    <p>${esc(q.p)}</p>${q.f === "classif" ? `<p class="mini">Grupos: ${q.grupos.map(esc).join(", ")}</p>` : ""}<details><summary>Ver a resposta e a explicação</summary>${resposta(q)}<p>${esc(q.e)}</p>${q.m ? `<p><a href="#/moleculas/${encodeURIComponent(q.m)}">🧬 Ver a molécula em 3D</a></p>` : ""}</details></li>`;
  const pintar = () => { const L = filtradas(); $("#bqConta", el).textContent = `${L.length} ${L.length === 1 ? "questão" : "questões"}${L.length > pag * POR_PAG ? `; mostrando ${pag * POR_PAG}` : ""}.`;
    lista.innerHTML = L.slice(0, pag * POR_PAG).map(item).join(""); mais.hidden = L.length <= pag * POR_PAG; };
  const pintarMinhas = () => { const M = minhas();
    $("#bqMinhas", el).innerHTML = M.length ? M.map(q => `<li class="cartao bq-m"><p class="q-meta"><span class="q-selo">${esc(NIVEIS[q.n])}</span> ${esc(TEMAS[q.t])} · ${esc(FORMATOS[q.f])}</p><p>${esc(q.p)}</p>
      <p><button type="button" class="bt sutil" data-ed="${q.id}">Editar</button> <button type="button" class="bt sutil" data-ex="${q.id}">Excluir</button></p></li>`).join("") : `<li class="mini">Nenhuma questão sua ainda.</li>`; };
  const formato = () => { const vf = fNova.f.value === "vf"; $("[data-so=me]", fNova).hidden = vf; $("[data-so=vf]", fNova).hidden = !vf; };
  $("#bqF", el).addEventListener("input", e => { F[e.target.name] = e.target.value; pag = 1; pintar(); });
  $("#bqF", el).addEventListener("submit", e => e.preventDefault());
  fNova.f.addEventListener("change", formato);
  fNova.addEventListener("submit", e => { e.preventDefault(); const d = new FormData(fNova);
    const bruto = { id: editando || undefined, t: d.get("t"), n: +d.get("n"), f: d.get("f"), p: d.get("p"), e: d.get("e"), v: d.get("v") === "1", a: ["a0", "a1", "a2", "a3"].map(k => d.get(k)) };
    const q = validar(bruto);
    if (!q) { erro.hidden = false; erro.textContent = bruto.f === "me" ? "Escreva a pergunta, a resposta certa e pelo menos uma alternativa errada, todas diferentes." : "Escreva a afirmação."; return; }
    erro.hidden = true; const M = minhas(), i = M.findIndex(x => x.id === q.id); if (i >= 0) M[i] = q; else M.unshift(q);
    gravarMinhas(M); editando = null; fNova.reset(); formato(); $("#bqNovaL", el).textContent = "Nova questão"; $("[data-a=cancelar]", el).hidden = true; pintarMinhas(); pintar(); aviso("Questão guardada neste aparelho."); });
  el.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.a === "mais") { pag++; pintar(); }
    else if (b.dataset.a === "csv") baixar("ludo-banco-de-questoes.csv", csv(filtradas()), "text/csv;charset=utf-8");
    else if (b.dataset.a === "json") baixar("ludo-banco-de-questoes.json", JSON.stringify(filtradas(), null, 1), "application/json");
    else if (b.dataset.a === "exp-minhas") { const M = minhas(); if (!M.length) return aviso("Você ainda não tem questões para exportar."); baixar("ludo-minhas-questoes.json", JSON.stringify(M, null, 1), "application/json"); }
    else if (b.dataset.a === "cancelar") { editando = null; fNova.reset(); formato(); $("#bqNovaL", el).textContent = "Nova questão"; b.hidden = true; }
    else if (b.dataset.ex) { if (!confirm("Excluir esta questão deste aparelho?")) return; gravarMinhas(minhas().filter(x => x.id !== b.dataset.ex)); pintarMinhas(); pintar(); }
    else if (b.dataset.ed) { const q = minhas().find(x => x.id === b.dataset.ed); if (!q) return; editando = q.id;
      fNova.t.value = q.t; fNova.n.value = q.n; fNova.f.value = q.f; fNova.p.value = q.p; fNova.e.value = q.e; if (q.f === "me") ["a0", "a1", "a2", "a3"].forEach((k, i) => fNova[k].value = q.a[i] || ""); else fNova.v.value = q.v ? "1" : "0";
      formato(); $("#bqNovaL", el).textContent = "Editar a questão"; $("[data-a=cancelar]", el).hidden = false; fNova.scrollIntoView({ block: "start", behavior: "smooth" }); fNova.p.focus(); } });
  $(".bq-imp input", el).addEventListener("change", async e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    if (f.size > 2e6) return aviso("O arquivo é grande demais (mais de 2 MB).");
    let d; try { d = JSON.parse(await f.text()); } catch (err) { return aviso("O arquivo não é um JSON válido."); }
    const novas = (Array.isArray(d) ? d : []).map(x => validar({ ...x, id: undefined })).filter(Boolean);
    if (!novas.length) return aviso("Nenhuma questão válida no arquivo. Só entram múltipla escolha e verdadeiro ou falso, com tema, nível e pergunta.");
    const M = minhas(), ja = new Set(M.map(q => q.p + "|" + q.t)), add = novas.filter(q => !ja.has(q.p + "|" + q.t));
    gravarMinhas([...add, ...M]); pintarMinhas(); pintar(); aviso(`${add.length} ${add.length === 1 ? "questão importada" : "questões importadas"}${novas.length > add.length ? ` (${novas.length - add.length} repetidas ficaram de fora)` : ""}.`); });
  pintar(); pintarMinhas();
}
