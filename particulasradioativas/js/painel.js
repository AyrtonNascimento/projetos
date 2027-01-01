/* RadioLab 3D · Painel pedagógico (V9.0, seção 34). #/painel (o meu painel; quem conduz turmas escolhe uma) · #/painel/<id da turma> · #/painel/demo
   Três visões: estudante (o próprio caminho, lido deste aparelho ou da conta), professor (as turmas que conduz, lidas do servidor) e
   administrador (as turmas dele e os pedidos de perfil de professor). Os dados de demonstração existem só para conhecer a tela e
   aparecem sempre com o selo DEMONSTRAÇÃO; os reais trazem a turma e a hora da leitura.
   Gráficos em SVG, com a paleta validada (skill de visualização de dados): um eixo, legenda quando há duas séries, dica ao passar o
   dedo ou o mouse e a mesma informação em tabela logo abaixo. */
import { $, $$, esc, api, msgErro, baixar } from "../../geometriamolecular/js/util.js";
import { MUNDOS, UNIDADES, carregarUnidade } from "./jornada/indice.js";
import { TEMAS } from "./banco/temas.js";
import { TRILHAS, nivelDe, vale } from "./blocos.js";
import { resumoUnidade } from "./unidade.js";
import * as XP from "./xp.js";

const chamar = (acao, corpo, extra) => api(acao, corpo, "radiolab-turmas.php", extra);
/* paleta validada (references/palette.md da skill): azul e laranja para duas séries; rampa azul para intensidade */
const AZUL = "#257de0", LARANJA = "#f47230", RAMPA = ["#eef5fd", "#cce3fd", "#9dc8f7", "#6aabf1", "#338ced", "#2370cd", "#1757ac", "#0e3d7e"];
const pct = (a, b) => b ? Math.round(a / b * 100) : null, num = v => v == null ? "—" : String(v).replace(".", ","), media = L => L.length ? L.reduce((s, x) => s + x, 0) / L.length : null;
const hoje = () => new Date().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

/* ---------- do resumo do servidor para um progresso que o xp.js entende (só contagens) ---------- */
export function deResumo(p){
  p = p || {}; const cheia = n => Array.from({ length: n || 0 }, (_, i) => "x" + i);
  const cq = {}; for (const k of Object.keys(XP.CONQ)) cq[k] = (p.feitos && p.feitos[k]) || (k === "ser" ? p.ser || [] : cheia((p.cq || {})[k]));
  const unidades = {}; for (const [k, r] of Object.entries(p.unidades || {})) unidades[k] = { ...r, at: cheia(r.at), t: r.t ? "x".repeat(20) : "" };
  return { trilha: p.trilha || "medio", vistas: p.vistas || [], jogos: p.jogos || [], unidades, cq, min: p.min || 0, uso: p.uso || { d3: 0, ra: 0, rv: 0 }, aval: p.aval || [], bqe: p.bqe || [], salas: p.salas || 0 };
}

