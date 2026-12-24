/* SeparaLab 360° · um processo em 12 etapas, 100 pontos (pesos configuráveis pelo professor em P.pesosExp) */
import { $, $$, esc, P, t, questao, ordenar, marcarTodos, embaralhar, pontuar, registrar, salvar, aviso, botaoOuvir } from "./util.js";
import { METODOS, PROPRIEDADES, nomeMetodo, filhos } from "./metodos.js";
import { FICHAS } from "./fichas.js";
import { painel3D, nomeLab, ACERVO } from "./lab3d.js?v=2";
import { classificar } from "./motor.js";
import { criarVisor } from "./desenho.js?v=3";
import { cena3D, temCena } from "./processo3d.js?v=2";
import { DIA } from "./curiosidades.js?v=1";

export const PESOS_EXP = { hipotese: 10, propriedade: 10, materiais: 10, seguranca: 10, montagem: 15, execucao: 20, resultados: 10, erros: 10, aplicacao: 5 };
export const ROT_EXP = { hipotese: "Hipótese", propriedade: "Propriedade explorada", materiais: "Materiais e vidrarias", seguranca: "Segurança", montagem: "Montagem", execucao: "Execução", resultados: "Resultados", erros: "Erros comuns", aplicacao: "Aplicação real" };
const pesos = () => ({ ...PESOS_EXP, ...(P.pesosExp || {}) });
const ETAPAS = ["Situação-problema", "Hipótese", "Propriedade", "Conceito", "Materiais", "Segurança", "Montagem", "Execução", "Resultados", "Erros comuns", "Mundo real", "Conquista"];
const CUIDADOS_FALSOS = ["Provar a amostra para identificar", "Aquecer o sistema totalmente fechado", "Dispensar os óculos se o experimento for rápido", "Descartar tudo na pia sem verificar", "Cheirar diretamente o frasco"];

function receita(s){ if (!s) return null; return s.split(",").map(p => { const [mat, q] = p.split(":"); return { mat, massa: +q }; }); }

