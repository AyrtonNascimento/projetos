/* GEPTEC Publicações · peças comuns das páginas: API, conta, tema, cartões, QR Code, avisos, planilhas. */
export const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const RAIZ = new URL("../../", import.meta.url).href;          // …/geptec/
export const PORTAL = RAIZ + "publicacoes/";
export const norm = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export const num = n => Number(n || 0).toLocaleString("pt-BR");
export const dataBR = d => d ? d.slice(0, 10).split("-").reverse().join("/") : "";
/* 1º de janeiro é a marca de "só o ano é conhecido" (vem das importações) */
export const dataPub = d => d?.endsWith("-01-01") ? d.slice(0, 4) : dataBR(d);
export const tam = n => n > 1e6 ? (n / 1e6).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(n / 1e3)) + " KB";
export const LINHAS = { 1: "Tecnologias Educacionais e Jogos", 2: "Cultura Maker e Fabricação Digital", 3: "Experimentação Científica e Tecnológica", 4: "Recursos Didáticos e Inovação Pedagógica", 5: "Tecnologias Aplicadas às Ciências Agrárias, Agroindustriais e Veterinárias" };
export const SITUACOES = { periodico: "Publicado em periódico ou editora", anais: "Publicado em anais", preprint: "Preprint, sem avaliação por pares", desenvolvimento: "Em desenvolvimento", validacao: "Em validação", validado: "Produto validado", defendido: "Trabalho defendido", outro: "" };
export const ACESSIB = { leitor: "Leitor de tela", alt: "Texto alternativo", legendas: "Legendas", transcricao: "Transcrição", audiodescricao: "Audiodescrição", libras: "Libras", simples: "Linguagem simples", voz: "Leitura em voz alta", contraste: "Alto contraste", fonte: "Texto ampliável", teclado: "Só teclado", tempo: "Tempo ajustável", tatil: "Tátil ou braile" };
export const REDES = { instagram: "Instagram", facebook: "Facebook", linkedin: "LinkedIn", youtube: "YouTube", whatsapp: "WhatsApp", tiktok: "TikTok", outra: "Link" };

export async function api(a, corpo, { arq = "publicacoes", sinal } = {}){
  const form = corpo instanceof FormData, pede = () => fetch(`${RAIZ}api/${arq}.php?a=${a}`, corpo === undefined ? { credentials: "same-origin", signal: sinal }
      : { method: "POST", credentials: "same-origin", signal: sinal, headers: { "X-Pub": "1", ...(form ? {} : { "Content-Type": "application/json" }) }, body: form ? corpo : JSON.stringify(corpo) });
  let r, j;
  // leitura e mudança de situação podem ser repetidas sem efeito dobrado: uma queda rápida se resolve sozinha
  for (let vez = corpo === undefined || a === "g_status" ? 1 : 0; ; vez--) {
    r = j = null;
    try { r = await pede(); j = await r.json(); } catch (e) { if (e.name === "AbortError") throw e; }
    if (j) break;
    if (vez > 0) { await new Promise(ok => setTimeout(ok, 1500)); continue; }
    throw Object.assign(new Error(r ? `O servidor não conseguiu concluir agora (código ${r.status}). Espere um minuto e recarregue a página para ver se a ação foi salva.` : "A conexão com o servidor caiu. Recarregue a página para ver se a ação foi salva e tente de novo."), { status: r ? r.status : 0 });
  }
  if (!r.ok || j.success !== "true") throw Object.assign(new Error(j.message || "Algo deu errado."), { status: r.status });
  return j;
}
export const studio = (a, corpo, o) => api(a, corpo, { ...o, arq: "publicacoes-studio" });

