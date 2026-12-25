/* Testes científicos e de dados da plataforma (sem navegador).
   Uso: node scripts/testar.mjs   → sai com código 1 se algum teste falhar. */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { classificar, direcoesIdeais, v, FORMAS, contarRepulsoes90, simuladorRepulsao, angulosRepresentativos, sementeVSEPR, casco } from "../js/vsepr.js";
import { analisar, polaridade, formulaDe, chaveEstrutura } from "../js/quimica.js";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const ler = f => JSON.parse(readFileSync(join(RAIZ, f), "utf8"));
const { moleculas } = ler("dados/moleculas.json");
const { geometrias } = ler("dados/geometrias.json");
const { questoes, topicos } = ler("dados/questoes.json");
const { elementos } = ler("dados/elementos.json");

let ok = 0, falhas = 0;
const t = (nome, cond, extra = "") => { if (cond) ok++; else { falhas++; console.log("✗ " + nome + (extra ? " — " + extra : "")); } };

/* 1. fórmula VSEPR de cada espécie confere com o material (Atkins & Jones, cap. 3) */
const ESPERADO = {
  co2: "AX₂", h2o: "AX₂E₂", nh3: "AX₃E", ch4: "AX₄", bf3: "AX₃", pf5: "AX₅", sf6: "AX₆", sf4: "AX₄E", xef4: "AX₄E₂",
  clf3: "AX₃E₂", so2: "AX₂E", so3: "AX₃", "no2-": "AX₂E", "no3-": "AX₃", "i3-": "AX₂E₃", o3: "AX₂E", "co3-2": "AX₃",
  becl2: "AX₂", pcl5: "AX₅", ch2o: "AX₃", "so3-2": "AX₃E", no2: "AX₂E", nf3: "AX₃E", if5: "AX₅E", "clo2-": "AX₂E₂",
  "if4+": "AX₄E", asf5: "AX₅", ccl4: "AX₄", chcl3: "AX₄", ch3cl: "AX₄", xef2: "AX₂E₃", n2o: "AX₂", cocl2: "AX₃", if3: "AX₃E₂", if7: "AX₇"
};
const FORMA = {
  co2: "linear", h2o: "angular", nh3: "piramidal_trigonal", ch4: "tetraedrica", bf3: "trigonal_plana", pf5: "bipiramidal_trigonal",
  sf6: "octaedrica", sf4: "gangorra", xef4: "quadrado_planar", clf3: "em_t", so2: "angular", so3: "trigonal_plana", "no2-": "angular",
  "no3-": "trigonal_plana", "i3-": "linear", o3: "angular", "co3-2": "trigonal_plana", if5: "piramidal_quadrada", if7: "bipiramidal_pentagonal",
  xef2: "linear", "so3-2": "piramidal_trigonal", no2: "angular"
};
for (const m of moleculas) {
  if (ESPERADO[m.id]) t(`AXE de ${m.id}`, m.axe === ESPERADO[m.id], `${m.axe} ≠ ${ESPERADO[m.id]}`);
  if (FORMA[m.id]) t(`forma de ${m.id}`, m.geo_molecular.id === FORMA[m.id], m.geo_molecular.id);
}
const lista = ["co2","h2o","nh3","ch4","bf3","pf5","sf6","sf4","xef4","clf3","so2","so3","no2-","no3-","i3-","o3","co3-2","c2h4"];
lista.forEach(id => t(`molécula obrigatória ${id} cadastrada`, moleculas.some(m => m.id === id)));

/* 2. geometria eletrônica ≠ molecular quando há pares isolados (requisito científico 1) */
for (const m of moleculas.filter(m => !m.multicentro)) {
  const temE = m.pares_isolados_central > 0 || m.eletron_desemparelhado;
  if (temE) t(`${m.id}: eletrônica e molecular são conceitos distintos`, m.geo_eletronica.id !== m.geo_molecular.id || m.geo_molecular.id === "linear", `${m.geo_eletronica.id}/${m.geo_molecular.id}`);
  else t(`${m.id}: sem pares isolados, eletrônica = molecular`, m.geo_eletronica.id === m.geo_molecular.id);
}

/* 3. pares isolados não são átomos (requisito 3) e domínios ≠ número de ligações (requisito 4) */
for (const m of moleculas) {
  const ligCentral = m.ligacoes.filter(l => l.a === m.centros[0].atomo || l.b === m.centros[0].atomo).length;
  t(`${m.id}: nº de átomos não inclui pares isolados`, m.n_atomos === m.atomos.length && m.atomos.every(a => a.el && a.el !== "E"));
  t(`${m.id}: pares ligantes = átomos ligados ao central`, m.centros[0].n === ligCentral);
  if (m.ligacoes.some(l => l.ordem > 1) && !m.multicentro)
    t(`${m.id}: ligação múltipla conta 1 região`, m.dominios === m.centros[0].n + m.centros[0].E + m.centros[0].radical);
}