export function montar(el, [id]){
  const m = METODOS[id], f = FICHAS[id];
  if (!m || !f) { el.innerHTML = `<h1>Processo</h1><p class="feedback info">Este processo tem só ficha curta. <a href="#/processos">Ver o catálogo</a></p>`; return; }
  const W = pesos(), notas = {}, feito = new Set();
  let k = 0, p3d = null, visor = null;
  const pai = m.pai ? METODOS[m.pai] : null, var_ = filhos(id);
  el.innerHTML = `<p><a href="#/processos">← Processos</a></p><h1>${esc(m.nome)}</h1>
    <p>${m.material ? `<span class="etiqueta azul">Tópico 5 – Prof. Ayrton</span>` : ""} ${f.virtual ? `<span class="etiqueta virtual">só virtual</span>` : ""} ${pai ? `<span class="dica">${m.papel === "variacao" ? "Variação" : "Aplicação"} de <a href="#/processo/${pai.id}">${esc(pai.nome)}</a></span>` : ""}</p>
    ${temCena(id) ? `<section class="painel"><h2 style="margin-top:0">🎬 Veja o processo acontecendo</h2><div id="prCena"></div></section>` : ""}
    <div class="cards-info">
      <div class="info-card conceito"><h3>📘 Conceito</h3><p>${esc(t(f.conceito))}</p><p><b>Propriedade explorada:</b> ${m.props.map(p => esc(PROPRIEDADES[p])).join(", ")}</p><p class="dica"><b>✅ Use quando:</b> ${esc(f.usar)}<br><b>⛔ Não use quando:</b> ${esc(f.naoUsar)}</p></div>
      ${DIA[id] ? `<div class="info-card dia"><h3>🏠 No dia a dia</h3><ul>${DIA[id].dia.map(x => `<li>${esc(x)}</li>`).join("")}</ul><p class="dica">${esc(f.aplicacao)}</p></div><div class="info-card curio"><h3>💡 Curiosidade</h3><p>${esc(DIA[id].curio)}</p></div>` : ""}
    </div>
    <h2>🧩 Agora é com você: 12 etapas</h2>
    <nav class="etapas-nav" aria-label="Etapas" id="prNav"></nav><section class="painel" id="prEt" tabindex="-1"></section>
    <div class="linha"><button type="button" class="bt" id="prAnt">← Anterior</button><button type="button" class="bt pri" id="prProx">Próxima →</button></div>`;
  const nota = (chave, frac) => { if (feito.has(chave)) return; feito.add(chave); notas[chave] = Math.round(W[chave] * frac); };
  const nav = () => $("#prNav", el).innerHTML = ETAPAS.map((n, i) => `<button type="button" class="bt mini" data-k="${i}" ${i === k ? 'aria-current="step"' : ""}>${i + 1}. ${n}</button>`).join("");
  const etapa = () => {
    if (p3d) { p3d.parar(); p3d = null; } if (visor) { visor.parar(); visor = null; }
    nav(); const box = $("#prEt", el); $("#prAnt", el).disabled = k === 0; $("#prProx", el).hidden = k === ETAPAS.length - 1;
    box.innerHTML = `<h2 style="margin-top:0">${k + 1}. ${ETAPAS[k]}</h2><div id="eC"></div>`; const c = $("#eC", box);
    switch (k) {
      case 0: c.innerHTML = `<p class="lead">${esc(f.exemplo)}</p><p>Como separar os componentes dessa mistura? Ao longo das etapas, você vai levantar uma hipótese, escolher a propriedade, montar o experimento e interpretar o resultado.</p>
        ${f.virtual ? `<div class="nota seg">🦺 Este processo fica <b>só no virtual</b>: envolve substâncias perigosas, alta temperatura ou condição industrial.</div>` : f.pratica ? `<div class="nota">🔬 Para a prática física segura: ${esc(f.pratica)}</div>` : ""}
        ${f.mix ? `<p><a class="bt mini" href="#/mixbuilder/${f.mix}">Abrir a mistura no MixBuilder</a></p><div id="eVis"></div>` : ""}`;
        if (f.mix) { visor = criarVisor($("#eVis", c), { altura: 220 }); visor.atualizar(classificar({ itens: receita(f.mix), T: 25 })); }
        break;
      case 1: questao(c, f.hip, { cat: "metodos", ref: id, aoResponder: ok => nota("hipotese", ok ? 1 : 0) }); break;
      case 2: { const cert = m.props.map(p => PROPRIEDADES[p]), ops = embaralhar([...new Set([...cert, ...embaralhar(Object.values(PROPRIEDADES).filter(x => !cert.includes(x))).slice(0, 5)])]);
        marcarTodos(c, ops, cert, { titulo: "Marque a(s) propriedade(s) física(s) que este processo explora", aoConferir: fr => { nota("propriedade", fr); registrar("propriedades", fr === 1, "pratica", id); } }); break; }
      case 3: { const txt = t(f.conceito); c.innerHTML = `<p class="lead">${esc(txt)}</p>${botaoOuvir(txt)}
        <div class="duas"><div class="nota"><b>✅ Quando usar</b><br>${esc(f.usar)}</div><div class="nota seg"><b>⛔ Quando não usar</b><br>${esc(f.naoUsar)}</div></div>
        ${var_.length ? `<p><b>Variações e aplicações:</b> ${var_.map(v => FICHAS[v.id] ? `<a href="#/processo/${v.id}">${esc(v.nome)}</a>` : esc(v.nome)).join(" · ")}</p>` : ""}`; break; }
      case 4: { const certos = f.lab.filter(x => ACERVO().some(a => a.id === x)), dist = embaralhar(ACERVO().map(a => a.id).filter(x => !f.lab.includes(x) && !["jaleco", "luvas", "oculos", "mascara"].includes(x))).slice(0, Math.max(3, Math.round(certos.length * 0.7)));
        const ops = embaralhar([...certos, ...dist]);
        c.innerHTML = `<div id="eMat"></div>${f.extra.length ? `<p class="nota">Também é preciso (ainda sem modelo no LABQUIM): ${f.extra.map(esc).join(", ")}.</p>` : ""}<div id="e3d"></div>`;
        marcarTodos($("#eMat", c), ops, certos, { titulo: "Marque as vidrarias e equipamentos usados neste processo", nomes: ops.map(x => esc(nomeLab(x))), aoConferir: fr => { nota("materiais", fr); registrar("vidrarias", fr === 1, "pratica", id); } });
        p3d = painel3D($("#e3d", c), certos, { titulo: "Peças deste processo em 3D, RA e RV" }); break; }
      case 5: { const ops = embaralhar([...f.cuidados, ...embaralhar(CUIDADOS_FALSOS).slice(0, 3)]);
        marcarTodos(c, ops, f.cuidados, { titulo: "Marque os cuidados corretos para este processo", aoConferir: fr => { nota("seguranca", fr); registrar("seguranca", fr === 1, "pratica", id); } }); break; }
      case 6: ordenar(c, f.passos, { titulo: "Coloque os passos da montagem e do procedimento na ordem", aoConferir: fr => { nota("montagem", fr); registrar("montagem", fr === 1, "pratica", id); } }); break;
      case 7: c.innerHTML = `<div id="eQ"></div><div id="eVis"></div><div id="eDep"></div>`;
        if (f.mix) { visor = criarVisor($("#eVis", c), { altura: 220 }); visor.atualizar(classificar({ itens: receita(f.mix), T: 25 })); }
        questao($("#eQ", c), f.cond, { cat: "execucao", ref: id, aoResponder: ok => { nota("execucao", ok ? 1 : 0.4);
          $("#eDep", c).innerHTML = `<p class="feedback ${ok ? "ok" : "info"}">${ok ? "▶ Execução bem-sucedida." : "▶ Executado com a condição errada: a separação fica incompleta. Leia a explicação e siga."}</p>`; } });
        break;
      case 8: questao(c, f.res, { cat: "resultados", ref: id, aoResponder: ok => nota("resultados", ok ? 1 : 0) }); break;
      case 9: { const ops = embaralhar([...f.erros, ...f.cuidados.slice(0, 2)]);
        marcarTodos(c, ops, f.erros, { titulo: "Quais destas afirmações ou atitudes são ERROS comuns?", aoConferir: fr => { nota("erros", fr); registrar("reconstrucao", fr === 1, "pratica", id); } }); break; }
      case 10: { const ch = "proc:" + id; c.innerHTML = `<p class="lead">🌍 ${esc(f.aplicacao)}</p><label class="campo">Em uma ou duas frases: onde você já viu (ou poderia usar) este processo?<textarea id="eTx" rows="3">${esc(P.textos[ch] || "")}</textarea></label><button type="button" class="bt pri" id="eOk">Guardar</button><div id="eFb" aria-live="polite"></div>`;
        $("#eOk", c).onclick = () => { const v = $("#eTx", c).value.trim(); if (v.length < 15) { aviso($("#eFb", c), "info", "Escreva um pouco mais (pelo menos uma frase)."); return; } P.textos[ch] = v; salvar(); nota("aplicacao", 1); aviso($("#eFb", c), "ok", "Guardado. Só você vê este texto."); }; break; }
      case 11: { const tot = Object.keys(W).reduce((s, x) => s + (notas[x] || 0), 0), max = Object.values(W).reduce((a, b) => a + b, 0);
        const falt = Object.keys(W).filter(x => !feito.has(x));
        c.innerHTML = `<p class="lead">🏆 ${tot} de ${max} pontos.</p><div class="tabela"><table><thead><tr><th>Critério</th><th>Pontos</th></tr></thead><tbody>${Object.keys(W).map(x => `<tr><td>${ROT_EXP[x]}</td><td>${feito.has(x) ? notas[x] : "—"} / ${W[x]}</td></tr>`).join("")}</tbody></table></div>
          ${falt.length ? `<p class="feedback info">Etapas sem resposta: ${falt.map(x => ROT_EXP[x]).join(", ")}. Volte a elas para somar os pontos.</p>` : ""}<p class="dica">Vale a sua melhor tentativa: refazer nunca tira pontos.</p>`;
        if (feito.size) pontuar("processo:" + id, tot, max); break; }
    }
    box.focus({ preventScroll: true });
  };
  $("#prNav", el).onclick = e => { const b = e.target.closest("[data-k]"); if (b) { k = +b.dataset.k; etapa(); } };
  $("#prAnt", el).onclick = () => { if (k > 0) { k--; etapa(); } };
  $("#prProx", el).onclick = () => { if (k < ETAPAS.length - 1) { k++; etapa(); scrollTo({ top: el.offsetTop, behavior: "smooth" }); } };
  etapa();
  let c3 = null, morto = false; if (temCena(id)) cena3D($("#prCena", el), id).then(c => { if (morto) { c && c.parar(); } else c3 = c; });
  return { desmontar(){ morto = true; if (c3) c3.parar(); if (p3d) p3d.parar(); if (visor) visor.parar(); } };
}
