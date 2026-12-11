/* =========================================================
   Farm Atômico · gera dados/questoes.json a partir do HTML original
   Uso:  node scripts/gerar-banco.mjs
   ---------------------------------------------------------
   1. Lê o array "questions" de originais/FarmAtomico.HTML (texto preservado).
   2. Registra os problemas estruturais (vírgula dupla, duplicatas, alternativas repetidas).
   3. Aplica só as correções listadas em scripts/banco-spec.mjs, cada uma com justificativa.
   ========================================================= */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";
import { SPEC, EIXOS, DIFICULDADES, MIDIAS, AURA_ORIGINAL } from "./banco-spec.mjs";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(join(RAIZ, "originais/FarmAtomico.HTML"), "utf8");

/* ---------- 1. extrai o array original ---------- */
const ini = html.indexOf("const questions = [");
const fim = html.indexOf("];", ini);
if (ini < 0 || fim < 0) throw new Error("Array 'questions' não encontrado no HTML original.");
const fonteArray = html.slice(ini + "const questions = ".length, fim + 1);
const bruto = vm.runInNewContext("(" + fonteArray + ")", {});
const levelsSrc = html.slice(html.indexOf("const auraLevels = ["), html.indexOf("];", html.indexOf("const auraLevels = [")) + 2);
const auraHtml = vm.runInNewContext("(" + levelsSrc.slice(levelsSrc.indexOf("[")).replace(/;$/, "") + ")", {});
if (JSON.stringify(auraHtml) !== JSON.stringify(AURA_ORIGINAL)) throw new Error("A escala de Aura do HTML mudou: revise AURA_ORIGINAL.");

const buracos = [];
const objetos = [];
for (let i = 0; i < bruto.length; i++) {
  if (!(i in bruto) || bruto[i] === undefined) { buracos.push(i + 1); continue; }
  objetos.push({ pos: i + 1, ...bruto[i] });
}

/* ---------- 2. monta o banco ---------- */
const MIDIA_ORIG = { "P38.potassio.GIF": "potassio", "P1.testedechama.GIF": "chama", "P5.testedechama.GIF": "chama", "P15.testedechama.GIF": "chama",
  "P2.pudimcompassas.JPG": "pudim", "P4.pudimcompassas.JPG": "pudim", "P6.fogosdeartificio.GIF": "fogos", "P7.laminadeouro.GIF": "lamina",
  "P9.bala.PNG": "balas", "P10.eugeneiaelolita.JPG": "tirinha", "P13.ouro.PNG": "folhaOuro", "P16.cores.PNG": "cores", "P40.raioscatodicos.GIF": "catodicos" };