/* ---------- os indicadores da seção 34, para uma pessoa ---------- */
export const DEF = [
  ["jornada", "Progresso na Jornada", "Unidades concluídas (os oito passos vistos e todas as questões respondidas) entre as 60 da Jornada Nuclear."],
  ["acertos", "Taxa de acertos", "Questões certas das unidades sobre as respondidas. As partidas do jogo têm a própria taxa, ao lado."],
  ["tentativas", "Tentativas", "Partidas jogadas, questões das unidades respondidas e questões do banco erradas ao menos uma vez."],
  ["tempo", "Tempo de atividade", "Minutos com o RadioLab aberto e visível na tela, contados de um em um a partir da V9.0. Não mede atenção."],
  ["dificeis", "Questões com maior dificuldade", "As questões das unidades com mais erros na turma e as do banco erradas por mais pessoas."],
  ["evolucao", "Evolução conceitual", "Porcentagem de acertos na avaliação diagnóstica e em cada simulado, na ordem em que foram feitos."],
  ["emissoes", "Domínio das emissões α, β e γ", "Acertos nas questões das unidades do Mundo 4 (Emissões nucleares)."],
  ["equacoes", "Domínio das equações", "Acertos nas questões das unidades do Mundo 5 e equações nucleares previstas certas no Construtor."],
  ["series", "Séries construídas", "Séries montadas do início ao fim no Construtor, sem o botão de completar (de 0 a 4)."],
  ["habilidade", "Desempenho por habilidade", "Acertos por tema do banco de questões na última avaliação (diagnóstica ou simulado)."],
  ["investigacoes", "Participação em investigações", "Investigações científicas concluídas (de 8) e experimentos do Laboratório concluídos (de 10)."],
  ["uso", "Uso de 3D, RA e RV", "Quantas vezes cada pessoa abriu um modelo 3D, a realidade aumentada ou a realidade virtual, contadas a partir da V9.0."]
];
const doMundo = (P, n) => { let c = 0, t = 0; UNIDADES.filter(u => u.m === n).forEach(u => { const q = Object.values((P.unidades[u.id] || {}).q || {}); t += q.length; c += q.filter(Boolean).length; }); return pct(c, t); };
export function indicadores(P){
  const us = Object.values(P.unidades), resp = us.reduce((s, r) => s + Object.keys(r.q || {}).length, 0), cert = us.reduce((s, r) => s + Object.values(r.q || {}).filter(Boolean).length, 0);
  const ja = P.jogos.reduce((s, j) => s + (j.a || 0), 0), jt = P.jogos.reduce((s, j) => s + (j.t || 0), 0), ult = P.aval.length ? P.aval[P.aval.length - 1] : null;
  const porMundo = MUNDOS.map(m => { const L = UNIDADES.filter(u => u.m === m.n); return pct(L.filter(u => resumoUnidade(P.unidades[u.id]).feita).length, L.length) || 0; });
  return { xp: XP.xp(P).total, nivel: XP.nivel(XP.xp(P).total), unidades: UNIDADES.filter(u => resumoUnidade(P.unidades[u.id]).feita).length, porMundo,
    resp, cert, acertos: pct(cert, resp), jogos: P.jogos.length, acertosJogo: pct(ja, jt), erradas: P.bqe.length, min: P.min,
    emissoes: doMundo(P, 4), equacoes: doMundo(P, 5), eq: (P.cq.eq || []).length, series: (P.cq.ser || []).length, inv: (P.cq.inv || []).length, exp: (P.cq.exp || []).length,
    aval: P.aval, diag: P.aval.find(a => a.t === "diag") || null, ultima: ult, uso: P.uso, aulas: typeof P.salas === "number" ? P.salas : Object.keys(P.salas || {}).length };
}

/* ---------- gráficos ---------- */
let dica = null;
function ligarDicas(raiz){
  if (!dica) { dica = document.createElement("div"); dica.className = "pn-dica"; dica.setAttribute("role", "tooltip"); dica.hidden = true; document.body.appendChild(dica); }
  const mostra = (alvo, x, y) => { dica.textContent = alvo.dataset.tip; dica.hidden = false; const r = dica.getBoundingClientRect(); dica.style.left = Math.min(innerWidth - r.width - 8, Math.max(8, x + 12)) + "px"; dica.style.top = Math.max(8, y - r.height - 10) + "px"; };
  raiz.addEventListener("pointermove", e => { const a = e.target.closest("[data-tip]"); if (a && raiz.contains(a)) mostra(a, e.clientX, e.clientY); else dica.hidden = true; });
  raiz.addEventListener("pointerleave", () => { dica.hidden = true; });
  raiz.addEventListener("focusin", e => { const a = e.target.closest("[data-tip]"); if (a) { const r = a.getBoundingClientRect(); mostra(a, r.left + r.width / 2, r.top); } });
  raiz.addEventListener("focusout", () => { dica.hidden = true; });
}
const tabela = (cab, linhas) => `<details class="pn-tab"><summary>Ver em tabela</summary><div class="rola"><table class="tab"><thead><tr>${cab.map(c => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead><tbody>${linhas.map(l => `<tr>${l.map((c, i) => i ? `<td>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`).join("")}</tr>`).join("")}</tbody></table></div></details>`;
const legenda = L => `<ul class="pn-leg">${L.map(([t, c]) => `<li><i style="background:${c}"></i>${esc(t)}</li>`).join("")}</ul>`;