export function aviso(t, ruim = false){
  let d = $("#pb-aviso"); if (!d) { d = document.createElement("div"); d.id = "pb-aviso"; d.setAttribute("role", "status"); }
  ([...$$("dialog[open]")].at(-1) || document.body).append(d);
  d.className = ruim ? "ruim" : ""; d.hidden = false; d.textContent = t; clearTimeout(aviso.t); aviso.t = setTimeout(() => d.hidden = true, ruim ? 7000 : 3500);
}
/* janela: devolve o <dialog>; fecha no ✕, no Esc e em qualquer [data-x] */
export function janela(titulo, html, { larga = false, aoFechar } = {}){
  const d = document.createElement("dialog"); d.className = "dlg pb-dlg" + (larga ? " larga" : ""); d.setAttribute("aria-label", titulo);
  d.innerHTML = `<button class="btn sm dlg-x" type="button" data-x aria-label="Fechar">✕</button><h2>${esc(titulo)}</h2>${html}`;
  document.body.append(d);
  d.addEventListener("close", () => { const av = $("#pb-aviso", d); if (av) document.body.append(av); d.remove(); aoFechar?.(d.returnValue); });
  d.addEventListener("click", e => { if (e.target.closest("[data-x]")) d.close(); });
  d.showModal(); return d;
}
export const confirma = (titulo, texto, sim = "Confirmar") => new Promise(ok => {
  const d = janela(titulo, `<p>${esc(texto)}</p><div class="bts"><button class="btn pri" type="button" data-s>${esc(sim)}</button><button class="btn" type="button" data-x>Cancelar</button></div>`, { aoFechar: v => ok(v === "s") });
  $("[data-s]", d).onclick = () => d.close("s");
});
export const pergunta = (titulo, rotulo, { valor = "", longo = false, ok: bt = "Confirmar" } = {}) => new Promise(ok => {
  const d = janela(titulo, `<form class="pb-form"><label>${esc(rotulo)}${longo ? `<textarea required>${esc(valor)}</textarea>` : `<input required value="${esc(valor)}">`}</label><div class="bts"><button class="btn pri">${esc(bt)}</button><button class="btn" type="button" data-x>Cancelar</button></div></form>`, { aoFechar: v => ok(v || null) });
  $("form", d).onsubmit = e => { e.preventDefault(); d.close($("input,textarea", d).value.trim()); };
});

/* ---------- conta (opcional: o portal é público) ---------- */
export const conta = { eu: null, favoritos: [], colecoes: [] };
const loc = k => { try { return JSON.parse(localStorage.getItem("geptec_pub_" + k)) || []; } catch { return []; } };
const locGrava = (k, v) => { try { localStorage.setItem("geptec_pub_" + k, JSON.stringify(v)); } catch { /* sem armazenamento */ } };
export async function carregarConta(){
  try { const j = await api("eu"); Object.assign(conta, { eu: j.eu, favoritos: j.favoritos || [], colecoes: j.colecoes || [] }); } catch { /* visitante */ }
  if (!conta.eu) conta.favoritos = loc("fav");
  const b = $("#pb-conta"), e = conta.eu;
  if (b) {
    b.innerHTML = e ? `<span class="pb-nome">${esc(e.nome.split(" ")[0])}</span>${e.cria ? `<a class="btn sm" href="${PORTAL}painel.html">Painel</a><a class="btn sm" href="${PORTAL}studio.html">Studio</a>` : ""}<button class="btn sm" type="button" id="pb-sair">Sair</button>` : `<button class="btn sm" type="button" id="pb-entrar">Entrar</button>`;
    $("#pb-entrar")?.addEventListener("click", () => entrar());
    $("#pb-sair")?.addEventListener("click", async () => { await fetch(RAIZ + "api/logout.php", { method: "POST", credentials: "same-origin" }); location.reload(); });
  }
  return conta;
}
export function entrar(motivo = ""){
  const d = janela("Entrar", `<p>${esc(motivo || "O portal é aberto e não exige cadastro. Entre para salvar favoritos e coleções na sua conta ou, se você é da equipe, cadastrar produções.")}</p>
    <form class="pb-form"><label>E-mail<input name="email" type="email" autocomplete="username" required></label><label>Senha<input name="senha" type="password" autocomplete="current-password" required></label><p class="pb-erro" role="alert" hidden></p><div class="bts"><button class="btn pri">Entrar</button></div></form><p class="pb-nota">É a mesma conta dos jogos do GEPTEC.</p>`);
  $("form", d).onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target), er = $(".pb-erro", d);
    try { const r = await fetch(RAIZ + "api/login.php", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: f.get("email"), senha: f.get("senha") }) }), j = await r.json(); if (!r.ok) throw new Error(j.message); location.reload(); }
    catch (x) { er.textContent = x.message; er.hidden = false; }
  };
}
export async function favoritar(id){
  const tem = conta.favoritos.includes(id), pinta = t => $$(`[data-fav="${id}"]`).forEach(b => { b.setAttribute("aria-pressed", t); b.textContent = t ? "★" : "☆"; });
  if (conta.eu) { try { await api("favorito", { id, tirar: tem }); } catch (e) { aviso(e.message, true); return; } }
  conta.favoritos = tem ? conta.favoritos.filter(x => x !== id) : [...conta.favoritos, id];
  if (!conta.eu) locGrava("fav", conta.favoritos);
  pinta(!tem); aviso(tem ? "Retirado dos favoritos." : conta.eu ? "Salvo nos favoritos." : "Salvo neste aparelho.");
}
export const historico = { ler: () => loc("hist"), por: id => locGrava("hist", [id, ...loc("hist").filter(x => x !== id)].slice(0, 30)), limpar: () => locGrava("hist", []) };
/* 1 por visitante e por dia; o número é aleatório e fica só neste navegador */
export function evento(id, ev){
  let v = ""; try { v = localStorage.getItem("geptec_pub_v") || ""; if (!v) { v = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(36)).join(""); localStorage.setItem("geptec_pub_v", v); } } catch { /* sem armazenamento */ }
  api("evento", { id, evento: ev, v }).catch(() => {});
}