/* 4. ângulos medidos nas coordenadas 3D batem com os valores experimentais de referência */
for (const m of moleculas.filter(m => !m.multicentro)) {
  const c = m.atomos[0].pos;
  const dirs = m.atomos.slice(1).map(a => v.sub(a.pos, c));
  const medidos = [];
  for (let i = 0; i < dirs.length; i++) for (let j = i + 1; j < dirs.length; j++) medidos.push(v.angulo(dirs[i], dirs[j]));
  for (const a of m.angulos) {
    if (a.experimental == null) continue;
    const perto = medidos.some(x => Math.abs(x - a.experimental) < 0.6);
    t(`${m.id}: ângulo ${a.rotulo} ≈ ${a.experimental}° no modelo 3D`, perto, "medidos: " + [...new Set(medidos.map(x => x.toFixed(1)))].join(", "));
    t(`${m.id}: ângulo ${a.rotulo} tem fonte`, !!a.fonte);
  }
  // pares isolados longe dos átomos (nenhum par sobre uma ligação)
  const pares = m.pares_isolados.filter(p => p.atomo === 0).map(p => p.dir);
  pares.forEach(p => t(`${m.id}: par isolado não coincide com ligação`, dirs.every(d => v.angulo(p, d) > 60)));
}
// eteno: ângulos em volta do C
{
  const m = moleculas.find(x => x.id === "c2h4");
  const [c1, c2] = [m.atomos[0].pos, m.atomos[1].pos];
  const hs = m.ligacoes.filter(l => l.a === 0 && m.atomos[l.b].el === "H").map(l => v.sub(m.atomos[l.b].pos, c1));
  t("eteno: H–C–H ≈ 117,4°", Math.abs(v.angulo(hs[0], hs[1]) - 117.4) < 0.6, v.angulo(hs[0], hs[1]).toFixed(1));
  t("eteno: H–C=C ≈ 121,3°", Math.abs(v.angulo(hs[0], v.sub(c2, c1)) - 121.3) < 0.6);
  t("eteno: molécula plana", m.atomos.every(a => Math.abs(a.pos[2]) < 1e-6));
}

/* 5. posição dos pares isolados (Fig. 3.4 e 3.6) */
{
  const sf4 = moleculas.find(m => m.id === "sf4");
  const par = sf4.pares_isolados.find(p => p.atomo === 0).dir;
  t("SF₄: par isolado no equador (nenhum ligante a 180°)", sf4.atomos.slice(1).every(a => v.angulo(par, a.pos) < 150));
  const xef4 = moleculas.find(m => m.id === "xef4");
  const [p1, p2] = xef4.pares_isolados.filter(p => p.atomo === 0).map(p => p.dir);
  t("XeF₄: pares isolados opostos (180°)", Math.abs(v.angulo(p1, p2) - 180) < 0.5);
  const i3 = moleculas.find(m => m.id === "i3-");
  t("I₃⁻: átomos a 180°", Math.abs(v.angulo(i3.atomos[1].pos, i3.atomos[2].pos) - 180) < 0.5);
  // regra das repulsões a 90°: equatorial (2) < axial (3)
  const { ligantes: L5 } = direcoesIdeais(5, 0);
  t("Fig. 3.4: par axial tem 3 vizinhos a 90°", contarRepulsoes90([[0, 1, 0]], L5.filter(d => Math.abs(d[1]) < 0.5)) === 3);
  t("Fig. 3.4: par equatorial tem 2 vizinhos a 90°", contarRepulsoes90([L5[0]], L5.filter(d => Math.abs(d[1]) > 0.5)) === 2);
}

/* 6. polaridade: regra da simetria (quimica.js) concorda com os dados das moléculas neutras */
for (const m of moleculas.filter(m => !m.multicentro && m.polaridade.polar !== null)) {
  const est = { central: m.atomos[0].el, ligantes: m.ligacoes.map(l => ({ el: m.atomos[l.b].el, ordem: l.ordem })),
                E: m.pares_isolados_central, radical: m.eletron_desemparelhado ? 1 : 0 };
  const p = polaridade(est);
  t(`polaridade de ${m.id}`, p.polar === m.polaridade.polar, `regra: ${p.polar}, dado: ${m.polaridade.polar}`);
  if (m.polaridade.dipolo_D === 0) t(`${m.id}: apolar ⇒ 0 D`, m.polaridade.polar === false);
}