const questoes = [];
const avisos = [];
objetos.forEach((o, k) => {
  const n = k + 1;               // posição entre os objetos (ignora o buraco)
  const s = SPEC[n];
  if (!s) throw new Error(`Sem especificação para o objeto ${n}: ${o.q.slice(0, 60)}`);
  if (s.merge) {
    const alvo = objetos[s.merge - 1];
    const igual = alvo.q === o.q && alvo.c === o.c && JSON.stringify(alvo.a) === JSON.stringify(o.a) && alvo.img === o.img;
    if (!igual) throw new Error(`Objeto ${n} marcado como duplicata do ${s.merge}, mas os dois são diferentes.`);
    const q = questoes.find(x => x._obj === s.merge);
    q.original.posicoes.push(o.pos);
    return;
  }
  const alternativas = [...o.a];
  Object.entries(s.corrige?.alternativas || {}).forEach(([i, txt]) => { alternativas[+i] = txt; });
  const correta = s.corrige && "correta" in s.corrige ? s.corrige.correta : o.c;

  // problemas detectados automaticamente (precisam estar justificados na especificação)
  const repetidas = o.a.filter((x, i) => o.a.indexOf(x) !== i);
  if (repetidas.length && !(s.auditoria || []).some(a => a.tipo === "alternativa_repetida")) avisos.push(`${s.id}: alternativas repetidas sem nota de auditoria`);
  if (new Set(alternativas).size !== alternativas.length) throw new Error(`${s.id}: ainda há alternativas repetidas depois da correção.`);
  const midiaOrig = o.img ? MIDIA_ORIG[o.img] : null;
  if (o.img && !midiaOrig) throw new Error(`${s.id}: imagem original sem correspondência: ${o.img}`);
  const midia = s.midia || midiaOrig || null;
  if (midiaOrig && s.midia && s.midia !== midiaOrig) throw new Error(`${s.id}: mídia diferente da original (${o.img}).`);
  if (s.porque.length !== alternativas.length) throw new Error(`${s.id}: 'porque' precisa de ${alternativas.length} itens.`);
  if (s.porque[correta] !== null) throw new Error(`${s.id}: o 'porque' da alternativa correta deve ser null (vai a explicação).`);
  if (s.porque.some((p, i) => i !== correta && !p)) throw new Error(`${s.id}: falta explicação para uma alternativa errada.`);

  questoes.push({
    _obj: n,
    id: s.id, modulo: "m01", eixo: s.eixo, eixos_relacionados: s.rel || [], dificuldade: s.dif,
    enunciado: o.q.trim(), contexto: s.corrige?.contexto || "",
    alternativas, correta,
    midia: midia ? { id: midia, ...MIDIAS[midia] } : null,
    explicacao: s.explicacao, porque: s.porque, curiosidade: s.curiosidade || "",
    variante_de: s.varianteDe || null, fonte: s.fonte || "", revisar: !!s.revisar,
    auditoria: s.auditoria || [],
    original: { posicoes: [o.pos], imagem: o.img || null, correta: o.c, alternativas: JSON.stringify(o.a) === JSON.stringify(alternativas) ? undefined : o.a }
  });
});
questoes.forEach(q => delete q._obj);

/* ---------- 3. confere eixos e escala ---------- */
const idsEixo = new Set(EIXOS.map(e => e.id));
questoes.forEach(q => {
  if (!idsEixo.has(q.eixo)) throw new Error(`${q.id}: eixo desconhecido ${q.eixo}`);
  q.eixos_relacionados.forEach(e => { if (!idsEixo.has(e)) throw new Error(`${q.id}: eixo relacionado desconhecido ${e}`); });
});
if (questoes.length !== AURA_ORIGINAL.length) avisos.push(`O banco tem ${questoes.length} questões e a escala de Aura, ${AURA_ORIGINAL.length} degraus.`);

const resumo = {
  objetos_no_array: objetos.length,
  posicoes_vazias: buracos,
  questoes_unicas: questoes.length,
  duplicatas_exatas: questoes.filter(q => q.original.posicoes.length > 1).map(q => ({ id: q.id, posicoes: q.original.posicoes })),
  variantes: questoes.filter(q => q.variante_de).map(q => ({ id: q.id, de: q.variante_de })),
  gabaritos_alterados: questoes.filter(q => q.correta !== q.original.correta).map(q => ({ id: q.id, de: "ABCDE"[q.original.correta], para: "ABCDE"[q.correta] })),
  alternativas_alteradas: questoes.filter(q => q.original.alternativas).map(q => q.id),
  para_revisao_do_professor: questoes.filter(q => q.revisar || q.auditoria.some(a => a.tipo === "texto_apoio")).map(q => q.id)
};

const saida = {
  versao: "2026-12-10",
  gerado_por: "scripts/gerar-banco.mjs a partir de originais/FarmAtomico.HTML",
  modulos: [{ id: "m01", nome: "Módulo 01 — A Evolução dos Modelos Atômicos", ativo: true }],
  eixos: EIXOS, dificuldades: DIFICULDADES, aura_degraus: AURA_ORIGINAL,
  resumo_auditoria: resumo,
  questoes
};
writeFileSync(join(RAIZ, "dados/questoes.json"), JSON.stringify(saida, null, 1) + "\n");
console.log(`dados/questoes.json: ${questoes.length} questões em ${EIXOS.length} eixos.`);
console.log(JSON.stringify(resumo, null, 1));
if (avisos.length) { console.log("AVISOS:\n- " + avisos.join("\n- ")); process.exitCode = 1; }
