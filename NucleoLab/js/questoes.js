/* =========================================================
   NÚCLEO LAB · questões: desenha os 7 formatos, coleta a resposta e mostra a correção.
   O gabarito nunca vem antes da resposta: quem corrige é o servidor.
   ========================================================= */
import { $, $$, esc, rico, semTags, num, embaralhar, rndSemente, ler } from "./util.js?v=20261220b";
import { TRILHAS } from "./conteudo.js?v=20261225d";

export const TIPOS = {
  multipla: "Múltipla escolha", vf: "Verdadeiro ou falso", associacao: "Associação", ordenacao: "Ordenação",
  discursiva: "Discursiva", grafico: "Interpretação de gráfico", enem: "Contextualizada (estilo ENEM)"
};
export const DIFICULDADES = { basico: "Básico", intermediario: "Intermediário", avancado: "Avançado" };
export const nomeTrilha = n => { const t = TRILHAS.find(x => x.n === n); return t ? `${t.ic} ${t.titulo}` : "Sem trilha"; };

let seq = 0;
/* metadados da questão (selos) */
export function metaHtml(q, extra = ""){
  return `<div class="q-meta">
    <span class="selo">${esc(TIPOS[q.tipo] || q.tipo)}</span>
    <span class="selo cinza">${esc(DIFICULDADES[q.dificuldade] || q.dificuldade || "")}</span>
    ${q.trilha ? `<span class="selo cinza">Trilha ${q.trilha}</span>` : ""}
    ${q.assunto ? `<span class="selo cinza">${esc(q.assunto)}</span>` : ""}
    ${q.habilidade ? `<span class="selo cinza" title="Habilidade BNCC/ENEM">${esc(q.habilidade)}</span>` : ""}
    ${q.autor && q.autor !== "NÚCLEO LAB" ? `<span class="selo lar">Prof. ${esc(q.autor)}</span>` : ""}
    ${extra}</div>`;
}

