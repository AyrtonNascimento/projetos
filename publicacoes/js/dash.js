/* GEPTEC Publicações · dashboard automático de uma publicação: gráficos, infográficos, animações e modo apresentação.
   montar(el, item, { dados, catalogo, equipe, admin }) · admin: pode salvar cada parte em imagem (dash-foto.js) · · "dados" vem da API (dash ou g_dash); o resto sai dos campos da publicação (dash-dados.js).
   Movimento: respeita o sistema, o botão de acessibilidade e o botão "Pausar". Todo gráfico tem tabela ou texto equivalente. */
import { $, $$, esc, num, dataPub, dataBR, LINHAS, SITUACOES, ACESSIB, PORTAL, autoresTxt, baixarTexto, csv, aviso } from "./base.js";
import { analisar, parecidas } from "./dash-dados.js";
import { rede, fundo } from "./dash-rede.js";

const NAT = { original: "Dado da publicação", sintese: "Síntese", interpretacao: "Interpretação da equipe", sugestao: "Sugestão pedagógica", ilustracao: "Ilustração" };
const S = k => `var(--s${k % 5 + 1})`, f1 = v => Number(v).toLocaleString("pt-BR", { maximumFractionDigits: 2 }), pc = (v, t) => (v / t * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%";
const ICONE = { livro: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM8 7h7M8 11h7", pessoa: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6", data: "M5 5h14v15H5zM5 10h14M9 3v4M15 3v4", alvo: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", lugar: "M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", chave: "M8 11V8a4 4 0 0 1 8 0M6 11h12v9H6z", area: "M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8" };
const ico = k => `<svg class="db-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONE[k]}"/></svg>`;
/* número que sobe; o valor final fica sempre no texto para leitor de tela */
const conta = (v, txt, dec = 0) => `<span class="sr">${esc(txt)}</span><span aria-hidden="true" data-conta="${v}" data-dec="${dec}" data-txt="${esc(txt)}">${esc(txt)}</span>`;
const tabela = (cab, ls, t = "Ver em tabela") => `<details class="db-tab"><summary>${t}</summary><div class="pb-tab"><table><thead><tr>${cab.map(c => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead><tbody>${ls.map(l => `<tr>${l.map((c, k) => k ? `<td>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`).join("")}</tr>`).join("")}</tbody></table></div></details>`;
const dica = (v, r) => `data-dica="${esc(v)}" data-dica2="${esc(r)}"`;
const fonteDe = x => x.onde || x.pg ? `<p class="db-fonte">Fonte: ${esc([x.onde, x.pg && "p. " + x.pg].filter(Boolean).join(", "))}</p>` : "";
const trechos = (l, t = "Ver o trecho") => `<details class="db-tab"><summary>${t}</summary>${[...new Set(l)].map(f => `<blockquote>${esc(f)}</blockquote>`).join("")}</details>`;

/* ---------- formas ---------- */
const DESENHO = [[/alun|estudant|profess|docent|discent|particip|pessoa|jogador|pesquisador|criança|jove/i, "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 10c0-5 3-8 7-8s7 3 7 8z"], [/public|dissert|tese|artigo|trabalho|estudo|livro|capítulo|documento/i, "M6 2h8l5 5v15H6z"]];
const legenda = (ps, t) => `<ul class="db-leg">${ps.map((p, k) => `<li><i style="background:${S(k)}"></i><b>${esc(p.txt ?? f1(p.v))}</b> ${esc(p.rot)}${t && t !== 100 ? ` <small>${pc(p.v, t)}</small>` : ""}</li>`).join("")}</ul>`;
function pictograma(ps, tot){
  let k = 0; const n = ps.reduce((a, p) => a + p.v, 0), d = DESENHO.find(([r]) => r.test([tot, ...ps.map(p => p.rot)].join(" ")))?.[1] || "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z";
  return `<div class="db-pic${n > 40 ? " mini" : ""}" aria-hidden="true">${ps.map((p, c) => Array.from({ length: p.v }, () => `<svg viewBox="0 0 24 24" style="--i:${k++};fill:${S(c)}" ${dica(f1(p.v), p.rot)}><path d="${d}"/></svg>`).join("")).join("")}</div>${legenda(ps, n)}`;
}
function rosca(ps, centro, rot){
  const t = ps.reduce((a, p) => a + p.v, 0) || 1, R = 70, C = 2 * Math.PI * R, g = ps.length > 1 ? 3 : 0; let a = 0;
  const arcos = ps.map((p, k) => { const q = p.v / t * C, L = Math.max(1, q - g), r = `<circle class="db-arco" cx="100" cy="100" r="${R}" style="stroke:${S(k)};stroke-dasharray:${L} ${C - L};stroke-dashoffset:${-a};--c:${C};--i:${k}" ${dica((p.txt ?? f1(p.v)) + " · " + pc(p.v, t), p.rot)}/>`; a += q; return r; }).join("");
  return `<div class="db-rosca"><svg viewBox="0 0 200 200" aria-hidden="true">${arcos}<text x="100" y="${rot ? 101 : 109}" class="db-cent${String(centro).length > 6 ? " p" : ""}">${esc(centro)}</text>${rot ? `<text x="100" y="119" class="db-cent2">${esc(rot.length > 16 ? rot.split(" ")[0] : rot)}</text>` : ""}</svg>${legenda(ps, t)}</div>`;
}
const barras = (ps, un = "") => { const m = Math.max(...ps.map(p => Math.abs(p.v)), 1e-9); return `<ul class="db-bar">${ps.map((p, k) => `<li ${dica(f1(p.v) + un, p.rot)}><span>${esc(p.rot)}</span><div><i style="width:${Math.max(.8, Math.abs(p.v) / m * 100)}%;--i:${k}"></i><b>${f1(p.v)}${un}</b></div></li>`).join("")}</ul>`; };
const funil = (ps, un) => { const m = Math.max(...ps.map(p => p.v), 1e-9); return `<ol class="db-funil">${ps.map((p, k) => `<li ${dica(f1(p.v) + un, p.rot)}><i style="--i:${k};width:${Math.max(1.5, p.v / m * 100)}%"></i><b>${f1(p.v)}${un}</b> <span>${esc(p.rot)}</span></li>`).join("")}</ol>`; };
const anel = p => { const C = 2 * Math.PI * 44; return `<li><svg viewBox="0 0 110 110" aria-hidden="true"><circle cx="55" cy="55" r="44" class="db-trilho"/><circle cx="55" cy="55" r="44" class="db-arco fino" style="stroke:var(--s1);stroke-dasharray:${p.v / 100 * C} ${C};--c:${C};--i:0"/><text x="55" y="62" class="db-cent m">${esc(p.txt)}</text></svg><span><span class="sr">${esc(p.txt)} </span>${esc(p.rot)}</span>${p.pg ? `<small>p. ${esc(p.pg)}</small>` : ""}</li>`; };
const fluxo = l => `<ol class="db-fluxo">${l.map((x, k) => `<li style="--i:${k}"><b aria-hidden="true">${k + 1}</b><span>${esc(x)}</span></li>`).join("")}</ol>`;

/* linhas: uma ou mais séries, com régua que segue o ponteiro; redesenha ao mudar a largura */
function linhas(el, xs, series, un = ""){
  const todos = series.flatMap(s => s.v), int = todos.every(Number.isInteger), mn = Math.min(0, ...todos), faixa = Math.max(...todos, 1) - mn, p0 = 10 ** Math.floor(Math.log10(faixa / 4)), bom = [1, 2, 5, 10].map(k => k * p0).find(k => faixa / k <= 4.001), ps = int ? Math.max(1, bom) : bom, i0 = Math.floor(mn / ps), n = Math.ceil((mn + faixa) / ps - 1e-9) - i0, base = i0 * ps, top = (i0 + n) * ps;
  const des = () => {
    const W = Math.max(260, el.clientWidth), H = W < 520 ? 210 : 250, e = 46, d = 16, t = 14, b = 30, X = k => e + (xs.length > 1 ? k * (W - e - d) / (xs.length - 1) : (W - e - d) / 2), Y = v => t + (top - v) / (top - base) * (H - t - b), cada = Math.ceil(xs.length / Math.max(2, Math.floor((W - e) / 78)));
    const grade = Array.from({ length: n + 1 }, (_, k) => base + k * ps).map(v => `<line class="${Math.abs(v) < 1e-9 ? "eixo" : "grade"}" x1="${e}" x2="${W - d}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${e - 8}" y="${Y(v) + 4}" text-anchor="end">${f1(v)}</text>`).join("");
    const datas = xs.map((x, k) => k % cada ? "" : `<text x="${X(k)}" y="${H - 8}" text-anchor="${xs.length > 1 && X(k) > W - 50 ? "end" : xs.length > 1 && !k ? "start" : "middle"}">${esc(x)}</text>`).join("");
    const tracos = series.map((s, q) => { const pt = s.v.map((v, k) => `${X(k)} ${Y(v)}`); return `${series.length === 1 && xs.length > 1 ? `<path class="area" style="fill:${S(q)}" d="M${X(0)} ${Y(0)}L${pt.join("L")}L${X(xs.length - 1)} ${Y(0)}Z"/>` : ""}<path class="traco" pathLength="1" style="stroke:${S(q)}" d="M${pt.join("L")}"/><circle class="fim" r="5" cx="${X(xs.length - 1)}" cy="${Y(s.v.at(-1))}" style="fill:${S(q)}"/>`; }).join("");
    el.innerHTML = `<svg class="db-lin" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${grade}${datas}<line class="regua" y1="${t}" y2="${H - b}" visibility="hidden"/>${tracos}</svg>`;
    const sv = el.firstChild, rg = $(".regua", sv);
    sv.onpointermove = ev => { const k = Math.max(0, Math.min(xs.length - 1, Math.round((ev.clientX - sv.getBoundingClientRect().left - e) / ((W - e - d) / Math.max(1, xs.length - 1))))); rg.setAttribute("visibility", "visible"); rg.setAttribute("x1", X(k)); rg.setAttribute("x2", X(k)); mostraDica(ev, series.map((s, q) => [f1(s.v[k]) + un, s.nome, S(q)]), xs[k]); };
    sv.onpointerleave = () => { rg.setAttribute("visibility", "hidden"); somDica(); };
  };
  des(); let w = el.clientWidth; new ResizeObserver(() => { if (el.clientWidth && Math.abs(el.clientWidth - w) > 4) { w = el.clientWidth; des(); } }).observe(el);
}
/* gráfico feito pela equipe no Studio */
function graficoHTML(g, alt = ""){
  const un = g.unidade === "%" ? "%" : g.unidade ? " " + g.unidade : "", ps = g.rotulos.map((r, k) => ({ rot: r, v: g.valores[k] })), pos = ps.every(p => p.v >= 0), soma = ps.reduce((a, p) => a + p.v, 0);
  const d = g.tipo === "linhas" ? `<div data-linhas="${esc(JSON.stringify({ xs: g.rotulos, v: g.valores, un }))}"></div>`
    : g.tipo === "setores" && pos && ps.length < 6 ? rosca(ps, f1(soma) + (un === "%" ? "%" : ""), un === "%" ? "" : g.unidade)
    : g.tipo === "funil" && pos ? funil(ps, un)
    : g.tipo === "pictograma" && soma <= 100 && ps.length < 6 && ps.every(p => Number.isInteger(p.v) && p.v >= 0) ? pictograma(ps, g.unidade || "")
    : barras(ps, un);
  return `<div role="img" aria-label="${esc(alt || ps.map(p => `${p.rot}: ${f1(p.v)}${un}`).join("; "))}">${d}</div>${tabela(["Item", g.unidade || "Valor"], ps.map(p => [p.rot, f1(p.v)]))}`;
}

/* ---------- dica que segue o ponteiro ---------- */
let cx; const somDica = () => { if (cx) cx.hidden = true; };
function mostraDica(ev, ls, tit){
  const casa = ev.target.closest(".db") || document.body;
  if (!cx || cx.parentElement !== casa) { cx?.remove(); cx = document.createElement("div"); cx.className = "db-dica"; cx.setAttribute("aria-hidden", "true"); casa.append(cx); }
  cx.replaceChildren(); if (tit) { const p = document.createElement("small"); p.textContent = tit; cx.append(p); }
  for (const [v, r, c] of ls) { const p = document.createElement("div"); if (c) { const i = document.createElement("i"); i.style.background = c; p.append(i); } const b = document.createElement("b"); b.textContent = v; p.append(b, " " + r); cx.append(p); }
  cx.hidden = false; const w = cx.offsetWidth, h = cx.offsetHeight;
  cx.style.left = Math.max(6, Math.min(innerWidth - w - 6, ev.clientX + 14)) + "px"; cx.style.top = (ev.clientY - h - 12 < 6 ? ev.clientY + 18 : ev.clientY - h - 12) + "px";
}

/* ---------- acessos: por dia; depois de dois meses, por mês ---------- */
function serieAcessos(l){
  if (!l.length) return null;
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, d0 = new Date(l[0].dia + "T12:00"), hoje = new Date(); hoje.setHours(12, 0, 0, 0);
  const dias = Math.round((hoje - d0) / 864e5) + 1, mes = dias > 62, ch = []; if (dias < 7) d0.setDate(d0.getDate() - (7 - dias));
  for (const d = new Date(d0); d <= hoje; d.setDate(d.getDate() + 1)) { const k = iso(d).slice(0, mes ? 7 : 10); if (ch.at(-1) !== k) ch.push(k); }
  const de = e => ch.map(k => l.filter(x => x.evento === e && x.dia.startsWith(k)).reduce((a, x) => a + +x.n, 0));
  return { mes, xs: ch.map(k => mes ? k.slice(5) + "/" + k.slice(2, 4) : k.slice(8) + "/" + k.slice(5, 7)), ver: de("ver"), baixar: de("baixar") };
}

/* ---------- monta ---------- */
export function montar(el, i, { dados = {}, catalogo = [], equipe = null, admin = false } = {}){
  const A = analisar(i), B = i.dados?.biblio || {}, par = parecidas(i, catalogo, 7), oc = new Set(dados.ocultos || []), T = dados.termos, folha = [["Parte", "Item", "Valor", "Página"]], cards = [];
  const movel = () => !el.classList.contains("parado") && !matchMedia("(prefers-reduced-motion:reduce)").matches && !document.documentElement.classList.contains("a11y-movimento");
  const olho = k => equipe ? `<button class="btn sm db-olho" type="button" data-oculta="${esc(k)}" aria-pressed="${oc.has(k)}">${oc.has(k) ? "Mostrar" : "Ocultar"}</button>` : "", some = k => oc.has(k) && !equipe;
  const card = (k, t, h, { w = 3, sub = "" } = {}) => { if (h && !some(k)) cards.push(`<section class="db-card w${w}${oc.has(k) ? " oculto" : ""}" data-card="${esc(k)}"><header><h3>${esc(t)}</h3>${admin || equipe ? `<div class="db-ac">${admin ? `<button class="btn sm" type="button" data-foto aria-label="Salvar imagem: ${esc(t)}">Salvar imagem</button>` : ""}${olho(k)}</div>` : ""}</header>${sub ? `<p class="db-sub">${esc(sub)}</p>` : ""}${h}</section>`); };
  const linha = (p, r, v, pg = "") => folha.push([p, r, v, pg]);

  // em um minuto
  const min = [["livro", "O que é", [i.categoria_nome, SITUACOES[i.situacao]].filter(Boolean).join(". ")], ["pessoa", i.autores.length > 1 ? `Quem fez (${i.autores.length})` : "Quem fez", autoresTxt(i, 3)], ["data", "Quando", dataPub(i.data)], ["lugar", "Onde saiu", B.veiculo || B.instituicao], ["area", "Área", B.area],
    ["alvo", "Para quem", i.niveis.join(", ") || i.dados?.pedagogico?.publico], ["chave", "Acesso", [{ aberto: "Aberto", restrito: "Restrito", pago: "Pago" }[i.acesso], i.licenca === "reservados" ? "direitos reservados" : i.licenca].filter(Boolean).join(", ")]].filter(x => x[2]);
  min.forEach(m => linha("Em um minuto", m[1], m[2]));
  card("minuto", "Em um minuto", `<ul class="db-min">${min.map(([c, t, v], k) => `<li style="--i:${k}">${ico(c)}<div><small>${esc(t)}</small><b>${esc(v)}</b></div></li>`).join("")}</ul>`, { w: 6 });

  // números do texto
  const ns = A.num.filter(n => !some(n.chave)); ns.forEach(n => linha("Números", n.rot, n.txt, n.pg));
  if (ns.length) card("numeros", "Os números da publicação", `<ul class="db-num">${ns.map((n, k) => `<li class="${oc.has(n.chave) ? "oculto" : ""}" style="--i:${k}"><b class="${n.txt.length > 8 ? "p" : ""}">${n.faixa ? esc(n.txt) : conta(n.v, n.txt, n.dec)}</b><span>${esc(n.rot)}</span><small>${n.pg ? "p. " + esc(n.pg) : esc(n.onde)}</small>${olho(n.chave)}</li>`).join("")}</ul>${trechos(ns.map(n => n.f), "Ver os trechos de onde saíram")}`, { w: 6 });

  // proporções: só quando a soma das partes fecha
  for (const p of A.partes) {
    const pic = !p.pct && p.total.v <= 100 && p.itens.length < 6 && p.itens.every(x => Number.isInteger(x.v)); p.itens.forEach(x => linha("Proporção", x.rot, x.txt, p.pg));
    card(p.chave, p.pct ? "Como se divide" : `${p.total.txt} ${p.total.rot}`, `<div role="img" aria-label="${esc(p.itens.map(x => `${x.txt} ${x.rot}`).join("; "))}">${pic ? pictograma(p.itens, p.total.rot) : p.itens.length < 6 ? rosca(p.itens, p.total.txt, p.pct ? "" : p.total.rot) : barras(p.itens, p.pct ? "%" : "")}</div>${tabela(["Parte", "Valor", "Do total"], p.itens.map(x => [x.rot, x.txt, pc(x.v, p.total.v)]))}${trechos([p.f])}${fonteDe(p)}`, { sub: pic ? "Cada desenho é uma unidade." : "" });
  }
  const pcs = A.pcts.filter(n => !some(n.chave)); pcs.forEach(n => linha("Percentuais", n.rot, n.txt, n.pg));
  if (pcs.length) card("percentuais", "Percentuais citados", `<ul class="db-aneis">${pcs.map(anel).join("")}</ul>${trechos(pcs.map(n => n.f), "Ver os trechos")}`, { w: pcs.length > 3 ? 6 : 3 });

  // gráficos e textos aprovados pela equipe (o que veio só do cadastro já está nas outras partes)
  (dados.componentes || []).filter(c => c.grafico || c.conf !== "cadastro").forEach((c, k) => {
    if (c.grafico) c.grafico.rotulos.forEach((r, q) => linha(c.titulo, r, c.grafico.valores[q], c.pagina)); else if (c.valor) linha("Indicador", c.titulo, c.valor, c.pagina);
    card("equipe/" + (c.titulo || String(k)).slice(0, 60), c.titulo || "Destaque", `${c.valor && !c.grafico ? `<p class="db-valor">${esc(c.valor)}</p>` : ""}${c.texto ? `<p class="pb-texto">${esc(c.texto)}</p>` : ""}${c.grafico ? graficoHTML(c.grafico, c.alt) : ""}${c.itens?.length ? c.tipo === "fluxo" ? fluxo(c.itens) : `<ul>${c.itens.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}<p class="db-fonte">${esc([NAT[c.natureza], c.pagina && "p. " + c.pagina].filter(Boolean).join(", "))}</p>`, { w: c.tipo === "fluxo" ? 6 : 3 });
  });

  // tempo
  if (A.periodo) {
    const p = A.periodo, ano = i.ano, a0 = Math.min(p.de, ano), a1 = Math.max(p.ate, ano), tot = Math.max(1, a1 - a0), X = a => (a - a0) / tot * 100, marcas = Array.from({ length: tot + 1 }, (_, k) => a0 + k).filter(a => tot <= 20 || a === a0 || a === a1 || a % 10 === 0);
    linha("Período citado", "de", p.de, p.pg); linha("Período citado", "até", p.ate, p.pg);
    card("periodo", "Linha do tempo", `<div class="db-tempo" role="img" aria-label="Período citado: ${p.de} a ${p.ate}. Publicação: ${ano}."><div class="faixa" style="left:${X(p.de)}%;width:${X(p.ate) - X(p.de)}%"></div>${marcas.map(a => `<i style="left:${X(a)}%"></i>`).join("")}<b style="left:${X(p.de)}%">${p.de}</b><b style="left:${X(p.ate)}%">${p.ate}</b><em style="left:${X(ano)}%" class="${X(ano) > 70 ? "dir" : ""}"><u></u>Publicação, ${ano}</em></div>${trechos([p.f])}${fonteDe(p)}`, { w: 6, sub: `Período citado no texto: ${p.de} a ${p.ate}.` });
  }
  if (A.tempos.length) {
    const v = t => t.de === t.ate ? `${t.de} min` : `${t.de} a ${t.ate} min`, m = Math.max(...A.tempos.map(t => t.ate)), p = [5, 10, 15, 20, 30, 60, 120].find(q => m / q <= 5) || 240, top = Math.ceil(m / p) * p; A.tempos.forEach(t => linha("Duração", t.rot, v(t)));
    card("duracao", "Quanto tempo leva", `<div class="db-faixas" role="img" aria-label="${esc(A.tempos.map(t => `${t.rot}: ${v(t)}`).join("; "))}">${A.tempos.map((t, k) => `<div ${dica(v(t), t.rot)}><span>${esc(t.rot)} <b>${v(t)}</b></span><div class="tri"><i style="--i:${k};left:${t.de === t.ate ? 0 : t.de / top * 100}%;width:${(t.de === t.ate ? t.ate : t.ate - t.de) / top * 100}%"></i></div></div>`).join("")}<div class="eixo">${Array.from({ length: top / p + 1 }, (_, k) => `<span>${k * p}</span>`).join("")}</div></div><p class="db-fonte">Em minutos. Fonte: cadastro do produto.</p>`);
  }

  // etapas e listas
  for (const p of A.passos) {
    p.itens.forEach((x, k) => linha(p.titulo, String(k + 1), x, p.pg));
    card(p.chave, p.titulo, `${p.fluxo ? fluxo(p.itens) : `<ul class="db-lista">${p.itens.map((x, k) => `<li style="--i:${k}">${esc(x)}</li>`).join("")}</ul>`}${p.mais ? `<p class="db-fonte">E mais ${p.mais}.</p>` : ""}${p.pg ? `<p class="db-fonte">Fonte: p. ${esc(p.pg)}</p>` : ""}`, { w: p.fluxo || p.itens.length > 5 ? 6 : 3 });
  }
  if (A.cita) card("frase", "Uma frase da publicação", `<blockquote class="db-cita">${esc(A.cita.f)}.</blockquote>${fonteDe(A.cita)}`, { w: 6 });

  // conexões e acessibilidade
  const comum = r => [r.palavras.length && r.palavras.join(", "), r.autores.length && "autoria", r.linhas.length && "Linha " + r.linhas.join(" e ")].filter(Boolean).join("; ") || "mesma categoria ou área";
  card("rede", "Como esta publicação se conecta", `<div data-rede></div><ul class="db-leg"><li><i class="q"></i>Linha de Pesquisa</li>${i.palavras.length ? `<li><i style="background:var(--s1);border-radius:50%"></i>Palavra-chave</li>` : ""}${i.autores.length ? `<li><i class="l"></i>Autoria</li>` : ""}${par.length ? `<li><i class="d"></i>Outra publicação</li>` : ""}</ul>${par.length ? tabela(["Publicação", "O que tem em comum"], par.map(r => [r.x.titulo, comum(r)]), "Ver em lista") : ""}`, { w: 6, sub: par.length ? "Passe o ponteiro para destacar as ligações. Toque numa publicação para abrir." : "" });
  if (i.acessib.length) card("acessib", "Recursos de acessibilidade", `<ul class="db-aces">${Object.entries(ACESSIB).map(([k, t], q) => { const s = i.acessib.includes(k); return `<li class="${s ? "tem" : ""}" style="--i:${q}"><i aria-hidden="true">${s ? "✓" : "–"}</i>${t}<span class="sr">${s ? ": tem" : ": não informado"}</span></li>`; }).join("")}</ul><p class="db-fonte">Só o que foi informado no cadastro.</p>`);

  // palavras
  if (T?.top?.length) {
    T.top.forEach(t => linha("Palavras mais usadas", t.termo, t.total));
    card("palavras", "As palavras que mais aparecem", `${barras(T.top.slice(0, 10).map(t => ({ rot: t.termo, v: t.total })))}<p class="db-fonte">Contagem em ${num(T.palavras)} palavras${T.lidas < T.paginas ? ", sem as referências" : ""}.</p>`);
    const n = T.rotulos.length, g = Math.ceil(n / 40), bl = Array.from({ length: Math.ceil(n / g) }, (_, k) => [k * g, Math.min(n, k * g + g)]), rot = ([a, b]) => b - a > 1 ? `p. ${T.rotulos[a]} a ${T.rotulos[b - 1]}` : `p. ${T.rotulos[a]}`, mp = T.mapa.map(m => ({ ...m, b: bl.map(([a, b]) => m.por.slice(a, b).reduce((x, y) => x + y, 0)) })), mx = Math.max(...mp.flatMap(m => m.b), 1);
    card("mapa", "Onde cada assunto aparece", `<div class="db-mapa" role="img" aria-label="${esc(mp.map(m => `${m.termo}: ${m.total} vezes`).join("; "))}">${mp.map((m, q) => `<div><span>${esc(m.termo)} <small>${m.total}</small></span><p>${m.b.map((v, k) => `<i style="--i:${k + q * 2}${v ? `;--o:${(.2 + .8 * v / mx).toFixed(2)}` : ""}" class="${v ? "v" : ""}" ${dica(v + (v === 1 ? " vez" : " vezes"), `“${m.termo}”, ${rot(bl[k])}`)}></i>`).join("")}</p></div>`).join("")}<div class="pe"><span></span><p><b>p. ${esc(T.rotulos[0])}</b><b>p. ${esc(T.rotulos.at(-1))}</b></p></div></div><ul class="db-leg"><li>Menos</li><li class="esc"><i style="opacity:.2"></i><i style="opacity:.45"></i><i style="opacity:.7"></i><i></i></li><li>Mais vezes na página</li></ul>${tabela(["Termo", "Total", "Página em que mais aparece"], mp.map(m => [m.termo, m.total, rot(bl[m.b.indexOf(Math.max(...m.b))])]))}`);
  }

  // acessos no portal
  const ac = (dados.acessos || []).filter(x => ["ver", "baixar"].includes(x.evento)), se = serieAcessos(ac);
  if (se) {
    const tv = se.ver.reduce((a, b) => a + b, 0), tb = se.baixar.reduce((a, b) => a + b, 0); se.xs.forEach((x, k) => { linha("Leituras", x, se.ver[k]); linha("Downloads", x, se.baixar[k]); });
    card("acessos", "Leituras e downloads no portal", `<div data-acessos role="img" aria-label="${num(tv)} leituras e ${num(tb)} downloads desde ${dataBR(ac[0].dia)}"></div><ul class="db-leg"><li><i style="background:var(--s1)"></i>Leituras <b>${num(tv)}</b></li><li><i style="background:var(--s2)"></i>Downloads <b>${num(tb)}</b></li></ul>${tabela([se.mes ? "Mês" : "Dia", "Leituras", "Downloads"], se.xs.map((x, k) => [x, se.ver[k], se.baixar[k]]))}`, { w: 6, sub: "Cada pessoa conta uma vez por dia." });
  }

  const tot = A.partes.filter(p => !p.pct && !oc.has(p.chave)).sort((a, b) => b.total.v - a.total.v)[0], forte = tot ? { ...tot.total, pg: tot.pg } : oc.has("numeros") ? null : A.num.find(n => !oc.has(n.chave) && !n.faixa), kp = (v, um, mais) => `<li><b>${conta(v, num(v))}</b>${v === 1 ? um : mais}</li>`;
  el.classList.add("db");
  el.innerHTML = `<div class="db-topo"><canvas aria-hidden="true"></canvas><div><small>${esc(i.categoria_nome)} em dados</small>${forte ? `<p class="db-heroi">${conta(forte.v, forte.txt, forte.dec)}</p><p>${esc(forte.rot)}${forte.pg ? ` (p. ${esc(forte.pg)})` : ""}</p>` : `<p class="db-heroi t">${esc(i.titulo)}</p>${i.descricao ? `<p>${esc(i.descricao)}</p>` : ""}`}</div>
      <ul class="db-kp">${kp(i.vistas, "leitura", "leituras")}${kp(i.downloads, "download", "downloads")}${kp(i.autores.length, "autoria", "autores")}${kp(i.linhas.length, "linha de pesquisa", "linhas de pesquisa")}</ul>
      <div class="bts"><button class="btn" type="button" data-db="apres">▶ Apresentar</button><button class="btn" type="button" data-db="rep">Repetir animações</button><button class="btn" type="button" data-db="pausa" aria-pressed="false">Pausar movimento</button><button class="btn" type="button" data-db="csv">Baixar dados</button><button class="btn" type="button" data-db="imp">Imprimir ou PDF</button></div>${admin ? `<div class="bts db-fotos"><span>Imagens (administrador)</span><button class="btn" type="button" data-foto>Salvar este resumo</button><button class="btn" type="button" data-db="fotos">Salvar todas (ZIP)</button><label>Fundo <select data-fundo><option value="claro">Claro</option><option value="escuro">Escuro</option></select></label></div>` : ""}</div>
    <div class="db-grade">${cards.join("")}</div><p class="pb-nota">Montado com o cadastro, o texto da publicação e os acessos do portal. Proporções só aparecem quando a soma das partes confere.</p>
    <div class="db-nav" hidden><button class="btn" type="button" data-db="ant" aria-label="Anterior">←</button><span role="status"></span><button class="btn" type="button" data-db="prox" aria-label="Próximo">→</button><button class="btn" type="button" data-db="auto" aria-pressed="false">Passar sozinho</button><button class="btn" type="button" data-db="sair">Sair</button></div>`;

  /* ---------- o que precisa do tamanho na tela ---------- */
  const cr = $("[data-rede]", el), ca = $("[data-acessos]", el); let lr = 0;
  const dRede = () => { if (cr?.clientWidth && Math.abs(cr.clientWidth - lr) > 4) { lr = cr.clientWidth; rede(cr, i, par, movel(), dica); } };
  if (cr) { dRede(); new ResizeObserver(dRede).observe(cr); }
  if (ca) linhas(ca, se.xs, [{ nome: "leituras", v: se.ver }, { nome: "downloads", v: se.baixar }]);
  $$("[data-linhas]", el).forEach(x => { const d = JSON.parse(x.dataset.linhas); linhas(x, d.xs, [{ nome: "", v: d.v }], d.un); });

  /* ---------- animação ao aparecer ---------- */
  const cs = $$(".db-card", el);
  const sobe = s => {
    const v = +s.dataset.conta, d = +s.dataset.dec; if (!movel() || !v) { s.textContent = s.dataset.txt; return; }
    const t0 = performance.now(), q = s._q = {}, p = t => { if (s._q !== q) return; const k = Math.max(0, Math.min(1, (t - t0) / 1300)); s.textContent = k < 1 ? (v * (1 - (1 - k) ** 3)).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d }) : s.dataset.txt; if (k < 1) requestAnimationFrame(p); }; requestAnimationFrame(p);
  };
  const anima = c => { c.classList.remove("espera", "anima"); if (!movel()) return; void c.offsetWidth; c.classList.add("anima"); $$("[data-conta]", c).forEach(sobe); };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); anima(e.target); } }), { rootMargin: "0px 0px -8% 0px" }), prepara = () => cs.forEach(c => { if (movel()) c.classList.add("espera"); io.observe(c); });
  prepara(); $$(".db-topo [data-conta]", el).forEach(sobe); const anda = fundo($("canvas", el), movel);
  addEventListener("beforeprint", () => cs.forEach(c => c.classList.remove("espera")));

  /* ---------- apresentação ---------- */
  let pos = -1, relogio = 0, volta = null; const nav = $(".db-nav", el), vis = () => cs.filter(c => !c.classList.contains("oculto"));
  const vai = n => { const l = vis(); if (!l.length) return; pos = (n + l.length) % l.length; cs.forEach(c => c.classList.toggle("on", c === l[pos])); $("[role=status]", nav).textContent = `${pos + 1} de ${l.length}`; l[pos].scrollTop = 0; dRede(); anima(l[pos]); };
  const auto = s => { clearInterval(relogio); relogio = s ? setInterval(() => vai(pos + 1), 9000) : 0; const b = $("[data-db=auto]", nav); b.setAttribute("aria-pressed", !!s); b.textContent = s ? "Parar" : "Passar sozinho"; };
  const apres = s => {
    if (s === el.classList.contains("apres")) return; el.classList.toggle("apres", s); document.documentElement.classList.toggle("db-trava", s); nav.hidden = !s; somDica();
    if (s) { volta = document.activeElement; vai(0); el.requestFullscreen?.().catch(() => {}); $("[data-db=prox]", nav).focus(); }
    else { auto(false); cs.forEach(c => c.classList.remove("on", "espera")); if (document.fullscreenElement) document.exitFullscreen(); volta?.focus(); }
  };
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) apres(false); });
  document.addEventListener("keydown", e => { if (!el.isConnected || !el.classList.contains("apres")) return; const d = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); vai(pos + d); } else if (e.key === "Escape") { e.preventDefault(); apres(false); } }, true);

  el.onclick = async e => {
    const ft = e.target.closest("[data-foto],[data-db=fotos]");
    if (ft) {
      const t = ft.textContent, tema = $("[data-fundo]", el).value, todas = ft.dataset.db === "fotos"; ft.disabled = true; ft.textContent = "Gerando…";
      try { const F = await import("./dash-foto.js"); if (todas) { const n = await F.salvarTodas([$(".db-topo", el), ...vis()], i, tema, x => { ft.textContent = x; }); aviso(`${n} imagens salvas no ZIP, com os textos alternativos.`); } else { await F.salvarUma(ft.closest(".db-card,.db-topo"), i, tema); aviso("Imagem salva em PNG."); } }
      catch (x) { aviso(x.message || "Não deu para gerar a imagem.", true); } finally { ft.disabled = false; ft.textContent = t; ft.focus({ preventScroll: true }); }
      return;
    }
    const b = e.target.closest("[data-db],[data-oculta]"); if (!b) return; const a = b.dataset.db;
    if (b.dataset.oculta) {
      const k = b.dataset.oculta, s = !oc.has(k); s ? oc.add(k) : oc.delete(k); b.disabled = true; const ok = await equipe([...oc]); b.disabled = false;
      if (!ok) { s ? oc.delete(k) : oc.add(k); return; } b.setAttribute("aria-pressed", s); b.textContent = s ? "Mostrar" : "Ocultar"; b.closest("li,.db-card").classList.toggle("oculto", s);
    } else if (a === "apres") apres(true); else if (a === "sair") apres(false); else if (a === "ant") vai(pos - 1); else if (a === "prox") vai(pos + 1); else if (a === "auto") auto(!relogio);
    else if (a === "rep") { if (!movel()) return aviso("O movimento está desligado: confira o botão Pausar, as opções de acessibilidade e o seu aparelho."); $$(".db-topo [data-conta]", el).forEach(sobe); prepara(); }
    else if (a === "pausa") {
      const s = el.classList.toggle("parado"); b.setAttribute("aria-pressed", s); b.textContent = s ? "Voltar o movimento" : "Pausar movimento"; $$("svg.db-rede", el).forEach(v => s ? v.pauseAnimations() : v.unpauseAnimations());
      $$("[data-conta]", el).forEach(x => { x._q = null; x.textContent = x.dataset.txt; }); cs.forEach(c => c.classList.remove("espera", "anima")); if (!s) anda();
    } else if (a === "csv") baixarTexto(csv(folha), `dados-${i.slug}.csv`, "text/csv");
    else if (a === "imp") { cs.forEach(c => c.classList.remove("espera", "anima")); document.documentElement.classList.add("db-imprime"); addEventListener("afterprint", () => document.documentElement.classList.remove("db-imprime"), { once: true }); setTimeout(print, 60); }
  };
  el.addEventListener("pointermove", e => { const d = e.target.closest?.("[data-dica]"); if (d) mostraDica(e, [[d.dataset.dica, d.dataset.dica2]]); else if (!e.target.closest?.(".db-lin")) somDica(); });
  el.addEventListener("pointerleave", somDica);
}