/* 7. o Construtor aceita todas as espécies de um centro e calcula a carga certa */
for (const m of moleculas.filter(m => !m.multicentro)) {
  const est = { central: m.atomos[0].el, ligantes: m.ligacoes.map(l => ({ el: m.atomos[l.b].el, ordem: l.ordem })),
                E: m.pares_isolados_central, radical: m.eletron_desemparelhado ? 1 : 0 };
  const r = analisar(est);
  t(`construtor aceita ${m.id}`, r.ok, r.msgs.filter(x => x.nivel === "erro").map(x => x.texto).join(" | "));
  t(`construtor: carga de ${m.id}`, r.carga === m.carga, `${r.carga} ≠ ${m.carga}`);
  t(`construtor: forma de ${m.id}`, r.classificacao && r.classificacao.molecular.id === m.geo_molecular.id);
}
// regras didáticas
const erroDe = est => analisar(est).msgs.filter(m => m.nivel === "erro").length > 0;
t("construtor recusa H central", erroDe({ central: "H", ligantes: [{ el: "H", ordem: 1 }], E: 0 }));
t("construtor recusa C com 5 ligações (2º período)", erroDe({ central: "C", ligantes: Array(5).fill({ el: "H", ordem: 1 }), E: 0 }));
t("construtor recusa N com 5 ligações (NCl₅)", erroDe({ central: "N", ligantes: Array(5).fill({ el: "Cl", ordem: 1 }), E: 0 }));
t("construtor aceita PCl₅ (3º período)", !erroDe({ central: "P", ligantes: Array(5).fill({ el: "Cl", ordem: 1 }), E: 0 }));
t("construtor recusa F com ligação dupla", erroDe({ central: "C", ligantes: [{ el: "F", ordem: 2 }], E: 0 }));
t("construtor recusa metal de transição", erroDe({ central: "Fe", ligantes: [{ el: "Cl", ordem: 1 }], E: 0 }));
t("construtor recusa 8 regiões", erroDe({ central: "Xe", ligantes: Array(7).fill({ el: "F", ordem: 1 }), E: 1 }));
t("fórmula H₂O", formulaDe("O", ["H", "H"]) === "H₂O");
t("fórmula CHCl₃", formulaDe("C", ["H", "Cl", "Cl", "Cl"]) === "CHCl₃");
t("fórmula NO₃⁻", formulaDe("N", ["O", "O", "O"], -1) === "NO₃⁻");
t("chave independe da ordem", chaveEstrutura("S", ["F", "O"], 1) === chaveEstrutura("S", ["O", "F"], 1));

/* 8. todas as combinações AXₙEₘ do modelo são classificadas */
for (const k of Object.keys(FORMAS)) { const [n, E] = k.split(",").map(Number); t(`classifica ${k}`, classificar(n, E).ok); }

/* 9. animação de repulsão converge para os arranjos do VSEPR */
for (const [tipos, esperado, nome] of [[["L","L","L","L"], 109.47, "4 regiões → tetraedro"], [["L","L","L"], 120, "3 regiões → triângulo"], [["L","L"], 180, "2 regiões → linear"]]) {
  const s = simuladorRepulsao(tipos);
  for (let i = 0; i < 4000; i++) s.passo(0.03);
  const a = angulosRepresentativos(s.posicoes, 2);
  t(`simulação: ${nome}`, Math.abs(a[0].valor - esperado) < 1.5, a.map(x => x.valor.toFixed(1)).join(", "));
}
{ // pares isolados comprimem o ângulo entre ligantes (AX2E2)
  const s = simuladorRepulsao(["L", "L", "E", "E"]);
  for (let i = 0; i < 4000; i++) s.passo(0.03);
  const ang = v.angulo(s.posicoes[0], s.posicoes[1]);
  t("simulação: pares isolados fecham o ângulo L–A–L abaixo de 109,5°", ang < 109, ang.toFixed(1));
}

