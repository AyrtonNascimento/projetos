/* =========================================================
   Gerador dos GDDs de cada jogo (um arquivo api/_gdd-<id>.html por jogo).
   Rodar:  node api/_gdd_gerar.mjs
   Os arquivos começam com "_": o .htaccess da api/ bloqueia o acesso direto;
   só saem por api/admin-gdd.php, para o administrador.
   O conteúdo de cada jogo está em _gdd_jogos.mjs; o das plataformas
   que não são jogos, em _gdd_plataformas.mjs (campo ehPlataforma: true).
   ========================================================= */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { JOGOS } from "./_gdd_jogos.mjs";
import { PLATAFORMAS } from "./_gdd_plataformas.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
/* Histórico comum a todos os GDDs de jogo. Cada mudança pedida num jogo entra no "historico" da ficha dele
   (em _gdd_jogos.mjs); mudanças que valem para todos entram aqui. A capa mostra a última versão. */
const HIST_TODOS = [
  ["1.0", "11/12/2026", "Primeira versão deste GDD, separada do GDD geral do GEPTEC (que continua valendo para o que é comum a todos os jogos)."],
  ["1.1", "11/12/2026", "Tabelas e quadros ganharam o botão “Salvar em imagem”; o texto passou a ser editável pelo administrador na própria página."],
];
/* Em ordem de versão, qualquer que seja a ordem na ficha: a capa mostra a maior. Ficha que já conta a própria 1.0 não recebe as linhas comuns. */
const ordem = (a, b) => { const x = a[0].split(".").map(Number), y = b[0].split(".").map(Number); return x[0] - y[0] || (x[1] || 0) - (y[1] || 0) || (x[2] || 0) - (y[2] || 0); };
const historico = (g) => { const h = g.historico || []; return [...(h.some((l) => l[0] === "1.0") ? [] : HIST_TODOS), ...h].sort(ordem); };
const ultima = (g) => historico(g).at(-1);
const LINHAS = {
  1: "Tecnologias Educacionais e Jogos",
  2: "Cultura Maker e Fabricação Digital",
  3: "Experimentação Científica e Tecnológica",
  4: "Recursos Didáticos e Inovação Pedagógica",
  5: "Tecnologias Aplicadas às Ciências Agrárias, Agroindustriais e Veterinárias"
};
const AJUSTES = ["Mais tempo", "Movimento reduzido", "Botões maiores", "Foco visível", "Leitura em voz alta", "Legendas",
  "Texto maior", "Alto contraste", "Menos brilho", "Cores com símbolos", "Fácil leitura", "Libras (VLibras)"];

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const attr = (o) => JSON.stringify(o).replace(/&/g, "&amp;").replace(/'/g, "&#39;");

/* ---------- quebra de texto para o SVG ---------- */
function quebrar(txt, max) {
  const out = []; let l = "";
  String(txt || "").split(/\s+/).filter(Boolean).forEach((p) => { const t = l ? l + " " + p : p; if (t.length > max && l) { out.push(l); l = p; } else l = t; });
  if (l) out.push(l);
  return out;
}
const CORES = { a: ["#e0ecff", "#257de0"], g: ["#e8f5ec", "#1f8a3b"], y: ["#fff4cc", "#f2a600"], r: ["#fdecec", "#dc3c3d"], p: ["#f3e8ff", "#7c3aed"], n: ["#0d3b66", "#0d3b66"] };
function caixa(x, y, w, h, cor, titulo, desc, maxc) {
  const [f, s] = CORES[cor] || CORES.a, branco = cor === "n";
  const lt = quebrar(titulo, Math.floor(w / 8.6)), ld = quebrar(desc, maxc || Math.floor(w / 6.9));
  let t = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${f}" stroke="${s}" stroke-width="2"/>`;
  let yy = y + 24;
  lt.forEach((l) => { t += `<text x="${x + w / 2}" y="${yy}" text-anchor="middle" class="tb"${branco ? ' fill="#fff"' : ""}>${esc(l)}</text>`; yy += 18; });
  yy += 2;
  ld.forEach((l) => { t += `<text x="${x + w / 2}" y="${yy}" text-anchor="middle" class="ts"${branco ? ' fill="#fff"' : ""}>${esc(l)}</text>`; yy += 15.5; });
  return t;
}
const altura = (w, titulo, desc, maxc) => 24 + quebrar(titulo, Math.floor(w / 8.6)).length * 18 + quebrar(desc, maxc || Math.floor(w / 6.9)).length * 15.5 + 12;

/* fluxograma em “cobrinha”: 4 caixas por linha */
function svgFluxo(passos, titulo, ciclo) {
  const W = 180, G = 40, X0 = 30, POR = 4;
  const linhas = Math.ceil(passos.length / POR);
  const hs = [];
  for (let r = 0; r < linhas; r++) hs.push(Math.max(96, ...passos.slice(r * POR, r * POR + POR).map((p) => altura(W, p[0], p[1]))));
  const ys = []; let y = 20; hs.forEach((h) => { ys.push(y); y += h + 52; });
  const H = y - 52 + 20 + (ciclo ? 40 : 0);
  let s = `<svg viewBox="0 0 900 ${Math.round(H)}" role="img" aria-label="${esc(titulo)}"><title>${esc(titulo)}</title>`;
  const pos = passos.map((p, i) => { const r = Math.floor(i / POR), c = i % POR, col = r % 2 ? POR - 1 - c : c; return { x: X0 + col * (W + G), y: ys[r], h: hs[r], r }; });
  passos.forEach((p, i) => { s += caixa(pos[i].x, pos[i].y, W, pos[i].h, p[2] || (i === 0 ? "n" : "a"), p[0], p[1]); });
  for (let i = 0; i < passos.length - 1; i++) {
    const a = pos[i], b = pos[i + 1];
    if (a.r === b.r) {
      const meio = a.y + a.h / 2;
      s += a.x < b.x ? `<path d="M${a.x + W} ${meio} H ${b.x - 4}" class="ar"/>` : `<path d="M${a.x} ${meio} H ${b.x + W + 4}" class="ar"/>`;
    } else s += `<path d="M${a.x + W / 2} ${a.y + a.h} V ${b.y - 4}" class="ar"/>`;
  }
  if (ciclo) {
    const u = pos[pos.length - 1], p0 = pos[0], yb = Math.round(H - 22);
    s += `<path d="M${u.x + W / 2} ${u.y + u.h} V ${yb} H 12 V ${p0.y + 20} H ${p0.x - 4}" class="ar" style="stroke:#1f8a3b;marker-end:url(#setaV);stroke-dasharray:6 5"/>`;
    const xm = u.x + W / 2, dir = xm < 450;
    s += `<text x="${dir ? xm + 10 : xm - 10}" y="${yb - 6}" text-anchor="${dir ? "start" : "end"}" class="ts" fill="#1f8a3b">↺ ${esc(ciclo)}</text>`;
  }
  return s + "</svg>";
}

/* mapa de telas: raiz no topo e telas filhas em grade */
function svgMapa(raiz, filhos, titulo) {
  const W = 195, G = 20, X0 = 30, POR = 4;
  const linhas = Math.ceil(filhos.length / POR);
  const hs = []; for (let r = 0; r < linhas; r++) hs.push(Math.max(84, ...filhos.slice(r * POR, r * POR + POR).map((f) => altura(W, f[0], f[1]))));
  const hr = altura(300, raiz[0], raiz[1]);
  const ys = []; let y = 20 + hr + 50; hs.forEach((h) => { ys.push(y); y += h + 44; });
  const H = y - 44 + 20;
  let s = `<svg viewBox="0 0 900 ${Math.round(H)}" role="img" aria-label="${esc(titulo)}"><title>${esc(titulo)}</title>`;
  s += caixa(300, 20, 300, hr, "n", raiz[0], raiz[1]);
  const fim = 20 + hr;
  s += `<path d="M450 ${fim} V ${ys[ys.length - 1] - 22}" fill="none" stroke="#0d3b66" stroke-width="2"/>`;
  filhos.forEach((f, i) => {
    const r = Math.floor(i / POR), c = i % POR, x = X0 + c * (W + G), yy = ys[r];
    const nr = Math.min(POR, filhos.length - r * POR), x1 = X0 + W / 2, x2 = X0 + (nr - 1) * (W + G) + W / 2;
    if (c === 0) s += `<path d="M${Math.min(x1, 450)} ${yy - 22} H ${Math.max(x2, 450)}" fill="none" stroke="#0d3b66" stroke-width="2"/>`;
    s += `<path d="M${x + W / 2} ${yy - 22} V ${yy - 4}" class="ar"/>`;
    s += caixa(x, yy, W, hs[r], f[2] || ["a", "g", "y", "p"][c], f[0], f[1]);
  });
  return s + "</svg>";
}

/* camadas: navegador → módulos comuns → API → banco */
function svgCamadas(c, titulo) {
  const linhas = [["🖥️ Navegador · " + c.front[0], c.front[1], "a"], ["🧩 Módulos comuns do GEPTEC", c.comuns, "p"], ["🔌 API PHP 8 (pasta api/)", c.api, "y"], ["🗄️ MySQL / MariaDB", c.banco, "g"]];
  const hs = linhas.map((l) => altura(840, l[0], l[1], 118));
  let y = 20; const ys = hs.map((h) => { const v = y; y += h + 46; return v; });
  const H = y - 46 + 20;
  let s = `<svg viewBox="0 0 900 ${Math.round(H)}" role="img" aria-label="${esc(titulo)}"><title>${esc(titulo)}</title>`;
  const rot = ["usa", "fetch + JSON (HTTPS, sessão)", "PDO (consultas preparadas)"];
  linhas.forEach((l, i) => {
    s += caixa(30, ys[i], 840, hs[i], l[2], l[0], l[1], 118);
    if (i < 3) { const y1 = ys[i] + hs[i], y2 = ys[i + 1]; s += `<path d="M450 ${y1} V ${y2 - 4}" class="ar" style="marker-start:url(#seta)"/><text x="462" y="${(y1 + y2) / 2 + 4}" class="ts">${esc(rot[i])}</text>`; }
  });
  return s + "</svg>";
}

/* ---------- blocos de HTML ---------- */
let NFIG = 0;
const fig = (conteudo, legenda) => `<figure class="fig">${conteudo}<figcaption>Figura ${++NFIG} – ${legenda}</figcaption></figure>`;
const tabela = (cab, linhas, cls = "t") => `<div class="tbl-wrap"><table class="${cls}"><thead><tr>${cab.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${linhas.map((l) => `<tr>${l.map((c, i) => i === 0 ? `<td><b>${c}</b></td>` : `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const ficha = (linhas) => `<table class="t"><tbody>${linhas.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join("")}</tbody></table>`;
const lista = (itens) => `<ul>${itens.map((i) => `<li>${i}</li>`).join("")}</ul>`;
const grafico = (cfg, alto) => `<div class="ch${alto ? " alto" : ""}"><canvas data-cfg='${attr(cfg)}' aria-label="${esc(cfg.titulo)}"></canvas></div>`;
const selos = (ls) => `<div class="selos-g">${ls.map((n) => `<span class="lp l${n}">Linha ${n} – ${LINHAS[n]}</span>`).join("")}</div>`;

function doc(g) {
  NFIG = 0;
  const S = []; let n = 0;
  const P = !!g.ehPlataforma, ou = (jogo, plat) => P ? plat : jogo;
  const sec = (titulo, corpo) => { n++; S.push(`<section id="s${n}"><h2><span>${n}</span>${titulo}</h2>${corpo}</section>`); };
  const graf = (k) => (g.graficos || []).filter((x) => x.sec === k).map((x) => (x.antes || "") + grafico(x.cfg, x.alto) + (x.nota ? `<p class="nota">${x.nota}</p>` : "")).join("");

  sec("Identificação e controle do documento", ficha([
    [ou("Jogo", "Projeto"), `${g.emoji} <b>${g.nome}</b>`], ["Tipo", g.genero], ["Pasta no repositório", `<code>${g.pasta}/</code>`],
    ["Endereço", `<code>https://institutoidv.org/geptec/${g.pasta}/</code>`], ["Instituição", "IFAL – Campus Batalha · GEPTEC"],
    ["Linhas de Pesquisa", g.linhas.map((l) => `Linha ${l} – ${LINHAS[l]}`).join("<br>")],
    ["Plataforma", g.plataforma || "Navegador (celular, tablet e computador), sem instalação"],
    ["Público", g.publico], ["Duração típica", g.duracao], ["Quem lê este GDD", "Administrador, coordenação do GEPTEC, professores que vão usar o projeto e desenvolvedores que vão mantê-lo"]
  ]) + `<h3>Histórico de versões</h3>` + tabela(["Versão", "Data", "O que mudou"], historico(g)) +
    `<p class="nota">Este documento descreve o que está no código em ${ultima(g)[1]}. O que é proposta ou estimativa está marcado no próprio trecho.</p>`);

  sec("Visão geral e conceito", `<p class="lead">${g.pitch}</p>` +
    (g.kpis ? `<div class="kpis">${g.kpis.map(([t, v]) => `<div class="kpi"><span>${t}</span><b>${v}</b></div>`).join("")}</div>` : "") +
    `<h3>Pilares</h3>` + tabela(["Pilar", "Como aparece"], g.pilares) + (g.diferencial ? `<h3>O que ${ou("torna este jogo", "o torna")} diferente</h3>${lista(g.diferencial)}` : ""));

  sec("Público, contexto e modos de uso", tabela(["Modo", "Quem usa", "Como funciona"], g.modos) + (g.contexto ? `<h3>${ou("Contexto de uso em sala", "Contexto de uso")}</h3>${lista(g.contexto)}` : ""));

  sec("Objetivos de aprendizagem e conteúdos", `<h3>${ou("Ao final, o estudante deve conseguir", "O que a pessoa consegue fazer")}</h3>${lista(g.objetivos)}<h3>Conteúdos</h3><p>${g.conteudos}</p>` +
    (g.bncc ? `<h3>Alinhamento com a BNCC</h3>` + tabela(["Unidade", "Habilidades da BNCC (Ciências da Natureza – EM)"], g.bncc) : "") + graf(4));

  sec(ou("Ciclo de jogo (fluxograma)", "Ciclo de uso (fluxograma)"), `<p>${g.ciclo.texto}</p>` + fig(svgFluxo(g.ciclo.passos, ou("Ciclo de jogo – ", "Ciclo de uso – ") + g.nome, g.ciclo.volta), g.ciclo.legenda || ou("Ciclo de jogo – ", "Ciclo de uso – ") + g.nome + ".") + (g.ciclo.extra || "") + graf(5));

  sec("Telas e navegação", `<p>${g.telas.texto}</p>` + fig(svgMapa(g.telas.raiz, g.telas.filhos, "Mapa de telas – " + g.nome), "Mapa de telas e caminhos de navegação do " + g.nome + ".") +
    (g.wire ? fig(g.wire.html, g.wire.legenda) : "") + (g.telas.extra || ""));

  sec("Botões e controles", `<p>Todos os botões funcionam com mouse, toque e teclado (Tab + Enter/Espaço). ${g.acessTexto ? "" : "O botão ♿ abre o painel de acessibilidade comum a todos os projetos do GEPTEC."}</p>` + tabela(["Botão", "Onde fica", "O que faz"], g.botoes));

  sec(ou("Regras, mecânicas e pontuação", "Regras de funcionamento"), tabela([ou("Regra / mecânica", "Regra"), "Detalhe"], g.mecanicas) + graf(8));

  sec(ou("Conteúdo e dados do jogo", "Conteúdo e dados"), `<p>${g.dados.texto}</p>` + (g.dados.tabela ? tabela(g.dados.tabela[0], g.dados.tabela[1]) : "") + graf(9));

  sec("Design pedagógico", tabela(["Fundamento", ou("Como aparece neste jogo", "Como aparece")], g.pedagogia.fundamentos) +
    `<h3>Papel do professor</h3>${lista(g.pedagogia.professor)}` +
    (P ? "" : `<h3>Autoavaliação deste jogo</h3><p>${g.pedagogia.autoTexto || "Ao final, o estudante dá uma nota de 1 a 5 para cada item abaixo, escolhe como se sentiu e responde “o que foi mais difícil” e “o que aprendeu / quer melhorar”. Vai junto o desempenho no jogo. O envio grava no banco (painel do administrador) e manda e-mail ao professor."}</p>` +
    `<ol>${(g.pedagogia.auto || []).map((i) => `<li>${i}</li>`).join("")}</ol>`) + graf(10));

  sec("Design lúdico", `<p>Modelo <b>MDA</b>: as mecânicas (regras) geram dinâmicas (comportamentos durante o uso) que produzem estéticas (a experiência sentida).</p>` +
    tabela(["Mecânica", "Dinâmica", "Estética (experiência)"], g.ludico.mda) +
    grafico({ tipo: "radar", titulo: "Perfil lúdico estimado (0 a 3)", rotulos: ["Sorte", "Estratégia", "Cooperação", "Competição", "Exploração", "Narrativa", "Imersão 3D"], series: [{ nome: g.nome, valores: g.ludico.radar, cor: g.cor }], min: 0, max: 3 }, true) +
    `<p class="nota">O perfil lúdico é uma estimativa da equipe a partir das mecânicas, não uma medida feita com alunos.</p>` + (g.ludico.extra || ""));

  sec("Acessibilidade e inclusão", `<p>${g.acessTexto || `O ${ou("jogo", "projeto")} carrega o <code>acessibilidade.js</code> comum do GEPTEC: o estudante pode informar uma necessidade (opcional, com consentimento) e o sistema liga os ajustes, ou ele liga cada ajuste à mão. O professor vê só os ajustes ligados, nunca o tipo de deficiência.`}</p>` +
    tabela(["Ajuste", ou("Como vale neste jogo", "Como vale")], g.acess) + (g.acessExtra ? `<h3>Recursos próprios</h3>${lista(g.acessExtra)}` : ""));

  sec("3D, Realidade Aumentada (RA) e Realidade Virtual (RV)", g.xr);

  sec("Tecnologia: linguagens, arquivos, bibliotecas e sites", `<h3>Linguagens</h3>` + tabela(["Linguagem", ou("Uso neste jogo", "Uso")], g.tec.linguagens) +
    `<h3>Arquivos</h3>` + tabela(["Arquivo", "Papel"], g.tec.arquivos) +
    `<h3>Bibliotecas, plugins e fontes</h3>` + tabela(["Nome", "Versão", "Licença", "Para que serve"], g.tec.libs) +
    `<h3>Sites e serviços externos</h3>` + tabela(["Site / serviço", "Para que serve"], g.tec.sites) + graf(14));

  sec("Arquitetura e fluxo de dados", fig(svgCamadas(g.tec.camadas, "Camadas – " + g.nome), "Camadas do " + g.nome + ": do navegador ao banco.") +
    fig(svgFluxo(g.tec.fluxo.passos, "Fluxo de dados – " + g.nome), g.tec.fluxo.legenda) +
    `<h3>Ações da API usadas</h3>` + tabela(["Arquivo PHP", "Ações"], g.tec.api) +
    `<h3>Tabelas do banco</h3><div class="chips">${g.tec.tabelas.map((t) => `<span>${t}</span>`).join("")}</div>`);

  sec("Dados, privacidade e segurança (LGPD)", lista(g.lgpd.concat(g.lgpdSo ? [] : [
    "Senhas com <code>password_hash</code> (bcrypt); sessão com cookie <code>HttpOnly</code>; limite de tentativas de login.",
    "O tipo de deficiência é opcional, pedido com consentimento, e só o administrador vê (dado sensível, LGPD art. 11).",
    "O estudante pode baixar ou apagar os próprios dados pela conta do GEPTEC."])));

  sec("Testes, riscos e melhorias", `<h3>O que já foi verificado</h3>${lista(g.testes)}<h3>Riscos e como são tratados</h3>` + tabela(["Risco", "Tratamento"], g.riscos) +
    `<h3>Melhorias propostas</h3><p class="nota">Propostas de design, ainda não implementadas.</p>${lista(g.melhorias)}`);

  sec("Referências", `<ol class="refs">${g.refs.map((r) => `<li>${r}</li>`).join("")}</ol>`);

  const capa = `<header class="capa" id="inicio">
  <div class="capa-logos"><img src="../geptec/ifal-horizontal.png" alt="IFAL Campus Batalha"><img src="../geptec/geptec-horizontal.png" alt="GEPTEC"></div>
  <p class="capa-sup">GDD · Game Design Document · Documento de Design de Jogo</p>
  <h1>${g.emoji} ${g.nome}</h1>
  <p class="capa-sub">${g.subtitulo}</p>
  <div class="capa-meta"><div><b>Versão</b>${ultima(g)[0]}</div><div><b>Data</b>${ultima(g)[1]}</div><div><b>Pasta</b>${g.pasta}/</div><div><b>Acesso</b>Restrito ao administrador</div></div>
  ${selos(g.linhas)}
  <p class="nota">GDD específico deste ${ou("jogo", "projeto")}. O GDD geral do GEPTEC descreve o que é comum a todos (site, conta, acessibilidade, autoavaliação, área do administrador, infraestrutura).</p>
</header>`;
  const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
<marker id="seta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#0d3b66"/></marker>
<marker id="setaV" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#1f8a3b"/></marker>
<marker id="setaR" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#dc3c3d"/></marker></defs></svg>`;
  return `<!-- GDD do jogo ${g.nome}. Gerado por api/_gdd_gerar.mjs; servido só ao administrador por admin-gdd.php. -->\n${defs}\n${capa}\n${S.join("\n")}\n`;
}

for (const g of [...JOGOS, ...PLATAFORMAS]) {
  const html = doc(g);
  writeFileSync(join(AQUI, `_gdd-${g.id}.html`), html);
  console.log(`_gdd-${g.id}.html`, html.length, "bytes,", NFIG, "figuras");
}
