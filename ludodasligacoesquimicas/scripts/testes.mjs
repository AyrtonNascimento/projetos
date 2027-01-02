/* Ludo das Ligações Químicas · testes do motor de regras e das cartas.  node scripts/testes.mjs */
import { novaPartida, jogadasBonus, BONUS, jogadas, aplicar, proxima, efeitoCarta, caminho, chave, escolher, rolar, equipesDe, quemMove, fora, parceiro } from "../js/motor.js";
import * as TB from "../js/tabuleiro.js";
import { SAIDA, CQ, ZF, ULTIMA, DONO_BRACO, absoluta, usarTabuleiro } from "../js/tabuleiro.js";
import { CARTAS, baralho } from "../js/cartas.js";
let ok = 0, falhas = 0;
const t = (nome, f) => { try { f(); ok++; console.log("✅", nome); } catch (e) { falhas++; console.log("❌", nome, "→", e.message); } };
const igual = (a, b, msg = "") => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg} esperado ${JSON.stringify(b)}, veio ${JSON.stringify(a)}`); };
const verdade = (v, msg) => { if (!v) throw new Error(msg); };
const P = (pecas, opc) => { const E = novaPartida(Object.keys(pecas), opc); for (const b in pecas) E.pecas[b] = [...pecas[b]]; return E; };

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
for (const n of [4, 5, 6]) {
  t(`tabuleiro de ${n} bases: ${13 * n} casas em sequência, sem casas sobrepostas`, () => {
    usarTabuleiro(n); igual(TB.N, 13 * n); igual(TB.BASES.length, n); igual(TB.ZF, 13 * n + 5);
    TB.PERCURSO.forEach((c, i) => verdade(dist(c, TB.PERCURSO[(i + 1) % TB.N]) <= 1.5, `casas ${i} e ${i + 1} longe demais`));
    const todas = [...TB.PERCURSO, ...Object.values(TB.AS_CASAS).flat()];
    for (let i = 0; i < todas.length; i++) for (let k = i + 1; k < todas.length; k++) verdade(dist(todas[i], todas[k]) >= 0.99, `casas ${i} e ${k} sobrepostas`);
    todas.forEach(([l, c]) => verdade(l >= 0 && c >= 0 && l <= TB.TAM - 1 && c <= TB.TAM - 1, "casa fora do tabuleiro"));
  });
  t(`tabuleiro de ${n} bases: saídas a cada 13 casas, entrada na ponta do orbital, AS de 5 casas ligada à entrada`, () => {
    usarTabuleiro(n);
    TB.BASES.forEach((b, j) => { igual(SAIDA[b], 13 * j); const ent = TB.PERCURSO[absoluta(b, ULTIMA)]; igual(TB.AS_CASAS[b].length, 5);
      verdade(dist(ent, TB.AS_CASAS[b][0]) <= 1.01, b + ": a AS não começa junto da entrada"); verdade(dist(ent, TB.PERCURSO[SAIDA[b]]) <= 1.5, b + ": a saída não fica junto da entrada"); });
    const v = TB.BASES.flatMap(b => [0, 1, 2, 3].map(k => TB.vagaBase(b, k)));
    v.forEach(x => TB.PERCURSO.forEach(c => verdade(dist(x, c) > 0.9, "vaga da base em cima do percurso")));
  });
  t(`tabuleiro de ${n} bases: ${4 * n} Casas de Questão, 4 por orbital, nenhuma em saída ou entrada`, () => {
    usarTabuleiro(n); igual(Object.keys(CQ).length, 4 * n);
    for (const [i, b] of Object.entries(CQ)) { igual(DONO_BRACO(+i), b, "casa " + i); verdade(!TB.SAIDAS.has(+i), "CQ na saída " + i); verdade(!TB.BASES.some(x => absoluta(x, ULTIMA) === +i), "CQ na entrada " + i); }
    TB.BASES.forEach(b => igual(Object.values(CQ).filter(x => x === b).length, 4, b));
  });
}
usarTabuleiro(4);

t("só sai da base com 1 ou 6", () => {
  const E = P({ azul: [-1, -1, -1, -1], roxo: [-1, -1, -1, -1] });
  for (let d = 1; d <= 6; d++) igual(jogadas(E, d).length, d === 1 || d === 6 ? 1 : 0, "dado " + d);
});
t("o 6 dá novo lance; o 1 tira a peça sem novo lance", () => {
  const E = P({ azul: [-1, -1, -1, -1], roxo: [-1, -1, -1, -1] });
  E.dado = 6; aplicar(E, jogadas(E)[0]); proxima(E, true); igual(E.vez, 0, "6");
  E.dado = 1; aplicar(E, jogadas(E).find(m => m.tipo === "sair") || jogadas(E)[0]); proxima(E, false); igual(E.vez, 1, "1");
});
t("com a saída ocupada pela própria peça, não sai outra (andar é a escolha)", () => {
  const E = P({ azul: [0, -1, -1, -1], roxo: [-1, -1, -1, -1] }); const L = jogadas(E, 6);
  verdade(!L.some(m => m.tipo === "sair"), "saiu com a saída ocupada"); igual(L.length, 1);
});
t("com a saída livre e 6, dá para escolher entre sair e andar", () => {
  const E = P({ azul: [10, -1, -1, -1], roxo: [-1, -1, -1, -1] }); const L = jogadas(E, 6);
  verdade(L.some(m => m.tipo === "sair") && L.some(m => m.tipo === "andar"), "faltou uma das escolhas");
});
t("anda no sentido horário o número do dado", () => { const E = P({ azul: [3, -1, -1, -1], roxo: [-1, -1, -1, -1] }); igual(jogadas(E, 4)[0].para, 7); });
t("cair sobre adversária manda ela de volta à base (Onda Eletromagnética)", () => {
  const E = P({ azul: [3, -1, -1, -1], roxo: [-1, -1, -1, -1] }); E.pecas.roxo[0] = (absoluta("azul", 7) - SAIDA.roxo + 52) % 52;
  const m = jogadas(E, 4)[0]; igual(m.captura.length, 1); aplicar(E, m); igual(E.pecas.roxo[0], -1);
});
t("quem está numa casa de saída (coroa) não é capturado", () => {
  const E = P({ azul: [9, -1, -1, -1], roxo: [0, -1, -1, -1] });          // roxo na própria saída = casa 13; azul a 4 casas
  igual(jogadas(E, 4).length, 0);
});
t("na Área de Segurança ninguém é capturado: adversários nem chegam lá", () => {
  const E = P({ azul: [53, -1, -1, -1], roxo: [-1, -1, -1, -1] }); verdade(chave("azul", 53) === "azul53", "a AS não é do percurso comum");
});
t("na AS só entra na ZF com o número exato; com mais, bate e volta", () => {
  igual(caminho(54, 3), [55, 56, 57]); igual(caminho(54, 5), [55, 56, 57, 56, 55]);
  const E = P({ azul: [54, -1, -1, -1], roxo: [-1, -1, -1, -1] }); igual(jogadas(E, 5)[0].para, 55); igual(jogadas(E, 3)[0].para, ZF);
});
t("duas peças da mesma cor formam uma Torre Química", () => {
  const E = P({ azul: [3, 5, -1, -1], roxo: [-1, -1, -1, -1] }); const m = jogadas(E, 2).find(j => j.k === 0); verdade(m && m.forma, "não formou a torre");
});
t("com as torres desligadas, duas peças não dividem a casa", () => {
  const E = P({ azul: [3, 5, -1, -1], roxo: [-1, -1, -1, -1] }, { torres: false }); verdade(!jogadas(E, 2).some(j => j.k === 0), "dividiu a casa");
});
t("torre não se forma na casa de saída", () => { const E = P({ azul: [0, -1, -1, -1], roxo: [-1, -1, -1, -1] }); verdade(!jogadas(E, 1).some(m => m.tipo === "sair"), "formou torre na saída"); });
t("a torre bloqueia a passagem, inclusive da mesma cor", () => {
  const E = P({ azul: [2, 5, 5, -1], roxo: [-1, -1, -1, -1] }); verdade(!jogadas(E, 4).some(m => m.k === 0), "passou pela própria torre");
  const F = P({ azul: [-1, -1, -1, -1], roxo: [-1, -1, -1, -1] }); F.pecas.azul = [5, 5, -1, -1]; F.vez = 1; F.pecas.roxo[0] = (absoluta("azul", 3) - SAIDA.roxo + 52) % 52;
  verdade(!jogadas(F, 4).length, "a adversária passou pela torre");
});
t("peça sozinha não captura torre", () => {
  const E = P({ azul: [5, -1, -1, -1], roxo: [-1, -1, -1, -1] }); const r = (absoluta("azul", 8) - SAIDA.roxo + 52) % 52; E.pecas.roxo = [r, r, -1, -1];
  verdade(!jogadas(E, 3).some(m => m.k === 0), "capturou a torre");
});
t("torre captura torre só na distância exata e as duas voltam à base", () => {
  const E = P({ azul: [5, 5, -1, -1], roxo: [-1, -1, -1, -1] }); const r = (absoluta("azul", 9) - SAIDA.roxo + 52) % 52; E.pecas.roxo = [r, r, -1, -1];
  const m = jogadas(E, 4).find(j => j.tipo === "torre"); verdade(m, "a torre não atacou"); aplicar(E, m); igual(E.pecas.roxo.slice(0, 2), [-1, -1]); igual(E.pecas.azul.slice(0, 2), [9, 9]);
  verdade(!jogadas(P({ azul: [5, 5, -1, -1], roxo: [r, r, -1, -1] }), 3).some(j => j.tipo === "torre"), "atacou sem a distância exata");
});
t("mover uma peça da torre desfaz a torre", () => {
  const E = P({ azul: [5, 5, -1, -1], roxo: [-1, -1, -1, -1] }); const m = jogadas(E, 2).find(j => j.tipo === "andar"); verdade(m.desfaz, "não marcou o desfazer"); aplicar(E, m);
  verdade(E.pecas.azul[0] !== E.pecas.azul[1], "a torre continuou");
});
t("quem conclui as quatro peças ganha; a partida segue até a última colocação", () => {
  const E = P({ azul: [ZF, ZF, ZF, 56], roxo: [-1, -1, -1, -1], verde: [-1, -1, -1, -1] });
  const ev = aplicar(E, jogadas(E, 1)[0]); verdade(ev.venceu, "não venceu"); igual(E.colocacao, ["azul"]); verdade(!E.fim, "acabou cedo");
  proxima(E, true); verdade(E.bases[E.vez] !== "azul", "quem terminou jogou de novo");
});
t("fica uma rodada sem jogar", () => { const E = P({ azul: [-1, -1, -1, -1], roxo: [-1, -1, -1, -1], verde: [-1, -1, -1, -1] }); E.pular.roxo = 1; const p = proxima(E); igual(p, ["roxo"]); igual(E.bases[E.vez], "verde"); });
t("cartas: avançar pela regra comum e voltar só para casa livre", () => {
  const E = P({ azul: [7, -1, -1, -1], roxo: [-1, -1, -1, -1] }); igual(efeitoCarta(E, "azul", 0, 2).ok, true); igual(E.pecas.azul[0], 9);
  efeitoCarta(E, "azul", 0, -1); igual(E.pecas.azul[0], 8);
});
t("o adversário do sistema escolhe uma jogada permitida e prefere capturar", () => {
  const E = P({ azul: [3, 20, -1, -1], roxo: [-1, -1, -1, -1] }); E.pecas.roxo[0] = (absoluta("azul", 7) - SAIDA.roxo + 52) % 52;
  const m = escolher(E, jogadas(E, 4)); igual(m.k, 0);
});
t("1000 partidas simuladas chegam ao fim sem jogada ilegal", () => {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let p = 0; p < 1000; p++) {
    const E = novaPartida(p % 3 ? ["azul", "roxo", "vermelho", "verde"] : ["azul", "vermelho"], { torres: p % 2 === 0 });
    let n = 0;
    while (!E.fim && n++ < 6000) { E.dado = rolar(rnd); const L = jogadas(E); const m = escolher(E, L, p % 2 ? "facil" : "estrategico", rnd); if (m) aplicar(E, m); proxima(E, E.dado === 6); }
    verdade(E.fim, "partida " + p + " não terminou");
    const tudo = E.bases.flatMap(b => E.pecas[b].map(r => chave(b, r))).filter(c => c && c !== "zf"); const cont = {}; tudo.forEach(c => cont[c] = (cont[c] || 0) + 1);
    verdade(Object.values(cont).every(v => v <= 2), "mais de duas peças numa casa");
  }
});
t("600 partidas simuladas com 5 e 6 bases chegam ao fim sem jogada ilegal", () => {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let p = 0; p < 600; p++) {
    const nb = p % 2 ? 6 : 5; usarTabuleiro(nb); const E = novaPartida(p % 3 ? [...TB.ORDEM[nb]] : ["azul", "laranja", "amarelo"].filter(b => TB.ORDEM[nb].includes(b)), { torres: p % 4 < 2, tab: nb });
    verdade(E.tab === nb, "o estado não guardou o tabuleiro");
    let n = 0;
    while (!E.fim && n++ < 6000) { E.dado = rolar(rnd); const L = jogadas(E); const m = escolher(E, L, p % 2 ? "facil" : "estrategico", rnd); if (m) aplicar(E, m); proxima(E, E.dado === 6); }
    verdade(E.fim, "partida " + p + " não terminou");
    const tudo = E.bases.flatMap(b => E.pecas[b].map(r => chave(b, r))).filter(c => c && c !== "zf"); const cont = {}; tudo.forEach(c => cont[c] = (cont[c] || 0) + 1);
    verdade(Object.values(cont).every(v => v <= 2), "mais de duas peças numa casa");
  }

  usarTabuleiro(4);
});
t("Bônus da Zona Final: avança 10 casas com as regras de sempre e pode ser desligado", () => {
  const E = P({ azul: [ZF, 3, 20, -1], roxo: [-1, -1, -1, -1] });
  const L = jogadasBonus(E); igual(BONUS, 10); igual(L.map(m => m.para).sort((a, b) => a - b), [13, 30]); verdade(L.every(m => m.bonus), "sem a marca de bônus");
  E.pecas.roxo = [(absoluta("azul", 8) - SAIDA.roxo + 52) % 52, (absoluta("azul", 8) - SAIDA.roxo + 52) % 52, -1, -1];
  igual(jogadasBonus(E).map(m => m.para), [30], "a torre no caminho bloqueia");
  const F = P({ azul: [ZF, 54, -1, -1], roxo: [-1, -1, -1, -1] }); igual(jogadasBonus(F)[0].para, ZF - (54 + 10 - ZF), "bate e volta");
  const G = P({ azul: [ZF, 3, -1, -1], roxo: [-1, -1, -1, -1] }, { bonus: false }); igual(jogadasBonus(G).length, 0, "desligado");
});
t("as cartas: 78, com categoria, pergunta, resposta e quatro alternativas", () => {
  igual(CARTAS.length, 78); igual(CARTAS.filter(c => c.parte === 5).length, 30);
  CARTAS.forEach(c => { verdade([1, 2, 3].includes(c.cat), c.id + " sem categoria"); verdade(c.p && c.r && c.explica, c.id + " incompleta"); igual(c.alt.length, 4, c.id); igual(new Set(c.alt).size, 4, c.id + " alternativas repetidas"); verdade(c.alt.includes(c.certa), c.id + " sem a certa entre as alternativas"); });
});
t("cada cor tem as Partes 1 e 2, as 3 cartas da sua Parte 3 e as de covalentes", () => { for (const b of ["azul", "roxo", "vermelho", "verde"]) igual(baralho(b, "todas").length, 12 + 12 + 3 + 12 + 30, b); igual(baralho("azul", "originais").length, 27); });
t("toda carta corrigida guarda o texto original, a justificativa e a referência", () => {
  const c = CARTAS.filter(x => x.correcao); verdade(c.length >= 12, "poucas correções: " + c.length);
  c.forEach(x => verdade(x.original && x.correcao.porque && x.correcao.ref, x.id + " sem histórico completo"));
  verdade(CARTAS.find(x => x.id === "P2-06").certa.includes("Cl⁻"), "o cloro continua como cátion");
});
/* ---------- Etapa 2: Aprender e LabLigações (módulos com DOM: simula o mínimo do navegador) ---------- */
globalThis.location = { href: "http://local/ludodasligacoesquimicas/" }; globalThis.localStorage = { getItem(){ return null; }, setItem(){} };
globalThis.document = { documentElement: { dataset: {}, classList: { toggle(){}, contains(){ return false; } } }, addEventListener(){} };
globalThis.matchMedia = () => ({ matches: false, addEventListener(){} });
const { MODULOS, GLOSSARIO, MOD_DO_TEMA, porId } = await import("../js/conteudo/modulos.js");
const { ELEMENTOS, el, distribuicao } = await import("../js/conteudo/elementos.js");
const { MOLS, avaliar } = await import("../js/labmol.js");
const { PARTES } = await import("../js/lab.js");
const { LAB_PARTES, MODS_EM, NOVO, medalhas, xp } = await import("../js/xp.js");
const { TEMAS } = await import("../js/cartas.js");
t("o Aprender tem os 11 módulos do prompt, na ordem, com 3 exercícios cada", () => {
  igual(MODULOS.map(m => m.n), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]); igual(MODULOS.filter(m => m.trilha === "em").map(m => m.id), MODS_EM);
  MODULOS.forEach(m => { igual(m.ex.length, 3, m.id); m.ex.forEach(x => { igual(x.o.length, 3, m.id); verdade(!x.o.includes(x.c), m.id + ": a certa repetida nas erradas"); verdade(new Set(x.o).size === 3, m.id + ": erradas repetidas"); verdade(x.e.length > 30, m.id + ": explicação curta"); });
    verdade(m.secoes.length >= 3 && m.exemplo.passos.length >= 3 && m.termos.length >= 4, m.id + " incompleto"); });
});
t("todo tema de carta recomenda um módulo que existe; o glossário não repete termo", () => {
  Object.keys(TEMAS).forEach(k => verdade(porId(MOD_DO_TEMA[k]), "tema sem módulo: " + k)); igual(new Set(GLOSSARIO.map(g => g.t)).size, GLOSSARIO.length);
});
t("distribuição eletrônica dos 54 elementos soma Z e respeita as exceções medidas", () => {
  igual(ELEMENTOS.length, 54); ELEMENTOS.forEach(e => igual(e.sub.reduce((a, x) => a + x[1], 0), e.z, e.s));
  igual(distribuicao(24).slice(-2), [["4s", 1], ["3d", 5]]); igual(distribuicao(29).slice(-2), [["4s", 1], ["3d", 10]]); igual(distribuicao(47).slice(-2), [["5s", 1], ["4d", 10]]);
  igual(el("Cl").cam, [2, 8, 7]); igual(el("Cl").val, 7); igual(el("Br").val, 7); igual(el("Fe").val, null); igual([el("Al").grupo, el("Al").periodo], [13, 3]); igual([el("Kr").grupo, el("Kr").periodo], [18, 4]);
});
t("o construtor de Lewis aceita a resposta de cada uma das 16 espécies e recusa as erradas", () => {
  igual(MOLS.length, 16); MOLS.forEach(m => verdade(avaliar(m, m.resp[0], m.resp[1]).certo, m.id + " recusou a própria resposta"));
  const co2 = MOLS.find(m => m.id === "co2"), h2o = MOLS.find(m => m.id === "h2o"), co3 = MOLS.find(m => m.id === "co3"), bf3 = MOLS.find(m => m.id === "bf3");
  verdade(!avaliar(co2, [1, 1], 0).certo, "CO₂ com simples passou"); verdade(!avaliar(co2, [3, 1], 0).certo, "O≡C–O passou"); verdade(!avaliar(h2o, [1, 1], 1).certo, "água com 1 par passou");
  verdade(avaliar(co3, [1, 1, 2], 0).certo, "a ressonância do carbonato não foi aceita"); verdade(!avaliar(bf3, [2, 1, 1], 0).certo, "BF₃ com dupla passou");
  igual(avaliar(MOLS.find(m => m.id === "nh4"), [1, 1, 1, 1], 0).total, 8);
});
t("as 11 partes do LabLigações batem com a lista do XP e com as conquistas", () => {
  igual(Object.keys(PARTES).sort(), [...LAB_PARTES].sort());
  const P = NOVO(); LAB_PARTES.forEach(k => { P.lab[k] = 1; }); P.pts.lab = 11; MODS_EM.forEach(k => { P.mods[k] = { fim: 1, ex: [] }; });
  verdade(medalhas(P).find(m => m.t === "Cientista do LabLigações").ok, "medalha do lab"); verdade(medalhas(P).find(m => m.t === "Estudante das Ligações").ok, "medalha do Aprender"); igual(xp(P), 110);
});
const fs = await import("node:fs"), { NOME, CODIGOS, ORDEM, marcadorDe } = await import("../js/codigos.js");
t("os marcadores de RA do Ludo não se confundem entre si nem com os dos outros jogos", () => {
  const aru = fs.readFileSync(new URL("../../geometriamolecular/vendor/aruco/aruco.js", import.meta.url), "utf8"), bl = aru.slice(aru.indexOf("ARUCO_MIP_36h12")), comum = bl.slice(bl.indexOf("codeList: [") + 11, bl.indexOf("]")).split(",").map(s => BigInt(s.trim()));
  const de = f => [...fs.readFileSync(new URL(f, import.meta.url), "utf8").matchAll(/"(0x[0-9a-f]+)"/g)].map(m => BigInt(m[1]));
  const outros = [...comum, ...de("../../nomenclaturasoxigenadas/js/lab/codigos.js"), ...de("../../azonomes/js/lab/codigos.js")];
  const bits = v => BigInt(v).toString(2).padStart(36, "0"), giro = s => { let o = ""; for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) o += s[(5 - c) * 6 + r]; return o; }, giros = s => [s, giro(s), giro(giro(s)), giro(giro(giro(s)))], dist = (a, b) => [...a].filter((x, i) => x !== b[i]).length;
  igual(NOME, "LUDO"); igual(CODIGOS.length, 60); verdade(ORDEM.length <= CODIGOS.length, "mais substâncias que marcadores"); igual(new Set(ORDEM).size, ORDEM.length, "substância repetida");
  igual(marcadorDe("h2"), 0); igual(marcadorDe("nacl"), 46);
  const A = CODIGOS.map(bits), O = outros.map(bits);
  A.forEach((x, i) => { igual(x.length, 36); const g = giros(x); verdade(g.slice(1).every(y => dist(y, x) >= 11), "giro do " + i); A.forEach((b, j) => { if (i !== j) verdade(g.every(y => dist(y, b) >= 11), `${i} e ${j}`); }); O.forEach(b => verdade(g.every(y => dist(y, b) >= 10), "contra outro jogo: " + i)); });
});
const { citadas, FORMULAS } = await import("../js/formulas.js");
t("Ver em 3D: as cartas acham as substâncias certas (H₂ não conta dentro de H₂O)", () => {
  igual(citadas("A água, H₂O, e o gás H₂.").map(x => x.id), ["h2o", "h2"]); igual(citadas("N₂O não é N₂").map(x => x.id), ["n2o", "n2"]);
  igual(citadas("trans-C₂H₂Cl₂").map(x => x.id), ["trans-c2h2cl2"]); igual(citadas("CO₃²⁻ e NO₃⁻").map(x => x.id), ["co3-2", "no3-"]); igual(citadas("sem fórmula").length, 0);
  igual(FORMULAS.map(x => x[0]), ORDEM, "a lista segue a ordem dos cartões de RA");
  const com = CARTAS.filter(c => citadas([c.p, c.r, c.explica].join(" ")).length).length; verdade(com >= 30, "poucas cartas com substância: " + com);
});

/* equipes de duas bases (1.6.2) */
t("equipes: só com todas as bases de um tabuleiro par; bases opostas são parceiras", () => {
  usarTabuleiro(4); const B = TB.BASES;
  igual(equipesDe(B.slice(0, 3)), null, "3 de 4 bases"); const par = equipesDe(B); igual(par[B[0]], B[2]); igual(par[B[1]], B[3]);
  usarTabuleiro(5); igual(equipesDe(TB.BASES), null, "5 bases");
  usarTabuleiro(6); igual(equipesDe(TB.BASES)[TB.BASES[1]], TB.BASES[4]);
  let erro = ""; usarTabuleiro(4); try { novaPartida(TB.BASES.slice(0, 2), { equipes: true, tab: 4 }); } catch (e) { erro = e.message; } verdade(/equipes/.test(erro), "devia recusar");
});
t("equipes: quem termina passa a mover as peças da parceira, e a equipe vence junta", () => {
  usarTabuleiro(4); const [a, b, c, d] = TB.BASES, E = novaPartida(TB.BASES, { equipes: true, tab: 4 });
  E.pecas[a] = [ZF, ZF, ZF, ZF - 1]; E.pecas[c] = [ZF - 2, -1, -1, -1]; E.vez = 0;
  const m = jogadas(E, 1).find(x => x.k === 3); verdade(m && m.para === ZF, "a última peça chega à ZF"); const ev = aplicar(E, m);
  igual(ev.passou, c, "passou a jogar pela parceira"); verdade(!ev.venceu && !E.fim, "a equipe ainda não venceu");
  igual(quemMove(E), c, "a vez de a move as peças de c"); verdade(!fora(E, a), "a continua na roda");
  const L = jogadas(E, 2); verdade(L.length && L.every(x => x.base === c), "as jogadas são com as peças de c");
  proxima(E); verdade(E.bases[E.vez] !== a, "a vez passa adiante"); E.vez = 0;
  E.pecas[c] = [ZF, ZF, ZF, ZF - 2]; const m2 = jogadas(E, 2).find(x => x.base === c && x.para === ZF); const ev2 = aplicar(E, m2);
  verdade(ev2.venceu && ev2.equipe.includes(a) && ev2.equipe.includes(c), "a equipe a + c venceu"); verdade(E.fim, "com 2 equipes, a partida acaba"); igual(E.lugarEquipes.length, 2);
});
t("sem equipes, nada muda: quem termina sai da roda", () => {
  usarTabuleiro(4); const [a, b] = TB.BASES, E = novaPartida([a, b], { tab: 4 }); E.pecas[a] = [ZF, ZF, ZF, ZF - 1];
  const ev = aplicar(E, jogadas(E, 1).find(x => x.k === 3)); verdade(ev.venceu && E.fim && fora(E, a) && parceiro(E, a) === null, "venceu sozinho");
});
/* ---------- banco de questões (1.8) ---------- */
{
  const { QUESTOES } = await import("../js/conteudo/questoes.js");
  const R = await import("../js/conteudo/regras-questoes.js");
  const { TEMAS } = await import("../js/cartas.js");
  const { readFileSync } = await import("node:fs");
  const geo = JSON.parse(readFileSync(new URL("../../geometriamolecular/dados/moleculas.json", import.meta.url), "utf8")), GEO = new Set((Array.isArray(geo) ? geo : geo.moleculas || Object.values(geo)).map(m => m.id));
  t(`banco: pelo menos 500 questões (${QUESTOES.length}), ids únicos, cinco níveis e todos os temas`, () => {
    verdade(QUESTOES.length >= 500, "menos de 500"); igual(new Set(QUESTOES.map(q => q.id)).size, QUESTOES.length, "ids repetidas");
    [1, 2, 3, 4, 5].forEach(n => verdade(QUESTOES.filter(q => q.n === n).length >= 20, "nível " + n + " com menos de 20"));
    Object.keys(TEMAS).forEach(k => verdade(QUESTOES.some(q => q.t === k), "tema sem questão: " + k));
    ["me", "vf", "classif", "assoc"].forEach(f => verdade(QUESTOES.some(q => q.f === f), "formato sem questão: " + f));
  });
  t("banco: cada questão é bem formada (alternativas diferentes, grupos e pares válidos, explicação, sem undefined)", () => QUESTOES.forEach(q => {
    verdade(TEMAS[q.t] && [1, 2, 3, 4, 5].includes(q.n) && R.FORMATOS[q.f] && R.TIPOS_Q[q.k] && ["d", "a"].includes(q.o), q.id + ": campos");
    verdade(q.p.length > 10 && q.e.length > 15, q.id + ": texto curto"); verdade(!/undefined|null|\[object/.test(JSON.stringify(q)) && (q.k === "formula" || !/NaN/.test(JSON.stringify(q))), q.id + ": texto quebrado");
    if (q.f === "me") { verdade(q.a.length >= 3 && new Set(q.a).size === q.a.length, q.id + ": alternativas"); verdade(R.conferir(q, q.a[0]) && q.a.slice(1).every(x => !R.conferir(q, x)), q.id + ": correção"); }
    if (q.f === "vf") { verdade(typeof q.v === "boolean" && R.conferir(q, q.v) && !R.conferir(q, !q.v), q.id + ": vf"); }
    if (q.f === "classif") { verdade(q.grupos.length >= 2 && q.itens.length >= 4 && q.itens.every(x => x[1] >= 0 && x[1] < q.grupos.length), q.id + ": classif");
      verdade(R.conferir(q, q.itens.map(x => x[1])) && !R.conferir(q, q.itens.map(x => (x[1] + 1) % q.grupos.length)), q.id + ": correção da classificação"); }
    if (q.f === "assoc") { verdade(q.pares.length >= 3 && new Set(q.pares.map(x => x[1])).size === q.pares.length, q.id + ": pares repetidos");
      verdade(R.conferir(q, q.pares.map(x => x[1])) && !R.conferir(q, q.pares.map(x => x[1]).reverse()), q.id + ": correção da associação"); }
    if (q.m) verdade(GEO.has(q.m), q.id + ": molécula " + q.m + " não está no GeoMol");
  }));
  t("banco: verdadeiro ou falso equilibrado (entre 30% e 70% verdadeiras)", () => { const v = QUESTOES.filter(q => q.f === "vf"), s = v.filter(q => q.v).length / v.length; verdade(s > 0.3 && s < 0.7, "fração " + s.toFixed(2)); });
  t("banco: fila sem repetição põe as não vistas antes e as vistas mais antigas depois", () => {
    const L = QUESTOES.slice(0, 12), vistas = L.slice(0, 8).map(q => q.id), e = R.escolher(L, 12, vistas);
    igual(new Set(e.slice(0, 4).map(q => q.id)), new Set(L.slice(8).map(q => q.id)), "as 4 novas primeiro"); igual(e.slice(4).map(q => q.id), vistas, "depois as vistas, das mais antigas");
    igual(R.escolher(L, 5, vistas).length, 5); igual(R.filtrar(QUESTOES, { tema: "ions", nivel: 1 }).every(q => q.t === "ions" && q.n === 1), true);
  });
  t("banco: questão do professor é validada (aceita me e vf; recusa tema, nível ou alternativas ruins)", () => {
    const b = { t: "ions", n: 2, f: "me", p: "Qual íon forma o potássio?", a: ["K⁺", "K²⁺", "K⁻"], e: "Perde 1 elétron." };
    const q = R.validar(b); verdade(q && q.o === "p" && /^p-/.test(q.id) && R.conferir(q, "K⁺"), "me válida");
    verdade(R.validar({ ...b, f: "vf", v: true }).v === true, "vf válida"); igual(R.validar({ ...b, t: "xx" }), null); igual(R.validar({ ...b, n: 9 }), null);
    igual(R.validar({ ...b, a: ["K⁺", "K⁺"] }), null); igual(R.validar({ ...b, a: ["K⁺"] }), null); igual(R.validar({ ...b, f: "vf", v: "sim" }), null); igual(R.validar({ ...b, f: "assoc" }), null);
    verdade(R.validar({ ...b, p: "x".repeat(900) }).p.length === 400, "corta a pergunta");
  });
  t("banco: XP por nível (10, 10, 20, 30, 30)", () => igual([1, 2, 3, 4, 5].map(R.XP_NIVEL), [10, 10, 20, 30, 30]));
}
/* ---------- Aventura, Cooperativo e o banco nas Casas de Questão (1.9) ---------- */
{
  const { QUESTOES } = await import("../js/conteudo/questoes.js");
  const R = await import("../js/conteudo/regras-questoes.js");
  const M = await import("../js/conteudo/mundos.js");
  t("aventura: oito mundos, cada fase com questões de sobra e na ordem de dificuldade", () => {
    igual(M.MUNDOS.length, 8); verdade(M.MUNDOS[7].final && M.MUNDOS.slice(0, 7).every(m => !m.final), "só o último é final");
    M.MUNDOS.forEach((m, i) => { const F = M.fatias(m); igual(F.length, 3);
      F.forEach((f, j) => verdade(f.length >= M.POR_FASE * 2, `mundo ${i + 1}, fase ${j + 1}: ${f.length} questões`));
      verdade(F[0].at(-1).n <= F[1][0].n && F[1].at(-1).n <= F[2][0].n, `mundo ${i + 1}: fases fora de ordem`);
      verdade(F.flat().every(q => m.temas.includes(q.t) || (m.final && q.n >= 4)), `mundo ${i + 1}: questão de outro tema`); });
  });
  t("aventura: estrelas (3 certas passam) e abertura das fases e dos mundos", () => {
    igual([0, 1, 2, 3, 4, 5].map(M.estrelas), [0, 0, 0, 1, 2, 3]);
    verdade(M.aberta({}, 0, 0) && !M.aberta({}, 0, 1) && !M.aberta({}, 1, 0), "início");
    verdade(M.aberta({ "1-1": 1 }, 0, 1) && !M.aberta({ "1-1": 1 }, 0, 2), "fase seguinte");
    verdade(M.aberta({ "1-3": 2 }, 1, 0) && !M.aberta({ "1-2": 3 }, 1, 0), "mundo seguinte só depois da 3ª fase"); igual(M.chave(7, 2), "8-3");
  });
  t("casas de questão: questão do banco vira carta com a resposta entre as alternativas", () => {
    const me = QUESTOES.find(q => q.f === "me" && q.n === 3), vf = QUESTOES.find(q => q.f === "vf" && q.n === 1), av = QUESTOES.find(q => q.n === 5 && q.f === "me");
    const c = R.paraCarta(me); verdade(c.banco && c.id === "Q:" + me.id && c.cat === 2 && c.alt.includes(c.certa) && c.certa === me.a[0], "me");
    const d = R.paraCarta(vf); igual(d.alt, ["Verdadeiro", "Falso"]); igual(d.certa, vf.v ? "Verdadeiro" : "Falso"); igual(d.cat, 1); verdade(/^Verdadeiro ou falso\? /.test(d.p), "enunciado vf");
    igual(R.paraCarta(av).cat, 3); verdade(!R.NA_CQ(QUESTOES.find(q => q.f === "classif")), "classificação fora das casas");
  });
  t("casas de questão: pilha só de cartas, só do banco (com nível) e misturada", () => {
    const cartas = ["a", "b", "c", "d"];
    igual(new Set(R.pilhaCQ(cartas, QUESTOES, { cq: "cartas" })), new Set(cartas));
    const b = R.pilhaCQ(cartas, QUESTOES, { cq: "banco", cqNivel: "2" }); igual(b.length, 60); igual(new Set(b).size, 60);
    verdade(b.every(id => { const q = QUESTOES.find(x => "Q:" + x.id === id); return q && q.n <= 2 && R.NA_CQ(q); }), "nível e formato");
    const m = R.pilhaCQ(cartas, QUESTOES, { cq: "misto" }); igual(m.length, 24); verdade(cartas.every(c => m.includes(c)) && m.filter(x => x.startsWith("Q:")).length === 20, "misto");
  });
}
/* Etapa 5: avaliação da turma, fórmula da aula ao vivo e resumo das turmas */
{
  globalThis.location = globalThis.location || new URL("http://localhost/geptec/ludodasligacoesquimicas/");
  const AV = await import("../js/conteudo/avaliacao.js"), { QUESTOES } = await import("../js/conteudo/questoes.js");
  const PC = await import("../js/aula-pecas.js"), TU = await import("../js/turmas.js"), { NOVO } = await import("../js/xp.js");
  const fs = await import("node:fs");
  t("avaliação: o endereço vai e volta, e endereços ruins são recusados", () => {
    const r = AV.refAval({ tema: "ionica", nivel: 3, qtd: 15, min: 20 }); igual(r, "ionica-3-15-20"); igual(AV.lerAval(r), { tema: "ionica", nivel: 3, qtd: 15, min: 20 });
    igual(AV.lerAval(AV.refAval({})), { tema: "", nivel: 0, qtd: 10, min: 0 });
    ["ionica-3-7-20", "ionica-9-10-0", "ionica-3-10-7", "x-1-10-0", "ionica-3-10", "", null].forEach(x => verdade(AV.lerAval(x) === null, "aceitou " + x));
    const pat = /^[a-z]{3,20}-[0-5]-(5|10|15|20|25|30)-(0|5|10|15|20|30|40|50)$/;   // a mesma regra de api/ludo-turmas.php
    for (const tema of ["", "ionica", "covalente"]) for (const n of [0, 5]) for (const q of AV.QTDS) for (const m of AV.MINUTOS) verdade(pat.test(AV.refAval({ tema, nivel: n, qtd: q, min: m })), "o servidor recusaria");
  });
  t("avaliação: todos recebem as mesmas questões, do tema e nível pedidos", () => {
    const r = "ionica-0-10-0", a = AV.questoesAval(r, QUESTOES), b = AV.questoesAval(r, [...QUESTOES].reverse());
    igual(a.map(q => q.id), b.map(q => q.id)); igual(a.length, 10); igual(new Set(a.map(q => q.id)).size, 10); verdade(a.every(q => q.t === "ionica"), "tema");
    const c = AV.questoesAval("todos-5-30-0", QUESTOES); verdade(c.length > 0 && c.length <= 30 && c.every(q => q.n === 5), "nível 5");
    igual(AV.notaAval(7, 10), 70); igual(AV.notaAval(0, 0), 0); igual(AV.notaAval(2, 3), 67);
  });
  t("aula ao vivo: os desafios de fórmula são os mesmos do servidor", () => {
    const php = fs.readFileSync(new URL("../../api/ludo-aula.php", import.meta.url), "utf8"), m = php.match(/const OS_DESAFIOS = \[(.*?)\n\];/s);
    verdade(m, "OS_DESAFIOS no PHP"); const L = [...m[1].matchAll(/'([a-z-]+)'\s*=>\s*\['(\w+)',\s*(-?\d),\s*'(\w+)',\s*(-?\d)\]/g)].map(x => [x[1], x[2], +x[3], x[4], +x[5]]);
    igual(L, PC.DESAFIOS.map(d => [d.id, d.c[0], d.c[1], d.a[0], d.a[1]]));
  });
  t("aula ao vivo: a conferência da fórmula (carga zero, menores índices)", () => {
    const al = PC.DESAFIOS.find(d => d.id === "al-o"); verdade(PC.certa(al, { c: 2, a: 3 }), "Al₂O₃"); verdade(!PC.certa(al, { c: 4, a: 6 }), "Al₄O₆"); verdade(!PC.certa(al, { c: 1, a: 1 }), "AlO"); verdade(!PC.certa(al, { c: 0, a: 0 }), "vazio");
    igual(PC.formula(al, { c: 2, a: 3 }), "Al₂O₃"); igual(PC.formula(PC.DESAFIOS[0], { c: 1, a: 1 }), "NaCl");
    PC.DESAFIOS.forEach(d => { const r = PC.resposta(d); verdade(PC.certa(d, r) && r.c <= 9 && r.a <= 9, d.id); });
  });
  t("turmas: o progresso deste aparelho vira o mesmo resumo que o professor vê", () => {
    const P = NOVO(); P.mods.ionica = { fim: 1 }; P.mods.atomo = { fim: 0 }; P.cartas["P1-01"] = [2, 3]; P.cartas["P1-02"] = [1, 1]; P.av["1-1"] = 3; P.aval["ionica-0-10-0"] = { pc: 80, c: 8, n: 10, d: "2027-01-02" }; P.jogos.fim = 2; P.des["ionica|3"] = 1;
    const R = TU.resumoLocal(P); igual(R.mods, ["ionica"]); igual(R.cartas, { c: 3, r: 4 }); verdade(TU.TIPO.avaliacao[2](R, "ionica-0-10-0") && TU.TIPO.partida[2](R) && TU.TIPO.desafio[2](R, "ionica") && TU.TIPO.aventura[2](R, "1-1"), "tarefas feitas");
    verdade(!TU.TIPO.modulo[2](R, "atomo") && !TU.TIPO.aventura[2](R, "1-2"), "tarefas por fazer");
    const I = TU.indicadores(R); igual([I.mods, I.cartas, I.estrelas, I.fases, I.aval, I.partidas], [1, 75, 3, 1, 80, 2]);
    igual(Object.keys(TU.LAB).sort(), ["agua", "condutividade", "cristal", "dissolucao", "ions", "lewis", "metal", "propriedades", "solubilidade", "solucoes", "tabela"].sort());
  });
}
/* 2.1: cartas especiais (modo expandido) */
{
  const M = await import("../js/motor.js"), ES = await import("../js/especiais.js"), { QUESTOES } = await import("../js/conteudo/questoes.js");
  usarTabuleiro(4);
  t("cartas especiais: o Escudo Químico impede a captura e acaba na próxima vez de quem o usou", () => {
    const E = P({ azul: [38, -1, -1, -1], vermelho: [10, -1, -1, -1] }); E.vez = E.bases.indexOf("vermelho");
    verdade(jogadas(E, 2).some(m => m.captura.length), "sem escudo, captura");
    E.escudo = { azul: 0 }; verdade(!jogadas(E, 2).some(m => m.captura.length), "com escudo, não captura");
    verdade(M.protegida(E, { base: "azul", k: 0 }) && !M.protegida(E, { base: "azul", k: 1 }), "só a peça escolhida");
    proxima(E); igual(E.bases[E.vez], "azul"); verdade(!E.escudo.azul, "o escudo acabou na vez da azul");
  });
  t("cartas especiais: avançar e recuar usam a peça mais adiantada que puder, sem ir para a Base Química", () => {
    const E = P({ azul: [5, 20, -1, -1], vermelho: [-1, -1, -1, -1] });
    const x = M.avancarMelhor(E, "azul", 3); verdade(x.ok && x.k === 1, "a mais adiantada"); igual(E.pecas.azul, [5, 23, -1, -1]);
    const y = M.recuarMelhor(E, "azul", 3); verdade(y.ok && y.k === 1 && y.n === 3, "recua 3"); igual(E.pecas.azul, [5, 20, -1, -1]);
    const F = P({ azul: [1, -1, -1, -1], vermelho: [-1, -1, -1, -1] }); const z = M.recuarMelhor(F, "azul", 3); verdade(z.ok && z.n === 1, "só até a saída"); igual(F.pecas.azul[0], 0);
    const G = P({ azul: [0, -1, -1, -1], vermelho: [-1, -1, -1, -1] }); verdade(!M.recuarMelhor(G, "azul", 3).ok, "na saída não volta");
    verdade(M.jogadasAvanco(P({ azul: [-1, -1, -1, -1], vermelho: [-1, -1, -1, -1] }), 6).length === 0, "da Base Química não sai com carta");
  });
  t("cartas especiais: dez cartas, duas de cada no baralho, textos e a metáfora", () => {
    const K = Object.keys(ES.ESPECIAIS); igual(K.length, 10);
    igual(K.sort(), ["catalisador", "cientista", "compartilhamento", "energia", "escudo", "geometria", "molecular", "portal", "segunda", "transferencia"]);
    K.forEach(k => { const d = ES.ESPECIAIS[k]; verdade(d.nome && d.faz && d.nota && d.ic && ["vez", "erro"].includes(d.quando), k); });
    const p = ES.novaPilha(); igual(p.length, 20); K.forEach(k => igual(p.filter(x => x === k).length, 2, k));
    igual(ES.ESTRATEGICAS.sort(), ["catalisador", "energia", "escudo", "segunda"]);
    const esp = { pilha: ES.novaPilha() }; for (let i = 0; i < 30; i++) verdade(ES.ESPECIAIS[ES.sacar(esp, true)].bot, "o computador só recebe as estratégicas");
    verdade(/metáforas/.test(ES.METAFORA), "aviso da metáfora");
  });
  t("cartas especiais: o Desafio Molecular bate com as ligações do catálogo (GeoMol e moléculas próprias)", () => {
    const d = JSON.parse(fs.readFileSync(new URL("../../geometriamolecular/dados/moleculas.json", import.meta.url), "utf8")), A = Array.isArray(d) ? d : (d.moleculas || Object.values(d));
    const src = fs.readFileSync(new URL("../js/moleculas.js", import.meta.url), "utf8");
    const diat = Object.fromEntries([...src.matchAll(/(\w+): diat\("(\w+)", "[^"]+", "[^"]+", "(\w+)", "(\w+)", [\d.]+, (\d)/g)].map(x => [x[2], +x[5]]));
    for (const m of ES.MOLS_DM) {
      verdade(m.lig.every(([, n]) => n >= 1 && n <= 3) && m.e, m.id);
      const g = A.find(x => x.id === m.id);
      if (g) { const ords = [...new Set(g.ligacoes.map(l => l.ordem))].sort(); igual([...new Set(m.lig.map(l => l[1]))].sort(), ords, m.id); }
      else { const c3 = fs.readFileSync(new URL("../js/cenas3d.js", import.meta.url), "utf8").match(new RegExp(`\\n  ${m.id}: \\{ f: [^\\n]*?lig: \\[\\[0, 1, (\\d)\\]\\]`));
        verdade((diat[m.id] ?? (c3 && +c3[1])) === m.lig[0][1], m.id + " (diatômica)"); }
    }
  });
  t("cartas especiais: há questões para Geometria Secreta, Portal, Compartilhamento e Cientista", () => {
    const na = q => q.f === "me" || q.f === "vf";
    verdade(QUESTOES.filter(q => na(q) && q.t === "geometria" && q.f === "me" && q.m && q.id.startsWith("geo-")).length >= 10, "geometria");
    verdade(QUESTOES.filter(q => na(q) && q.m).length >= 10, "portal"); verdade(QUESTOES.filter(q => na(q) && q.t === "covalente").length >= 10, "covalente");
    verdade(ES.TEMAS_CIENTISTA.length >= 8, "temas do cientista");
    const I = ES.ESPECIAIS; verdade(ES.AVANCO === 3 && ES.AVANCO_COOP === 2 && ES.RECUO === 3 && ES.MAO === 3, "números das cartas"); verdade(I.transferencia && I.molecular, "atividades");
  });
}
/* 2.2: Material de Apoio Educacional */
{
  const MA = await import("../js/conteudo/material.js"), { figura } = await import("../js/figuras.js"), { CARTAS: CA, TEMAS: TE } = await import("../js/cartas.js");
  const { gerarDocx, pedacos } = await import("../js/material-docx.js"), fs2 = await import("node:fs");
  const B = MA.MATERIAL.blocos, cenas = fs2.readFileSync(new URL("../js/cenas3d2.js", import.meta.url), "utf8"), php = fs2.readFileSync(new URL("../../api/material-apoio.php", import.meta.url), "utf8");
  const chaves = [...cenas.slice(cenas.indexOf("export const CENAS")).matchAll(/^  "?([a-z0-9-]+)"?: \(\) =>/gm)].map(m => m[1]);
  t("material: figuras, modelos 3D e temas citados existem", () => {
    B.filter(b => b.t === "figura").forEach(b => verdade(figura(b.id).startsWith("<svg"), "figura " + b.id));
    Object.keys(MA.FIGURAS).forEach(k => verdade(figura(k).startsWith("<svg"), "lista de figuras: " + k));
    Object.keys(MA.CENAS_MAT).forEach(k => verdade(chaves.includes(k), "modelo 3D " + k));
    B.filter(b => b.t === "cena").forEach(b => verdade(MA.CENAS_MAT[b.id], "cena sem nome: " + b.id));
    B.filter(b => b.t === "jogo").forEach(b => { verdade(b.temas.length, "quadro No jogo sem tema"); b.temas.forEach(x => verdade(TE[x], "tema " + x)); verdade(CA.some(c => b.temas.includes(c.tema)), "sem cartas: " + b.temas); });
    B.filter(b => b.t === "quadro").forEach(b => verdade(MA.QUADROS[b.k], "quadro " + b.k));
  });
  t("material: seções com id único, tabelas retangulares e números que batem com o jogo", () => {
    const ids = B.filter(b => b.t === "h2").map(b => b.id); igual(new Set(ids).size, ids.length, "ids repetidos");
    verdade(ids.length >= 12, "seções"); ids.forEach(i => verdade(/^[a-z0-9-]{1,40}$/.test(i), "id " + i));
    B.filter(b => b.t === "tabela").forEach(b => b.lin.forEach(l => igual(l.length, b.cab.length, "linha da tabela " + b.cab[0])));
    const txt = JSON.stringify(B); verdade(txt.includes(`O baralho tem ${CA.length} cartas`), "total de cartas no texto"); verdade(txt.includes("16 delas são **Casas de Questão**"), "casas de questão");
    verdade(B.some(b => b.t === "quadro" && b.k === "limite") && B.some(b => b.t === "h2" && b.id === "limites") && B.some(b => b.t === "h2" && b.id === "dialogo"), "limites e diálogo");
  });
  t("material: a API aceita os mesmos blocos e quadros do texto", () => {
    const tipos = [...php.match(/MAT_TIPOS = \[([^\]]+)\]/)[1].matchAll(/'([a-z0-9]+)'/g)].map(m => m[1]), qd = [...php.match(/MAT_QUADROS = \[([^\]]+)\]/)[1].matchAll(/'([a-z]+)'/g)].map(m => m[1]);
    new Set(B.map(b => b.t)).forEach(x => verdade(tipos.includes(x), "tipo " + x)); Object.keys(MA.QUADROS).forEach(k => verdade(qd.includes(k), "quadro " + k));
    verdade(php.includes("'ludo_ligacoes'") && php.includes("exigirAdmin()"), "projeto e trava de administrador");
  });
  await (async () => { try {
    const png = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64"));
    const blob = await gerarDocx({ titulo: MA.MATERIAL.titulo, sub: MA.MATERIAL.sub, blocos: B }, { imagens: { "fig:mapa": { png, w: 600, h: 300, alt: "a" } }, quadros: MA.QUADROS, jogoTexto: () => "x" });
    const u = new Uint8Array(await blob.arrayBuffer()), s = Buffer.from(u).toString("latin1");
    t("material: o Word é um .docx com o texto, as tabelas e a imagem", () => {
      verdade(u[0] === 0x50 && u[1] === 0x4b, "zip"); ["word/document.xml", "word/styles.xml", "word/media/imagem1.png", "[Content_Types].xml"].forEach(n => verdade(s.includes(n), n));
      verdade(s.includes("Heading1") && s.includes("<w:tbl>") && s.includes("r:embed=\"rIdImg1\""), "títulos, tabela e imagem");
      igual(pedacos("a **b** _c_ x_y"), [{ x: "a ", b: false, i: false }, { x: "b", b: true, i: false }, { x: " ", b: false, i: false }, { x: "c", b: false, i: true }, { x: " x_y", b: false, i: false }], "negrito e itálico");
    });
  } catch (e) { falhas++; console.log("❌ material: Word →", e.message); } })();
}
console.log(`\n${ok} certos, ${falhas} com falha`); process.exitCode = falhas ? 1 : 0;