/* ---------- tema claro e escuro (a escolha inicial é aplicada no <head>) ---------- */
export const escuro = () => document.documentElement.dataset.tema === "escuro";
export function tema(){
  const b = $("#pb-tema"), pinta = () => { if (b) { b.textContent = escuro() ? "☀️ Claro" : "🌙 Escuro"; b.setAttribute("aria-label", escuro() ? "Usar tema claro" : "Usar tema escuro"); } };
  pinta();
  b?.addEventListener("click", () => { const t = document.documentElement.dataset.tema = escuro() ? "claro" : "escuro"; try { localStorage.setItem("geptec_pub_tema", t); } catch { /* nada */ } pinta(); dispatchEvent(new Event("tema")); });
}

/* ---------- QR Code ---------- */
let qrLib;
export async function qrMatriz(txt){
  qrLib ??= import("../../FarmAtomico/lib/qrcode/qrcode.js").then(m => m.default);
  const q = (await qrLib)(0, "M"); q.addData(txt); q.make(); const n = q.getModuleCount();
  return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => q.isDark(y, x)));
}
export async function qrTela(txt, lado = 240){
  const m = await qrMatriz(txt), c = document.createElement("canvas"), u = Math.max(1, Math.floor(lado / (m.length + 8))); c.width = c.height = u * (m.length + 8);
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#000";
  m.forEach((l, y) => l.forEach((e, x) => e && g.fillRect((x + 4) * u, (y + 4) * u, u, u)));
  c.setAttribute("role", "img"); c.setAttribute("aria-label", "QR Code com o link " + txt); return c;
}
export async function verQR(i){
  const u = linkDe(i), d = janela("QR Code de acesso", `<p>${esc(i.titulo)}</p><div class="pb-qr"></div><p class="pb-nota">${esc(u)}</p><div class="bts"><button class="btn pri" type="button" data-b>Baixar imagem</button></div>`);
  try { const c = await qrTela(u, 480); $(".pb-qr", d).append(c); $("[data-b]", d).onclick = () => { const a = document.createElement("a"); a.href = c.toDataURL("image/png"); a.download = `qr-${i.slug}.png`; a.click(); }; } catch (e) { aviso("Não deu para gerar o QR Code.", true); }
}
export const linkDe = i => PORTAL + "p/" + i.slug;
export const arquivo = (id, baixar) => `${RAIZ}api/publicacoes-arquivo.php?id=${id}${baixar ? "&baixar=1" : ""}`;
export const selosLinhas = l => l.map(n => `<span class="selo" style="--c:var(--l${n})" title="${esc(LINHAS[n])}"><i></i>Linha ${n}</span>`).join("");