/* barras horizontais de 0 a 100 %; uma série, ou duas (antes e depois) com legenda */
function barras(titulo, itens, { series = [["", AZUL]], sub = "" } = {}){
  const h = series.length > 1 ? 30 : 24, W = 640, E = 190, D = 44, H = itens.length * (h + 10) + 26;
  const x = v => E + (W - E - D) * (v || 0) / 100;
  const svg = `<svg viewBox="0 0 ${W} ${H}" class="pn-svg" role="img" aria-label="${esc(titulo)}">${[0, 25, 50, 75, 100].map(v => `<line x1="${x(v)}" x2="${x(v)}" y1="0" y2="${H - 20}" class="pn-grade"/><text x="${x(v)}" y="${H - 4}" class="pn-eixo" text-anchor="middle">${v}%</text>`).join("")}
    ${itens.map((it, i) => { const y = i * (h + 10) + 4, bh = series.length > 1 ? (h - 2) / 2 : h;
      return `<text x="${E - 8}" y="${y + h / 2 + 4}" class="pn-rot" text-anchor="end">${esc(it.t.length > 26 ? it.t.slice(0, 25) + "…" : it.t)}</text>`
        + series.map(([nome, cor], k) => { const v = it.v[k]; if (v == null) return `<text x="${E + 4}" y="${y + k * (bh + 2) + bh / 2 + 4}" class="pn-eixo">sem dado</text>`;
          const yy = y + k * (bh + 2); return `<g data-tip="${esc(`${it.t}${nome ? " · " + nome : ""}: ${v}%`)}" tabindex="0"><rect x="${E}" y="${yy - 3}" width="${W - E}" height="${bh + 6}" fill="transparent"/><rect x="${E}" y="${yy}" width="${Math.max(2, x(v) - E)}" height="${bh}" rx="4" fill="${cor}"/><text x="${x(v) + 6}" y="${yy + bh / 2 + 4}" class="pn-val">${v}%</text></g>`; }).join(""); }).join("")}</svg>`;
  return `<figure class="painel pn-g"><figcaption><h3>${esc(titulo)}</h3>${sub ? `<p class="dica">${sub}</p>` : ""}</figcaption>${series.length > 1 ? legenda(series) : ""}${svg}${tabela(["Item", ...series.map(s => s[0] || "Valor")], itens.map(it => [it.t, ...it.v.map(v => v == null ? "sem dado" : v + "%")]))}</figure>`;
}
/* linha: a evolução, tentativa por tentativa */
function linha(titulo, pontos, { sub = "" } = {}){
  if (!pontos.length) return `<figure class="painel pn-g"><figcaption><h3>${esc(titulo)}</h3></figcaption><p class="vazio">Ainda não há avaliação diagnóstica nem simulado. Eles ficam em Exercícios e avaliação.</p></figure>`;
  const W = 640, H = 240, E = 40, B = 34, T = 12, n = pontos.length, x = i => n === 1 ? (W + E) / 2 : E + 20 + (W - E - 40) * i / (n - 1), y = v => T + (H - T - B) * (1 - v / 100);
  const svg = `<svg viewBox="0 0 ${W} ${H}" class="pn-svg" role="img" aria-label="${esc(titulo)}">${[0, 50, 100].map(v => `<line x1="${E}" x2="${W}" y1="${y(v)}" y2="${y(v)}" class="pn-grade"/><text x="${E - 6}" y="${y(v) + 4}" class="pn-eixo" text-anchor="end">${v}%</text>`).join("")}
    <polyline points="${pontos.map((p, i) => `${x(i)},${y(p.v)}`).join(" ")}" fill="none" stroke="${AZUL}" stroke-width="2"/>
    ${pontos.map((p, i) => `<g data-tip="${esc(`${p.t}: ${p.v}%`)}" tabindex="0"><circle cx="${x(i)}" cy="${y(p.v)}" r="14" fill="transparent"/><circle cx="${x(i)}" cy="${y(p.v)}" r="5" fill="${AZUL}" stroke="#fff" stroke-width="2"/><text x="${x(i)}" y="${H - 12}" class="pn-eixo" text-anchor="middle">${esc(p.r)}</text></g>`).join("")}
    <text x="${x(n - 1)}" y="${y(pontos[n - 1].v) - 12}" class="pn-val" text-anchor="middle">${pontos[n - 1].v}%</text></svg>`;
  return `<figure class="painel pn-g"><figcaption><h3>${esc(titulo)}</h3>${sub ? `<p class="dica">${sub}</p>` : ""}</figcaption>${svg}${tabela(["Tentativa", "Acertos"], pontos.map(p => [p.t, p.v + "%"]))}</figure>`;
}
/* radar: os dez temas do banco */
function radar(titulo, itens, { sub = "" } = {}){
  const com = itens.filter(i => i.v != null);
  if (com.length < 3) return `<figure class="painel pn-g"><figcaption><h3>${esc(titulo)}</h3></figcaption><p class="vazio">Faça a avaliação diagnóstica ou um simulado para ver os temas.</p></figure>`;
  const S = 320, c = S / 2, R = 104, n = itens.length, ang = i => -Math.PI / 2 + 2 * Math.PI * i / n, P = (i, v) => [c + R * v / 100 * Math.cos(ang(i)), c + R * v / 100 * Math.sin(ang(i))];
  const svg = `<svg viewBox="0 0 ${S} ${S}" class="pn-svg pn-radar" role="img" aria-label="${esc(titulo)}">${[25, 50, 75, 100].map(v => `<polygon points="${itens.map((_, i) => P(i, v).join(",")).join(" ")}" class="pn-grade" fill="none"/>`).join("")}
    ${itens.map((it, i) => { const [x, y] = P(i, 118); return `<line x1="${c}" y1="${c}" x2="${P(i, 100)[0]}" y2="${P(i, 100)[1]}" class="pn-grade"/><text x="${x}" y="${y + 4}" class="pn-eixo" text-anchor="${Math.abs(x - c) < 8 ? "middle" : x > c ? "start" : "end"}">${esc(it.c)}</text>`; }).join("")}
    <polygon points="${itens.map((it, i) => P(i, it.v || 0).join(",")).join(" ")}" fill="${AZUL}" fill-opacity=".18" stroke="${AZUL}" stroke-width="2"/>
    ${itens.map((it, i) => it.v == null ? "" : `<g data-tip="${esc(`${it.t}: ${it.v}%`)}" tabindex="0"><circle cx="${P(i, it.v)[0]}" cy="${P(i, it.v)[1]}" r="12" fill="transparent"/><circle cx="${P(i, it.v)[0]}" cy="${P(i, it.v)[1]}" r="4" fill="${AZUL}" stroke="#fff" stroke-width="2"/></g>`).join("")}</svg>`;
  return `<figure class="painel pn-g"><figcaption><h3>${esc(titulo)}</h3>${sub ? `<p class="dica">${sub}</p>` : ""}</figcaption>${svg}${tabela(["Tema", "Acertos"], itens.map(i => [i.t, i.v == null ? "sem dado" : i.v + "%"]))}</figure>`;
}
/* mapa de calor: pessoas × mundos, % de unidades concluídas (uma cor, do claro ao escuro) */
function calor(titulo, linhas, { sub = "" } = {}){
  const cel = v => RAMPA[Math.min(RAMPA.length - 1, Math.round(v / 100 * (RAMPA.length - 1)))], tinta = v => v > 55 ? "#fff" : "#191919";
  return `<figure class="painel pn-g"><figcaption><h3>${esc(titulo)}</h3>${sub ? `<p class="dica">${sub}</p>` : ""}</figcaption>
    <div class="pn-rola" tabindex="0" role="region" aria-label="Mapa de calor (role para os lados)"><table class="pn-calor"><thead><tr><th scope="col">Estudante</th>${MUNDOS.map(m => `<th scope="col" title="${esc(m.t)}">M${m.n}</th>`).join("")}</tr></thead><tbody>${linhas.map(l => `<tr><th scope="row">${esc(l.nome)}</th>${l.v.map((v, i) => `<td style="background:${cel(v)};color:${tinta(v)}" data-tip="${esc(`${l.nome} · Mundo ${i + 1}: ${v}% das unidades`)}" tabindex="0">${v}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
    <p class="pn-esc" aria-hidden="true"><span>0%</span>${RAMPA.map(c => `<i style="background:${c}"></i>`).join("")}<span>100%</span></p><p class="dica">Números em porcentagem das unidades concluídas em cada mundo (M1 a M10).</p></figure>`;
}
const cartao = (t, v, s = "") => `<div><dt>${esc(t)}</dt><dd>${v}</dd>${s ? `<small>${s}</small>` : ""}</div>`;
const temasDe = aval => TEMAS.map(t => ({ t: t.t, c: t.t.split(" ")[0], v: aval && aval.tm && aval.tm[t.id] != null ? aval.tm[t.id] : null }));

/* ---------- exportar ---------- */
const celCsv = s => { s = String(s ?? ""); return `"${(/^[=+\-@]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; };
function exportar(nome, cab, linhas, tipo){
  if (tipo === "csv") return baixar(new Blob(["﻿" + [cab, ...linhas].map(l => l.map(celCsv).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }), nome + ".csv");
  const h = `<html><head><meta charset="utf-8"></head><body><table border="1"><tr>${cab.map(c => `<th>${esc(c)}</th>`).join("")}</tr>${linhas.map(l => `<tr>${l.map(c => `<td>${esc(String(c ?? ""))}</td>`).join("")}</tr>`).join("")}</table></body></html>`;
  baixar(new Blob(["﻿" + h], { type: "application/vnd.ms-excel" }), nome + ".xls");
}
const botoesExp = () => `<p class="linha pn-exp"><button type="button" class="btn" data-x="csv">Baixar CSV</button><button type="button" class="btn" data-x="xls">Baixar para o Excel</button><button type="button" class="btn" data-x="pdf">Imprimir ou salvar em PDF</button></p>`;

/* ---------- entrada ---------- */
export async function montar(el, ctx, [id]){
  if (id === "demo") return turma(el, ctx, demo(), true);
  if (id && /^\d+$/.test(id)) { el.innerHTML = `<p class="carregando">Lendo os dados da turma…</p>`; let R; try { R = await chamar("turma", null, "&id=" + id); } catch (e) { el.innerHTML = `<div class="vazio"><p>${esc(e.message)}</p><a class="btn" href="#/painel">Voltar</a></div>`; return; } return turma(el, ctx, R, false); }
  return inicio(el, ctx);
}

async function inicio(el, ctx){
  const logado = !!(window.GEPTEC_AUTH && GEPTEC_AUTH.usuario && !GEPTEC_AUTH.usuario.semInternet);
  el.innerHTML = `<div class="cab"><h1>Painel pedagógico</h1><p>Os indicadores de aprendizagem do RadioLab, em gráficos e tabelas. Cada estudante vê o próprio painel; quem conduz turmas vê o de cada turma.</p></div>
    <div id="pnT"></div><h2 class="pn-h">O meu painel</h2>${logado ? "" : `<p class="aviso-lab">Você está sem login: o painel mostra o progresso guardado só neste aparelho.</p>`}<div id="pnEu"></div>`;
  pessoa($("#pnEu"), ctx.progresso.dados);
  if (!logado) { $("#pnT").innerHTML = `<p class="dica">Professor? Entre com a sua conta para ver as turmas. <a href="#/painel/demo">Conhecer o painel com dados de demonstração</a>.</p>`; return; }
  try {
    const R = await chamar("eu"), T = $("#pnT"); if (!T) return;
    if (R.papel === "estudante") { T.innerHTML = `<p class="dica">Dá aula? Peça o perfil de professor em <a href="#/turmas">Turmas</a>. <a href="#/painel/demo">Ver o painel de turma com dados de demonstração</a>.</p>`; return; }
    const pend = (R.pedidos || []).filter(p => p.status === "pendente").length;
    T.innerHTML = `<section class="painel"><h2>${R.papel === "admin" ? "Visão de administrador" : "Visão de professor"}: as suas turmas</h2>${R.conduzo.length ? `<ul class="lst">${R.conduzo.map(t => `<li><a href="#/painel/${t.id}"><b>${esc(t.nome)}</b><small>${t.alunos === 1 ? "1 estudante" : t.alunos + " estudantes"} · ${esc((TRILHAS.find(x => x.id === t.trilha) || TRILHAS[1]).nome)}</small></a><span class="ao">Abrir o painel</span></li>`).join("")}</ul>` : `<p>Nenhuma turma ainda. Crie em <a href="#/turmas">Turmas</a>.</p>`}
      ${R.papel === "admin" ? `<p class="dica">${pend ? `<b>${pend} ${pend === 1 ? "pedido" : "pedidos"} de perfil de professor</b> esperando a sua decisão em <a href="#/turmas">Turmas</a>.` : "Nenhum pedido de perfil de professor pendente."} As APIs de turmas e de aula ao vivo têm passos no <a href="../admin/diagnostico.html">Diagnóstico</a>.</p>` : ""}
      <p class="dica"><a href="#/painel/demo">Ver o painel com dados de demonstração</a>.</p></section>`;
  } catch (e) { if ($("#pnT")) $("#pnT").innerHTML = `<p class="vazio">${esc(e.message)}</p>`; }
}

/* o painel de uma pessoa: os doze indicadores */
function pessoa(box, P){
  const I = indicadores(P), ev = I.aval.map((a, i) => ({ t: `${a.t === "diag" ? "Diagnóstica" : "Simulado"}${a.d ? " de " + a.d.split("-").reverse().join("/") : ""}`, r: a.t === "diag" ? "Diag." : `S${I.aval.slice(0, i + 1).filter(x => x.t === "sim").length}`, v: a.pc }));
  box.innerHTML = `<dl class="nums pn-nums">${cartao("Nível", esc(I.nivel.nome), `${I.xp.toLocaleString("pt-BR")} XP`)}${cartao("Unidades concluídas", `${I.unidades} de ${UNIDADES.length}`)}${cartao("Acertos nas unidades", I.acertos == null ? "—" : I.acertos + "%", `${I.cert} de ${I.resp}`)}${cartao("Acertos nas partidas", I.acertosJogo == null ? "—" : I.acertosJogo + "%", `${I.jogos} partidas`)}
      ${cartao("Tempo de atividade", `${I.min} min`)}${cartao("Séries construídas", `${I.series} de 4`)}${cartao("Investigações", `${I.inv} de 8`, `${I.exp} de 10 experimentos`)}${cartao("Uso de 3D, RA e RV", `${I.uso.d3} · ${I.uso.ra} · ${I.uso.rv}`, "3D · RA · RV")}</dl>
    <div class="pn-grade2">${barras("Unidades concluídas por mundo", MUNDOS.map((m, i) => ({ t: `${m.n}. ${m.t}`, v: [I.porMundo[i]] })))}
      ${barras("Domínio das emissões e das equações", [{ t: "Emissões α, β e γ (Mundo 4)", v: [I.emissoes] }, { t: "Equações nucleares (Mundo 5)", v: [I.equacoes] }], { sub: `Equações previstas certas no Construtor: ${I.eq}.` })}
      ${linha("Evolução conceitual", ev, { sub: "A diagnóstica e os simulados, na ordem em que você fez." })}
      ${radar("Desempenho por tema", temasDe(I.ultima), { sub: I.ultima ? `Da última avaliação (${I.ultima.t === "diag" ? "diagnóstica" : "simulado"}).` : "" })}</div>
    ${I.diag && I.ultima && I.ultima !== I.diag ? barras("Diagnóstica × última avaliação", TEMAS.map(t => ({ t: t.t, v: [I.diag.tm[t.id] ?? null, I.ultima.tm[t.id] ?? null] })), { series: [["Diagnóstica", AZUL], ["Última avaliação", LARANJA]] }) : ""}
    ${definicoes()}`;
  ligarDicas(box);
}
const definicoes = () => `<details class="painel pn-def"><summary>Como cada indicador é calculado</summary><dl>${DEF.map(([, t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join("")}</dl><p class="dica">Nada aqui lê o texto das reflexões e das hipóteses: o painel só sabe se a pessoa escreveu ou não. O tipo de deficiência nunca aparece; quem conduz vê só os ajustes do ♿ ligados, na página da turma.</p></details>`;

/* ---------- o painel de uma turma ---------- */
async function turma(el, ctx, R, eDemo){
  const T = R.turma, A = R.alunos.map(a => ({ ...a, P: deResumo(a.prog) })).map(a => ({ ...a, I: indicadores(a.P) }));
  let filtroT = "", filtroP = "";
  const sel = () => A.filter(a => (!filtroT || a.P.trilha === filtroT) && (!filtroP || String(a.id) === filtroP));
  el.innerHTML = `<div class="cab"><p class="un-mod"><a href="#/painel">Painel pedagógico</a>${eDemo ? "" : ` · <a href="#/turmas/${T.id}">Página da turma</a>`}</p><h1>${esc(T.nome)}</h1>
      <p>${eDemo ? `<span class="pn-selo demo">DEMONSTRAÇÃO</span> Estudantes e números inventados, só para conhecer o painel. Nada disto veio de pessoas reais.` : `<span class="pn-selo real">DADOS REAIS</span> Lidos do servidor em ${hoje()}, do progresso de ${A.length === 1 ? "1 estudante" : A.length + " estudantes"} da turma.`}</p></div>
    <section class="painel pn-filtros" aria-label="Filtros"><div class="linha"><label class="campo">Trilha<select id="pnFt"><option value="">Todas</option>${TRILHAS.map(t => `<option value="${t.id}">${esc(t.nome)}</option>`).join("")}</select></label><label class="campo">Estudante<select id="pnFp"><option value="">A turma toda</option>${A.map(a => `<option value="${a.id}">${esc(a.nome)}</option>`).join("")}</select></label></div>${botoesExp()}</section>
    <div id="pnC"></div>`;
  const C = $("#pnC");
  async function desenhar(){
    const L = sel(); if (!L.length) { C.innerHTML = `<p class="vazio">${A.length ? "Nenhum estudante com esse filtro." : "A turma ainda não tem estudantes. Passe o código da turma."}</p>`; return; }
    const m = k => { const v = L.map(a => a.I[k]).filter(x => x != null); return v.length ? Math.round(media(v)) : null; }, soma = k => L.reduce((s, a) => s + (a.I[k] || 0), 0);
    const diag = L.map(a => a.I.diag).filter(Boolean), ult = L.map(a => a.I.ultima).filter(Boolean), ultSim = L.map(a => [...a.I.aval].reverse().find(x => x.t === "sim")).filter(Boolean);
    const temaMedia = (lista, id) => { const v = lista.map(x => x.tm && x.tm[id]).filter(x => x != null); return v.length ? Math.round(media(v)) : null; };
    const maxAval = Math.max(0, ...L.map(a => a.I.aval.length)), ev = Array.from({ length: maxAval }, (_, i) => { const v = L.map(a => a.I.aval[i]).filter(Boolean); return { t: `${i + 1}ª avaliação (${v.length} ${v.length === 1 ? "pessoa" : "pessoas"})`, r: i ? `${i + 1}ª` : "1ª", v: Math.round(media(v.map(x => x.pc))) }; });
    const uso = { d3: L.reduce((s, a) => s + a.I.uso.d3, 0), ra: L.reduce((s, a) => s + a.I.uso.ra, 0), rv: L.reduce((s, a) => s + a.I.uso.rv, 0) }, comUso = L.filter(a => a.I.uso.ra + a.I.uso.rv > 0).length;
    C.innerHTML = `<h2 class="sr">Resultados da turma</h2><dl class="nums pn-nums">${cartao("Estudantes", L.length)}${cartao("Unidades concluídas, média", num((soma("unidades") / L.length).toFixed(1)), `de ${UNIDADES.length}`)}${cartao("Taxa de acertos", m("acertos") == null ? "—" : m("acertos") + "%", "nas unidades, média")}${cartao("Tentativas", soma("jogos") + soma("resp"), `${soma("jogos")} partidas e ${soma("resp")} respostas`)}
        ${cartao("Tempo de atividade", `${soma("min")} min`, `média de ${Math.round(soma("min") / L.length)} min por pessoa`)}${cartao("Séries construídas", soma("series"), "somando a turma")}${cartao("Investigações concluídas", soma("inv"), `${soma("exp")} experimentos`)}${cartao("Usaram RA ou RV", `${comUso} de ${L.length}`, `3D ${uso.d3} · RA ${uso.ra} · RV ${uso.rv} vezes`)}</dl>
      <div class="pn-grade2">${barras("Progresso na Jornada, por mundo", MUNDOS.map((x, i) => ({ t: `${x.n}. ${x.t}`, v: [Math.round(media(L.map(a => a.I.porMundo[i])))] })), { sub: "Média das unidades concluídas em cada mundo." })}
        ${barras("Domínio das emissões e das equações", [{ t: "Emissões α, β e γ (Mundo 4)", v: [m("emissoes")] }, { t: "Equações nucleares (Mundo 5)", v: [m("equacoes")] }], { sub: `Média entre quem respondeu. Equações certas no Construtor, somando a turma: ${soma("eq")}.` })}
        ${linha("Evolução conceitual", ev, { sub: "Média de acertos da turma na 1ª, 2ª, 3ª… avaliação de cada pessoa (a 1ª costuma ser a diagnóstica)." })}
        ${radar("Desempenho por habilidade", TEMAS.map(t => ({ t: t.t, c: t.t.split(" ")[0], v: temaMedia(ult, t.id) })), { sub: `Última avaliação de cada pessoa (${ult.length} ${ult.length === 1 ? "pessoa" : "pessoas"}).` })}</div>
      ${diag.length && ultSim.length ? barras("Diagnóstica × último simulado", TEMAS.map(t => ({ t: t.t, v: [temaMedia(diag, t.id), temaMedia(ultSim, t.id)] })), { series: [["Diagnóstica", AZUL], ["Último simulado", LARANJA]], sub: `Médias por tema: ${diag.length} diagnósticas e ${ultSim.length} simulados.` }) : `<section class="painel"><h3>Diagnóstica × último simulado</h3><p class="vazio">Aparece quando a turma tiver feito a avaliação diagnóstica e pelo menos um simulado.</p></section>`}
      ${calor("Mapa de calor: cada estudante em cada mundo", L.map(a => ({ nome: a.nome, v: a.I.porMundo })), { sub: "Quanto mais escuro, mais unidades concluídas." })}
      <div id="pnD"></div>
      <section class="painel pn-g"><h3>Estudantes</h3><div class="rola"><table class="tab"><thead><tr><th scope="col">Estudante</th><th scope="col">Nível</th><th scope="col">Unidades</th><th scope="col">Acertos</th><th scope="col">Partidas</th><th scope="col">Minutos</th><th scope="col">Séries</th><th scope="col">Investigações</th><th scope="col">3D · RA · RV</th><th scope="col">Último uso</th></tr></thead>
        <tbody>${L.map(a => `<tr><th scope="row">${esc(a.nome)}</th><td>${esc(a.I.nivel.nome)}</td><td>${a.I.unidades}</td><td>${a.I.acertos == null ? "—" : a.I.acertos + "%"}</td><td>${a.I.jogos}</td><td>${a.I.min}</td><td>${a.I.series}</td><td>${a.I.inv}</td><td>${a.I.uso.d3} · ${a.I.uso.ra} · ${a.I.uso.rv}</td><td>${a.ultima ? a.ultima.split("-").reverse().join("/") : "—"}</td></tr>`).join("")}</tbody></table></div></section>
      ${definicoes()}`;
    ligarDicas(C);
    dificeis(L).then(Q => { const d = $("#pnD"); if (!d) return; d.innerHTML = `<section class="painel pn-g"><h3>Questões com maior dificuldade</h3>${Q.length ? `<ul class="plac">${Q.map(x => `<li><span>${esc(x.p)}</span><b>${x.e} de ${x.n} erraram</b><i style="width:${pct(x.e, x.n)}%"></i><small>${esc(x.onde)}</small></li>`).join("")}</ul>` : `<p class="vazio">Nenhuma questão com erros ainda.</p>`}</section>`; });
  }
  async function dificeis(L){
    const M = new Map(), us = UNIDADES.filter(u => L.some(a => a.P.unidades[u.id] && Object.values(a.P.unidades[u.id].q || {}).some(v => !v)));
    for (const u of us.slice(0, 30)) {
      const U = await carregarUnidade(u.id); if (!U) continue;
      L.forEach(a => { const r = a.P.unidades[u.id]; if (!r) return; const Q = (U.q || []).filter(q => vale(q, nivelDe(a.P.trilha))); if (r.n && r.n !== Q.length) return;
        Object.entries(r.q || {}).forEach(([i, ok]) => { const q = Q[i]; if (!q) return; const x = M.get(q) || { p: q.p.replace(/<[^>]+>/g, ""), onde: `Unidade ${u.t}`, n: 0, e: 0 }; x.n++; if (!ok) x.e++; M.set(q, x); }); });
    }
    const bq = new Map(); L.forEach(a => a.P.bqe.forEach(id => bq.set(id, (bq.get(id) || 0) + 1)));
    if (bq.size) { const B = await import("./banco/indice.js"); const todas = B.banco(ctx.D); [...bq].forEach(([id, e]) => { const q = todas.find(x => x.id === id); if (q) M.set(id, { p: q.enun, onde: "Banco de questões", n: L.length, e }); }); }
    return [...M.values()].filter(x => x.e).sort((a, b) => b.e / b.n - a.e / a.n || b.e - a.e).slice(0, 8);
  }
  $("#pnFt").onchange = e => { filtroT = e.target.value; desenhar(); };
  $("#pnFp").onchange = e => { filtroP = e.target.value; desenhar(); };
  $$("[data-x]", el).forEach(b => b.onclick = () => {
    if (b.dataset.x === "pdf") return window.print();
    const L = sel(), cab = ["Estudante", "Trilha", "Nível", "XP", "Unidades concluídas", "Acertos nas unidades (%)", "Partidas", "Acertos nas partidas (%)", "Minutos", "Emissões (%)", "Equações (%)", "Séries", "Investigações", "Experimentos", "Última avaliação (%)", "Usos de 3D", "Usos de RA", "Usos de RV", "Último uso"];
    exportar(`radiolab-painel-${eDemo ? "demonstracao" : T.codigo}`, cab, L.map(a => [a.nome, a.P.trilha, a.I.nivel.nome, a.I.xp, a.I.unidades, a.I.acertos ?? "", a.I.jogos, a.I.acertosJogo ?? "", a.I.min, a.I.emissoes ?? "", a.I.equacoes ?? "", a.I.series, a.I.inv, a.I.exp, a.I.ultima ? a.I.ultima.pc : "", a.I.uso.d3, a.I.uso.ra, a.I.uso.rv, a.ultima || ""]), b.dataset.x);
  });
  desenhar();
}

/* ---------- dados de demonstração (inventados; sempre com o selo) ---------- */
export function demo(){
  const nomes = ["Estudante A", "Estudante B", "Estudante C", "Estudante D", "Estudante E", "Estudante F"];
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const alunos = nomes.map((nome, k) => {
    const unidades = {}; UNIDADES.forEach(u => { if (u.m > 3 + k || r() < 0.2) return; const n = 3, q = {}; for (let i = 0; i < n; i++) q[i] = r() < 0.55 + k * 0.05 ? 1 : 0; unidades[u.id] = { p: [1, 2, 3, 4, 5, 6, 7, 8], q, n, at: 2, t: 1 }; });
    const tm = () => Object.fromEntries(TEMAS.map(t => [t.id, Math.round(30 + r() * 60)]));
    const aval = [{ t: "diag", pc: Math.round(35 + r() * 25), d: "2027-01-02", tm: tm() }, ...(k % 3 ? [{ t: "sim", pc: Math.round(55 + r() * 35), d: "2027-01-20", tm: tm() }] : [])];
    return { id: k + 1, nome, ultima: "2027-01-2" + (k % 9), prog: { trilha: k === 5 ? "enem" : "medio", vistas: [], unidades, jogos: Array.from({ length: 2 + k }, () => ({ m: "classico", n: "1", a: 5 + Math.round(r() * 5), t: 10 })),
      cq: { eq: Math.round(r() * 12), inv: Math.round(r() * 4), exp: Math.round(r() * 6), bq: 10 }, ser: ["u238", "th232"].slice(0, k % 3), min: 40 + Math.round(r() * 200), aval, uso: { d3: Math.round(r() * 30), ra: Math.round(r() * 4), rv: Math.round(r() * 3) }, bqe: [], salas: 1 } };
  });
  return { turma: { id: 0, codigo: "DEMO00", nome: "Turma de demonstração", trilha: "medio" }, alunos };
}
