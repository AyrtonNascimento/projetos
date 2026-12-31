/* Ludo das Ligações Químicas · testes do motor de regras e das cartas.  node scripts/testes.mjs */
import { novaPartida, jogadas, aplicar, proxima, efeitoCarta, caminho, chave, escolher, rolar } from "../js/motor.js";
import { PERCURSO, N, SAIDA, AS_CASAS, CQ, ZF, ULTIMA, DONO_BRACO, absoluta } from "../js/tabuleiro.js";
import { CARTAS, baralho } from "../js/cartas.js";
let ok = 0, falhas = 0;
const t = (nome, f) => { try { f(); ok++; console.log("✅", nome); } catch (e) { falhas++; console.log("❌", nome, "→", e.message); } };
const igual = (a, b, msg = "") => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg} esperado ${JSON.stringify(b)}, veio ${JSON.stringify(a)}`); };
const verdade = (v, msg) => { if (!v) throw new Error(msg); };
const P = (pecas, opc) => { const E = novaPartida(Object.keys(pecas), opc); for (const b in pecas) E.pecas[b] = [...pecas[b]]; return E; };

t("o percurso tem 52 casas, todas diferentes e vizinhas em sequência", () => {
  igual(N, 52); igual(new Set(PERCURSO.map(String)).size, 52);
  PERCURSO.forEach((c, i) => { const d = PERCURSO[(i + 1) % N], dl = Math.abs(c[0] - d[0]), dc = Math.abs(c[1] - d[1]); verdade(dl + dc === 1 || (dl === 1 && dc === 1), `casas ${i} e ${i + 1} não se tocam`); });
});
t("as saídas ficam nas coroas do tabuleiro de papel", () => { igual(PERCURSO[SAIDA.azul], [6, 0]); igual(PERCURSO[SAIDA.roxo], [0, 8]); igual(PERCURSO[SAIDA.vermelho], [8, 14]); igual(PERCURSO[SAIDA.verde], [14, 6]); });
t("a entrada de cada base é a casa colorida da ponta do braço e leva à sua AS", () => {
  igual(PERCURSO[absoluta("azul", ULTIMA)], [7, 0]); igual(PERCURSO[absoluta("roxo", ULTIMA)], [0, 7]); igual(PERCURSO[absoluta("vermelho", ULTIMA)], [7, 14]); igual(PERCURSO[absoluta("verde", ULTIMA)], [14, 7]);
  igual(AS_CASAS.azul[0], [7, 1]); igual(AS_CASAS.roxo[4], [5, 7]);
});
t("são 16 Casas de Questão, 4 em cada braço, e o dono do braço confere", () => { igual(Object.keys(CQ).length, 16); for (const [i, b] of Object.entries(CQ)) igual(DONO_BRACO(+i), b, "casa " + i); });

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
t("as cartas: 48, com categoria, pergunta, resposta e quatro alternativas", () => {
  igual(CARTAS.length, 48);
  CARTAS.forEach(c => { verdade([1, 2, 3].includes(c.cat), c.id + " sem categoria"); verdade(c.p && c.r && c.explica, c.id + " incompleta"); igual(c.alt.length, 4, c.id); igual(new Set(c.alt).size, 4, c.id + " alternativas repetidas"); verdade(c.alt.includes(c.certa), c.id + " sem a certa entre as alternativas"); });
});
t("cada cor tem as Partes 1 e 2, as 3 cartas da sua Parte 3 e as de covalentes", () => { for (const b of ["azul", "roxo", "vermelho", "verde"]) igual(baralho(b, "todas").length, 12 + 12 + 3 + 12, b); igual(baralho("azul", "originais").length, 27); });
t("toda carta corrigida guarda o texto original, a justificativa e a referência", () => {
  const c = CARTAS.filter(x => x.correcao); verdade(c.length >= 12, "poucas correções: " + c.length);
  c.forEach(x => verdade(x.original && x.correcao.porque && x.correcao.ref, x.id + " sem histórico completo"));
  verdade(CARTAS.find(x => x.id === "P2-06").certa.includes("Cl⁻"), "o cloro continua como cátion");
});
console.log(`\n${ok} certos, ${falhas} com falha`); process.exitCode = falhas ? 1 : 0;