/* ---------- cartão de publicação ---------- */
const ICONES = { artigo: "📄", livro: "📘", capitulo: "📑", anais: "🎤", academico: "🎓", relatorio: "📋", jogo: "🎲", material: "🧩", plataforma: "💻", rarv: "🕶️", experimento: "🧪", divulgacao: "📣" };
export const capa = i => i.capa ? `<img class="pb-capa" src="${arquivo(i.capa)}" alt="" loading="lazy">` : `<div class="pb-capa sem n-${i.natureza}" aria-hidden="true"><span>${ICONES[i.natureza] || "📄"}</span><b>${esc(i.categoria_nome)}</b></div>`;
export const autoresTxt = (i, max = 4) => i.autores.length ? i.autores.slice(0, max).map(a => a.nome).join("; ") + (i.autores.length > max ? " e mais " + (i.autores.length - max) : "") : "Autoria não informada";
export function cartao(i, modo = "cards", extra = ""){
  const u = linkDe(i), insta = i.redes?.find(r => r.rede === "instagram"), fav = conta.favoritos.includes(i.id);
  if (modo === "galeria") return `<a class="pb-gal" href="${u}">${capa(i)}<span>${esc(i.titulo)}</span></a>`;
  const cod = i.doi ? "DOI " + i.doi : i.isbn ? "ISBN " + i.isbn : i.issn ? "ISSN " + i.issn : "";
  const meta = [i.niveis.slice(0, 2).join(", ") + (i.niveis.length > 2 ? "…" : ""), { aberto: "Acesso aberto", restrito: "Acesso restrito", pago: "Acesso pago" }[i.acesso], i.acessib.length && `♿ ${i.acessib.map(a => ACESSIB[a]).slice(0, 2).join(", ")}${i.acessib.length > 2 ? "…" : ""}`, cod];
  return `<article class="pb-card ${modo}">
    <a class="pb-capa-l" href="${u}" tabindex="-1" aria-hidden="true">${capa(i)}</a>
    <div class="pb-corpo">
      <p class="pb-cat">${esc(i.categoria_nome)} · ${i.ano}${SITUACOES[i.situacao] ? ` · <span class="sit s-${i.situacao}">${SITUACOES[i.situacao]}</span>` : ""}</p>
      <h3><a href="${u}">${esc(i.titulo)}</a></h3>
      <p class="pb-aut">${esc(autoresTxt(i))}</p>
      ${i.descricao ? `<p class="pb-desc">${esc(i.descricao)}</p>` : ""}
      <div class="selos">${selosLinhas(i.linhas)}</div>
      ${i.palavras.length ? `<p class="pb-pal">${i.palavras.slice(0, 5).map(p => `<a href="${PORTAL}?q=${encodeURIComponent(p)}#explorar">${esc(p)}</a>`).join("")}</p>` : ""}
      <p class="pb-meta">${meta.filter(Boolean).map(esc).join(" · ")}</p>
      <div class="pb-pe"><span>${num(i.vistas)} ${i.vistas === 1 ? "leitura" : "leituras"} · ${num(i.downloads)} ${i.downloads === 1 ? "download" : "downloads"}</span>
        <span class="pb-acoes"><a class="btn sm" href="${u}#dashboard" aria-label="Dashboard de ${esc(i.titulo)}">Dashboard</a>${i.carrossel ? `<a class="btn sm" href="${u}#multimidia">Carrossel</a>` : ""}${insta ? `<a class="btn sm" href="${esc(insta.url)}" target="_blank" rel="noopener">Instagram</a>` : ""}
        <button class="btn sm ic" type="button" data-fav="${i.id}" aria-pressed="${fav}" aria-label="Favoritar ${esc(i.titulo)}">${fav ? "★" : "☆"}</button>
        <button class="btn sm ic" type="button" data-qr="${i.id}" aria-label="QR Code de ${esc(i.titulo)}">▦</button>
        <button class="btn sm ic" type="button" data-comp="${i.id}" aria-label="Compartilhar ${esc(i.titulo)}">↗</button></span></div>${extra}
    </div></article>`;
}
export function compartilhar(i){
  janela("Compartilhar", `<p>${esc(i.titulo)}</p><div>${window.GEPTEC_SHARE ? GEPTEC_SHARE.html({ url: linkDe(i), titulo: i.titulo, texto: i.descricao || i.titulo, rotulo: "" }) : esc(linkDe(i))}</div>`)
    .addEventListener("click", e => { if (e.target.closest("[data-gs]")) evento(i.id, "compartilhar"); });
}
/* cliques dos cartões, em qualquer página que os mostre */
export function ligarCartoes(achar){
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-fav],[data-qr],[data-comp]"); if (!b) return;
    const i = achar(+(b.dataset.fav || b.dataset.qr || b.dataset.comp)); if (!i) return;
    if (b.dataset.fav) favoritar(i.id); else if (b.dataset.qr) verQR(i); else compartilhar(i);
  });
}
export const copiar = async t => { try { await navigator.clipboard.writeText(t); aviso("Copiado."); } catch { aviso("O navegador não deixou copiar. Selecione o texto e copie.", true); } };
export const baixarTexto = (t, nome, tipo = "text/plain") => { const a = document.createElement("a"), u = URL.createObjectURL(new Blob([t], { type: tipo + ";charset=utf-8" })); a.href = u; a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(u), 3000); };