{ // a semente escolhida leva a animação ao arranjo do VSEPR (XeF2 linear, pares do XeF4 opostos, ClF3 em T)
  for (const [n, E, max, nome] of [[2, 3, 179, "AX2E3 linear"], [4, 2, 179, "AX4E2 quadrado planar"], [3, 2, 160, "AX3E2 em T"], [4, 1, 155, "AX4E gangorra"]]) {
    const tipos = [...Array(n).fill("L"), ...Array(E).fill("E")];
    let certas = 0;
    for (const base of [11, 222, 3333, 4444, 5555]) {
      const s = simuladorRepulsao(tipos, sementeVSEPR(tipos, base));
      for (let i = 0; i < 7500; i++) s.passo(0.03);
      const a = angulosRepresentativos(s.posicoes.filter((_, i) => tipos[i] === "L"), 2).map(x => x.valor);
      if (Math.max(...a) > max && (E !== 2 || n !== 4 || Math.min(...a) > 88)) certas++;
    }
    t(`animação: ${nome} em 5 de 5 partidas`, certas === 5, String(certas));
  }
}

/* 10. banco de questões */
const ids = new Set();
for (const q of questoes) {
  t(`questão ${q.id}: id único`, !ids.has(q.id)); ids.add(q.id);
  t(`questão ${q.id}: tópico válido`, !!topicos[q.topico]);
  t(`questão ${q.id}: explicação`, (q.explicacao || "").length > 20);
  t(`questão ${q.id}: nível`, Array.isArray(q.nivel) && q.nivel.every(n => ["medio", "superior"].includes(n)));
  if (q.tipo === "multipla") {
    t(`questão ${q.id}: 4 alternativas`, q.opcoes.length === 4 && q.correta >= 0 && q.correta < 4);
    t(`questão ${q.id}: alternativas distintas`, new Set(q.opcoes).size === q.opcoes.length);
  }
  if (q.tipo === "vf") t(`questão ${q.id}: gabarito booleano`, typeof q.correta === "boolean");
}
Object.keys(topicos).filter(k => k !== "modelo3d").forEach(k => t(`há questões do tópico ${k}`, questoes.some(q => q.topico === k)));
t("há questões estilo ENEM", questoes.filter(q => q.enem).length >= 6);

/* 11. biblioteca e tabela periódica */
t("12 geometrias na biblioteca", geometrias.length === 12);
["linear","angular","trigonal_plana","piramidal_trigonal","tetraedrica","gangorra","em_t","bipiramidal_trigonal","quadrado_planar","piramidal_quadrada","octaedrica","bipiramidal_pentagonal"]
  .forEach(id => t(`geometria ${id}`, geometrias.some(g => g.id === id)));
t("118 elementos", elementos.length === 118 && new Set(elementos.map(e => e.simbolo)).size === 118);
t("O no grupo 16, período 2", (e => e.grupo === 16 && e.periodo === 2)(elementos[7]));