/* gráfico de linha em SVG (fundo branco, alto contraste), com tabela para leitores de tela */
export function graficoSvg(g){
  if (!g || !Array.isArray(g.pontos) || g.pontos.length < 2) return "";
  const P = g.pontos, W = 460, H = 260, x0 = 56, y0 = H - 42, w = W - x0 - 16, h = H - 70;
  const xs = P.map(p => +p.x), ys = P.map(p => +p.y);
  const xMin = Math.min(0, ...xs), xMax = Math.max(...xs), yMin = Math.min(0, ...ys), yMax = Math.max(...ys);
  const X = v => x0 + (xMax === xMin ? 0 : (v - xMin) / (xMax - xMin) * w), Y = v => y0 - (yMax === yMin ? 0 : (v - yMin) / (yMax - yMin) * h);
  const grade = P.map(p => `<line x1="${X(p.x)}" y1="${y0}" x2="${X(p.x)}" y2="${Y(p.y)}" stroke="#cbd5e1" stroke-dasharray="3 3"/><line x1="${x0}" y1="${Y(p.y)}" x2="${X(p.x)}" y2="${Y(p.y)}" stroke="#cbd5e1" stroke-dasharray="3 3"/>`).join("");
  const rotX = P.map(p => `<text x="${X(p.x)}" y="${y0 + 16}" text-anchor="middle" font-size="12" fill="#0f172a">${num(p.x, 2)}</text>`).join("");
  const rotY = [...new Set(ys)].map(v => `<text x="${x0 - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="12" fill="#0f172a">${num(v, 2)}</text>`).join("");
  return `<figure class="grafico-q">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${g.titulo || "Gráfico"}: ${g.eixoY} em função de ${g.eixoX}. Pontos: ${P.map(p => `(${num(p.x, 2)}; ${num(p.y, 2)})`).join(", ")}.`)}" style="width:100%;height:auto">
      <text x="${W / 2}" y="18" text-anchor="middle" font-size="14" font-weight="700" fill="#0f172a">${esc(g.titulo || "")}</text>
      ${grade}
      <line x1="${x0}" y1="${y0}" x2="${x0 + w}" y2="${y0}" stroke="#0f172a" stroke-width="1.5"/><line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y0 - h - 8}" stroke="#0f172a" stroke-width="1.5"/>
      <polyline fill="none" stroke="#1565c0" stroke-width="3" points="${P.map(p => `${X(p.x)},${Y(p.y)}`).join(" ")}"/>
      ${P.map(p => `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="5" fill="#ea580c"/>`).join("")}
      ${rotX}${rotY}
      <text x="${x0 + w / 2}" y="${H - 6}" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a">${esc(g.eixoX || "")}</text>
      <text transform="translate(14 ${y0 - h / 2}) rotate(-90)" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a">${esc(g.eixoY || "")}</text>
    </svg></figure>`;
}

/* ordem inicial embaralhada da ordenação (sempre a mesma para a mesma questão e nunca já correta) */
function ordemInicial(q){
  const ks = q.itens.map(i => i.k);
  let o = embaralhar(ks, rndSemente(q.id));
  if (o.join() === ks.join()) o = [...ks.slice(1), ks[0]];
  return o;
}

/* Desenha a questão em `box` e devolve { valor(), respondida(), travar(), corrigir(fb) }.
   opts.resposta: resposta já dada (retomar ou ver resultado). opts.aoMudar: chamado quando muda. */
export function montarQuestao(box, q, { resposta = null, aoMudar = () => {}, numero = null, total = null, extraMeta = "" } = {}){
  const id = "q" + (++seq);
  const titulo = numero ? `Questão ${numero}${total ? ` de ${total}` : ""}${q.pontos ? ` · ${num(q.pontos, 2)} ponto${q.pontos == 1 ? "" : "s"}` : ""}` : "";
  let corpo = "";
  const tipo = q.tipo;
  if (tipo === "multipla" || tipo === "enem" || tipo === "grafico") {
    corpo = `${tipo === "grafico" ? graficoSvg(q.grafico) : ""}
      <fieldset class="sem-borda"><legend class="so-leitor">Alternativas</legend><ul class="alts">${(q.alternativas || []).map(a => `
      <li><label class="alt" data-k="${esc(a.k)}"><input type="radio" name="${id}" value="${esc(a.k)}" ${resposta === a.k ? "checked" : ""}><span class="letra">${esc(a.k)}</span><span>${rico(a.t)}</span></label></li>`).join("")}</ul></fieldset>`;
  } else if (tipo === "vf") {
    const r = resposta || {};
    corpo = `<p class="dica">Marque V (verdadeira) ou F (falsa) em cada afirmativa.</p>${(q.afirmativas || []).map(a => `
      <div class="vf-linha" data-k="${esc(a.k)}" role="radiogroup" aria-labelledby="${id}_${esc(a.k)}">
        <span id="${id}_${esc(a.k)}"><b>${esc(a.k)}.</b> ${rico(a.t)}</span>
        <span class="vf-bt"><label><input type="radio" name="${id}_${esc(a.k)}" value="1" ${r[a.k] === true ? "checked" : ""}> V</label><label><input type="radio" name="${id}_${esc(a.k)}" value="0" ${r[a.k] === false ? "checked" : ""}> F</label></span>
      </div>`).join("")}`;
  } else if (tipo === "associacao") {
    const r = resposta || {};
    corpo = `<p class="dica">Associe cada item da coluna I à letra correta da coluna II.</p>
      <h4 style="margin:6px 0">Coluna II</h4><ul class="colunaB">${(q.colunaB || []).map(b => `<li><b>(${esc(b.k)})</b> ${rico(b.t)}</li>`).join("")}</ul>
      <h4 style="margin:6px 0">Coluna I</h4><div class="assoc">${(q.colunaA || []).map(a => `
        <div class="assoc-linha" data-k="${esc(a.k)}"><label for="${id}_${esc(a.k)}"><b>${esc(a.k)}.</b> ${rico(a.t)}</label>
        <select id="${id}_${esc(a.k)}" data-a="${esc(a.k)}"><option value="">Escolha a letra…</option>${(q.colunaB || []).map(b => `<option value="${esc(b.k)}" ${r[a.k] === b.k ? "selected" : ""}>(${esc(b.k)}) ${esc(semTags(b.t)).slice(0, 70)}</option>`).join("")}</select></div>`).join("")}</div>`;
  } else if (tipo === "ordenacao") {
    corpo = `<p class="dica">Coloque as etapas na ordem correta com os botões ↑ e ↓ (o número à esquerda é a posição).</p><ol class="ordem" aria-label="Etapas a ordenar"></ol><p class="so-leitor" aria-live="polite" data-aviso></p>`;
  } else if (tipo === "discursiva") {
    corpo = `<label class="campo"><span>Sua resposta</span><textarea rows="6" maxlength="5000" data-disc>${esc(typeof resposta === "string" ? resposta : "")}</textarea></label><p class="dica"><span data-cont>0</span> / 5000 caracteres · esta questão é corrigida pelo professor.</p>`;
  }
  box.innerHTML = `<article class="questao" aria-labelledby="${id}_t">
    ${titulo ? `<h3 id="${id}_t" style="margin:0 0 6px">${titulo}</h3>` : `<h3 id="${id}_t" class="so-leitor">Questão</h3>`}
    ${metaHtml(q, extraMeta)}
    <div class="q-enun">${rico(q.enunciado)}${q.imagem ? `<img src="${esc(q.imagem)}" alt="Imagem da questão" loading="lazy" referrerpolicy="no-referrer">` : ""}</div>
    <div class="btns" style="margin-top:-4px"><button type="button" class="btn peq" data-ouvir>🔊 Ouvir a questão</button></div>
    ${corpo}
    <div data-fb></div>
  </article>`;
  const art = $("article", box);
  let ordem = tipo === "ordenacao" ? (Array.isArray(resposta) && resposta.length === q.itens.length ? [...resposta] : ordemInicial(q)) : null;
  let travada = false;

  function desenharOrdem(foco){
    const ol = $(".ordem", art);
    ol.innerHTML = ordem.map((k, i) => { const it = q.itens.find(x => x.k === k); return `<li data-k="${esc(k)}"><span>${rico(it ? it.t : k)}</span><span class="mov">
      <button type="button" data-up="${i}" aria-label="Subir: ${esc(semTags(it ? it.t : k)).slice(0, 60)}" ${i === 0 || travada ? "disabled" : ""}>↑</button>
      <button type="button" data-dn="${i}" aria-label="Descer: ${esc(semTags(it ? it.t : k)).slice(0, 60)}" ${i === ordem.length - 1 || travada ? "disabled" : ""}>↓</button></span></li>`; }).join("");
    if (foco) { const b = $(foco, ol); if (b && !b.disabled) b.focus(); else { const alt = $(`[data-up],[data-dn]`, ol); alt && alt.focus(); } }
  }
  if (tipo === "ordenacao") {
    desenharOrdem();
    $(".ordem", art).addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b || travada) return;
      const i = +(b.dataset.up ?? b.dataset.dn), j = b.dataset.up !== undefined ? i - 1 : i + 1;
      if (j < 0 || j >= ordem.length) return;
      [ordem[i], ordem[j]] = [ordem[j], ordem[i]];
      desenharOrdem(b.dataset.up !== undefined ? `[data-up="${j}"]` : `[data-dn="${j}"]`);
      const it = q.itens.find(x => x.k === ordem[j]);
      $("[data-aviso]", art).textContent = `${semTags(it.t).slice(0, 60)} agora está na posição ${j + 1}.`;
      ordemMexida = true; aoMudar();
    });
  }
  let ordemMexida = Array.isArray(resposta);
  if (tipo === "discursiva") {
    const ta = $("[data-disc]", art), c = $("[data-cont]", art);
    const upd = () => { c.textContent = num(ta.value.length); };
    ta.addEventListener("input", () => { upd(); aoMudar(); }); upd();
  }
  art.addEventListener("change", () => aoMudar());
  $("[data-ouvir]", art).onclick = () => {
    let t = `${semTags(q.enunciado)}. `;
    if (q.alternativas) t += q.alternativas.map(a => `Alternativa ${a.k}: ${semTags(a.t)}.`).join(" ");
    if (q.afirmativas) t += q.afirmativas.map(a => `Afirmativa ${a.k}: ${semTags(a.t)}.`).join(" ");
    if (q.colunaA) t += "Coluna 1: " + q.colunaA.map(a => `${a.k}, ${semTags(a.t)}.`).join(" ") + " Coluna 2: " + q.colunaB.map(b => `letra ${b.k}, ${semTags(b.t)}.`).join(" ");
    if (ordem) t += "Etapas na ordem atual: " + ordem.map((k, i) => `${i + 1}, ${semTags(q.itens.find(x => x.k === k).t)}.`).join(" ");
    ler(t);
  };

  function valor(){
    if (tipo === "multipla" || tipo === "enem" || tipo === "grafico") { const r = $(`input[name="${id}"]:checked`, art); return r ? r.value : null; }
    if (tipo === "vf") { const o = {}; let alguma = false; (q.afirmativas || []).forEach(a => { const r = $(`input[name="${id}_${CSS.escape(a.k)}"]:checked`, art); if (r) { o[a.k] = r.value === "1"; alguma = true; } }); return alguma ? o : null; }
    if (tipo === "associacao") { const o = {}; let alguma = false; $$("select[data-a]", art).forEach(s => { if (s.value) { o[s.dataset.a] = s.value; alguma = true; } }); return alguma ? o : null; }
    if (tipo === "ordenacao") return ordemMexida ? [...ordem] : null;
    if (tipo === "discursiva") { const v = $("[data-disc]", art).value.trim(); return v || null; }
    return null;
  }
  function completa(){
    const v = valor(); if (v === null) return false;
    if (tipo === "vf") return (q.afirmativas || []).every(a => a.k in v);
    if (tipo === "associacao") return (q.colunaA || []).every(a => v[a.k]);
    return true;
  }
  function travar(){
    travada = true;
    $$("input,select,textarea", art).forEach(x => x.disabled = true);
    if (ordem) desenharOrdem();
  }
  /* Mostra a correção. fb = {gabarito, justificativa, distratores, esperado}; r = {correta, fracao, pontos, maximo, comentario} */
  function corrigir(fb, r = {}){
    travar();
    const resp = r.resposta !== undefined ? r.resposta : valor();
    if (fb && fb.gabarito !== null && fb.gabarito !== undefined) {
      if (tipo === "multipla" || tipo === "enem" || tipo === "grafico") $$(".alt", art).forEach(l => { const k = l.dataset.k; if (k === fb.gabarito) l.classList.add("certa"); else if (k === resp) l.classList.add("errada"); });
      if (tipo === "vf") $$(".vf-linha", art).forEach(l => { const k = l.dataset.k; const ok = resp && k in resp && resp[k] === fb.gabarito[k]; l.style.borderColor = ok ? "var(--ok)" : "var(--erro)"; l.insertAdjacentHTML("beforeend", `<small style="grid-column:1/-1">${ok ? "✅" : "❌"} Correta: <b>${fb.gabarito[k] ? "V" : "F"}</b></small>`); });
      if (tipo === "associacao") $$(".assoc-linha", art).forEach(l => { const k = l.dataset.k; const ok = resp && resp[k] === fb.gabarito[k]; l.style.borderColor = ok ? "var(--ok)" : "var(--erro)"; l.insertAdjacentHTML("beforeend", `<small>${ok ? "✅" : "❌"} Correta: <b>(${esc(fb.gabarito[k])})</b></small>`); });
      if (tipo === "ordenacao") $$(".ordem li", art).forEach((l, i) => l.classList.add(fb.gabarito[i] === l.dataset.k ? "certa" : "errada"));
    }
    const fr = r.fracao;
    const cls = r.correta === true ? "certo" : r.correta === null || r.correta === undefined ? "" : fr > 0 ? "parcial" : "errado";
    const tit = r.correta === true ? "✅ Correto!" : r.correta === null || r.correta === undefined ? (tipo === "discursiva" ? (r.pontos !== null && r.pontos !== undefined ? "📝 Corrigida pelo professor" : "📝 Aguardando a correção do professor") : "Resposta registrada")
      : fr > 0 ? `🟡 Parcialmente correto (${num(fr * 100)}%)` : "❌ Não foi dessa vez";
    let h = `<h4>${tit}${r.maximo !== undefined && r.pontos !== null && r.pontos !== undefined ? ` · ${num(r.pontos, 2)} de ${num(r.maximo, 2)}` : ""}</h4>`;
    if (resp === null || resp === undefined) h += `<p>Questão deixada em branco.</p>`;
    if (fb) {
      if (tipo === "ordenacao" && fb.gabarito) h += `<p><b>Ordem correta:</b></p><ol>${fb.gabarito.map(k => `<li>${rico((q.itens.find(x => x.k === k) || {}).t || k)}</li>`).join("")}</ol>`;
      if ((tipo === "multipla" || tipo === "enem" || tipo === "grafico") && fb.gabarito) h += `<p><b>Resposta correta: ${esc(fb.gabarito)}</b></p>`;
      if (fb.justificativa) h += `<p>${rico(fb.justificativa)}</p>`;
      const d = fb.distratores || {};
      if (resp && typeof resp === "string" && d[resp] && resp !== fb.gabarito) h += `<p><b>Sobre a alternativa ${esc(resp)}:</b> ${rico(d[resp])}</p>`;
      if (tipo === "vf" && Object.keys(d).length) h += `<ul>${Object.entries(d).map(([k, t]) => `<li><b>${esc(k)}:</b> ${rico(t)}</li>`).join("")}</ul>`;
      if (fb.esperado) h += `<p><b>O que se esperava na resposta:</b> ${rico(fb.esperado)}</p>`;
    } else if (r.correta !== undefined) h += `<p class="dica">O professor não liberou o gabarito desta avaliação.</p>`;
    if (r.comentario) h += `<p><b>Comentário do professor:</b> ${esc(r.comentario)}</p>`;
    const el = $("[data-fb]", art);
    el.innerHTML = `<div class="feedback ${cls}" role="status">${h}</div>`;
  }
  return { valor, completa, travar, corrigir, el: art };
}