/* planilha .xlsx mínima: uma aba por tabela [{ nome, linhas: [[…]] }] */
export async function xlsx(abas, nome){
  const { montarZip, baixar } = await import("../../zip.js"), x = s => esc(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, ""), B = t => new Blob(['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + t]);
  const col = n => { let s = ""; for (n++; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
  const P = "http://schemas.openxmlformats.org/", TIPO = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
  baixar(await montarZip([
    { nome: "[Content_Types].xml", blob: B(`<Types xmlns="${P}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${TIPO}sheet.main+xml"/>${abas.map((_, k) => `<Override PartName="/xl/worksheets/sheet${k + 1}.xml" ContentType="${TIPO}worksheet+xml"/>`).join("")}</Types>`) },
    { nome: "_rels/.rels", blob: B(`<Relationships xmlns="${P}package/2006/relationships"><Relationship Id="rId1" Type="${P}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`) },
    { nome: "xl/workbook.xml", blob: B(`<workbook xmlns="${P}spreadsheetml/2006/main" xmlns:r="${P}officeDocument/2006/relationships"><sheets>${abas.map((a, k) => `<sheet name="${x(a.nome.replace(/[\\/?*[\]:]/g, " ").slice(0, 31))}" sheetId="${k + 1}" r:id="rId${k + 1}"/>`).join("")}</sheets></workbook>`) },
    { nome: "xl/_rels/workbook.xml.rels", blob: B(`<Relationships xmlns="${P}package/2006/relationships">${abas.map((_, k) => `<Relationship Id="rId${k + 1}" Type="${P}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${k + 1}.xml"/>`).join("")}</Relationships>`) },
    ...abas.map((a, k) => ({ nome: `xl/worksheets/sheet${k + 1}.xml`, blob: B(`<worksheet xmlns="${P}spreadsheetml/2006/main"><sheetData>${a.linhas.map((l, y) => `<row r="${y + 1}">${l.map((v, c) => typeof v === "number" ? `<c r="${col(c)}${y + 1}"><v>${v}</v></c>` : `<c r="${col(c)}${y + 1}" t="inlineStr"><is><t xml:space="preserve">${x(v)}</t></is></c>`).join("")}</row>`).join("")}</sheetData></worksheet>`) }))
  ]), nome);
}
/* CSV para Excel em português; texto que começa com = + - @ ganha apóstrofo para não virar fórmula */
export const csv = linhas => "﻿" + linhas.map(l => l.map(v => { let s = String(v ?? ""); if (typeof v !== "number" && /^[=+\-@\t]/.test(s)) s = "'" + s; return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(";")).join("\r\n");