/* 12. questões geradas a partir dos dados (Arena e salas) */
globalThis.location = { href: "http://localhost/geometriamolecular/" }; // util.js monta a URL da API
const { gerarQuestoes, montarQuiz } = await import("../js/arena.js");
const { molDeEstrutura, DESAFIOS_PADRAO, NOMES_FORMA } = await import("../js/construtor.js");
const Dq = { moleculas, geometrias, questoes, topicos };
for (const nivel of ["medio", "superior"]) {
  const gs = gerarQuestoes(Dq, nivel);
  t(`${nivel}: gera questões`, gs.length > (nivel === "medio" ? 80 : 200), String(gs.length));
  const idsG = new Set();
  for (const q of gs) {
    t(`${q.id}: id único`, !idsG.has(q.id)); idsG.add(q.id);
    t(`${q.id}: 3+ alternativas`, q.opcoes.length >= 3, JSON.stringify(q.opcoes));
    t(`${q.id}: alternativas distintas`, new Set(q.opcoes).size === q.opcoes.length, JSON.stringify(q.opcoes));
    t(`${q.id}: gabarito válido`, q.correta >= 0 && q.correta < q.opcoes.length);
    t(`${q.id}: tópico conhecido`, q.topico in topicos);
    const m = moleculas.find(x => x.id === q.molecula);
    if (q.id.startsWith("g:mol:") || q.id.startsWith("g:3d:")) t(`${q.id}: gabarito = forma dos dados`, q.opcoes[q.correta] === m.geo_molecular.nome);
    if (q.id.startsWith("g:ele:")) t(`${q.id}: gabarito = geometria eletrônica`, q.opcoes[q.correta] === m.geo_eletronica.nome);
    if (q.id.startsWith("g:par:")) t(`${q.id}: pares isolados`, +q.opcoes[q.correta] === m.centros[0].E);
    if (q.id.startsWith("g:reg:")) t(`${q.id}: regiões`, +q.opcoes[q.correta] === m.dominios);
    if (q.id.startsWith("g:axe:")) t(`${q.id}: AXE`, q.opcoes[q.correta] === m.axe, q.opcoes[q.correta] + " × " + m.axe);
    if (q.id.startsWith("g:pol:")) t(`${q.id}: polaridade`, (q.correta === 0) === m.polaridade.polar);
    // a geometria eletrônica nunca é oferecida como molecular correta (e vice-versa) quando são diferentes
    if (q.id.startsWith("g:mol:") && m.geo_eletronica && m.geo_eletronica.nome !== m.geo_molecular.nome) t(`${q.id}: distrator eletrônico explicado`, q.por_opcao[q.opcoes.indexOf(m.geo_eletronica.nome)]?.length > 10);
  }
  const quiz = montarQuiz(Dq, nivel, { n: 15 });
  t(`${nivel}: quiz com 15 questões`, quiz.length === 15);
  t(`${nivel}: embaralhamento preserva o gabarito`, quiz.every(q => q.correta >= 0 && q.correta < q.opcoes.length));
}
// estruturas do construtor → modelo 3D coerente
for (const [est, forma] of [[{ central: "S", ligantes: Array(4).fill({ el: "F", ordem: 1 }), E: 1 }, "gangorra"], [{ central: "Xe", ligantes: Array(4).fill({ el: "F", ordem: 1 }), E: 2 }, "quadrado_planar"],
                             [{ central: "C", ligantes: [{ el: "O", ordem: 2 }, { el: "O", ordem: 2 }], E: 0 }, "linear"]]) {
  const an = analisar(est), m = molDeEstrutura(est, an);
  t(`construtor ${an.formula}: forma ${forma}`, an.ok && an.classificacao.molecular.id === forma);
  t(`construtor ${an.formula}: átomos e pares no 3D`, m.atomos.length === est.ligantes.length + 1 && m.pares_isolados.filter(p => p.atomo === 0).length === est.E);
}
// poliedros: o casco guarda só os cantos de cada face (o central no meio de uma face plana fica de fora)
for (const [id, tipo, V, A, F] of [["xef4", "m", 4, 4, 1], ["bf3", "m", 3, 3, 1], ["ch2o", "m", 3, 3, 1], ["ch4", "m", 4, 6, 4], ["if5", "e", 6, 12, 8], ["h2o", "e", 4, 6, 4], ["pcl5", "m", 5, 9, 6]]) {
  const m = moleculas.find(x => x.id === id), c = m.atomos.findIndex(a => a.central), C = m.atomos[c].pos;
  const viz = m.ligacoes.flatMap(l => l.a === c ? [l.b] : l.b === c ? [l.a] : []).map(k => m.atomos[k].pos);
  const media = viz.reduce((s2, p) => s2 + v.len(v.sub(p, C)), 0) / viz.length;
  const P = tipo === "e" ? [...viz, ...(m.pares_isolados || []).filter(p => p.atomo === c).map(p => v.add(C, v.mul(v.norm(p.dir), media)))] : [...viz, C];
  const q = casco(P), nV = new Set(q.faces.flat()).size;
  t(`casco ${id} (${tipo === "e" ? "eletrônico" : "molecular"}): V=${V} A=${A} F=${F}`, nV === V && q.arestas.length === A && q.faces.length === F);
}
DESAFIOS_PADRAO.forEach(d => t(`desafio ${d.geometria}: forma existe`, !!NOMES_FORMA[d.geometria]));

// dia do jogo no fuso do aparelho: 22h30 de 25/12 ainda é 25/12 (antes virava às 21h no Brasil)
const { dataLocal } = await import("../js/util.js");
const { sequencia, G } = await import("../js/gamificacao.js");
t("dia local: 22h30 continua no mesmo dia", dataLocal(new Date(2026, 11, 25, 22, 30)) === "2026-12-25");
t("dia local: 00h10 já é o dia seguinte", dataLocal(new Date(2026, 11, 26, 0, 10)) === "2026-12-26");
const diaMenos = n => { const d = new Date(); d.setDate(d.getDate() - n); return dataLocal(d); };
t("sequência: hoje, ontem e anteontem = 3", sequencia([diaMenos(2), diaMenos(1), diaMenos(0)]) === 3);
t("sequência: hoje ainda sem estudo conta a partir de ontem", sequencia([diaMenos(3), diaMenos(2), diaMenos(1)]) === 3);
t("sequência: um dia de folga zera a contagem", sequencia([diaMenos(4), diaMenos(3), diaMenos(1), diaMenos(0)]) === 2);
{ const m = G.missoesHoje(); t("missões do dia: 3 diferentes", m.length === 3 && new Set(m.map(x => x.id)).size === 3); }

console.log(`\n${ok} testes passaram, ${falhas} falharam.`);
process.exit(falhas ? 1 : 0);
