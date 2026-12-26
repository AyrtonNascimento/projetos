/* =========================================================
   Farm Atômico · testes automáticos. Rode antes de publicar:
     node FarmAtomico/testes/testar.mjs
   Confere o banco de questões (e se o gerador o recria igual), o Laboratório da Aura, a Jornada 3D,
   as moléculas, as etapas do caderno do professor e os carimbos de versão (?v=).
   Termina com código 1 se algum teste falhar.
   ========================================================= */
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), ".."), JS = join(RAIZ, "js");
const ler = f => readFileSync(join(RAIZ, f), "utf8");
const json = f => JSON.parse(ler(f));
const existe = f => existsSync(join(RAIZ, f));

let ok = 0, falhas = 0;
function teste(nome, cond, detalhe = "") {
  if (cond) ok++; else { falhas++; console.log(`✗ ${nome}${detalhe ? ` — ${detalhe}` : ""}`); }
}

/* ---------- banco de questões ---------- */
const B = json("dados/questoes.json"), Q = B.questoes;
const EIXOS = B.eixos.map(e => e.id);
teste("banco: 12 eixos, sem repetição", EIXOS.length === 12 && new Set(EIXOS).size === 12);
teste("banco: ids das questões sem repetição", new Set(Q.map(q => q.id)).size === Q.length, `${Q.length} questões`);
teste("banco: a escada de Aura do Farm tem 40 degraus crescentes", B.aura_degraus.length === 40 && B.aura_degraus.every((v, i, a) => !i || v > a[i - 1]));
for (const q of Q) {
  const n = q.alternativas.length;
  teste(`${q.id}: eixo válido`, EIXOS.includes(q.eixo), q.eixo);
  teste(`${q.id}: dificuldade de 1 a 4`, q.dificuldade >= 1 && q.dificuldade <= B.dificuldades.length);
  teste(`${q.id}: 2 ou mais alternativas e a correta existe`, n >= 2 && Number.isInteger(q.correta) && q.correta >= 0 && q.correta < n);
  teste(`${q.id}: tem explicação`, !!String(q.explicacao || "").trim());
  teste(`${q.id}: explica cada alternativa errada`, Array.isArray(q.porque) && q.porque.length === n &&
    q.porque.every((p, i) => i === q.correta || !!String(p || "").trim()));
  if (q.midia) {
    teste(`${q.id}: o arquivo da mídia existe`, !q.midia.src || existe(q.midia.src), q.midia.src);
    teste(`${q.id}: a capa do vídeo existe`, !q.midia.poster || existe(q.midia.poster), q.midia.poster);
    teste(`${q.id}: a mídia tem texto alternativo`, !!String(q.midia.alt || q.midia.legenda || q.midia.descricao || "").trim());
  }
}
for (const e of EIXOS) teste(`eixo ${e}: tem pelo menos 1 questão`, Q.some(q => q.eixo === e));

// o gerador recria o banco publicado, sem diferença (ele grava em dados/questoes.json: o original volta no fim)
const original = ler("dados/questoes.json");
try {
  execFileSync(process.execPath, [join(RAIZ, "scripts", "gerar-banco.mjs")], { stdio: "pipe" });
  teste("gerador: recria dados/questoes.json igual ao publicado", ler("dados/questoes.json") === original);
} catch (e) { teste("gerador: roda sem erro", false, String(e.message).slice(0, 160)); }
finally { writeFileSync(join(RAIZ, "dados/questoes.json"), original); }

/* ---------- Laboratório da Aura ---------- */
const L = json("dados/laboratorio.json").eixos;
const ANIM = (ler("js/anim.js").match(/export const ANIM = \{([^}]*)\}/) || [, ""])[1].split(",").map(s => s.trim()).filter(Boolean);
const MIDIAS = new Set(Q.filter(q => q.midia).map(q => q.midia.id));
teste("laboratório: uma página para cada um dos 12 eixos", EIXOS.every(e => L[e]) && Object.keys(L).length === 12);
for (const [e, c] of Object.entries(L)) {
  teste(`laboratório ${e}: a animação existe`, ANIM.includes(c.anim), c.anim);
  // as mídias do Laboratório vêm das questões: um id sem questão some da página sem aviso
  for (const m of c.midias || []) teste(`laboratório ${e}: a mídia "${m}" existe nas questões`, MIDIAS.has(m));
  teste(`laboratório ${e}: tem resumo e conceitos`, Array.isArray(c.resumo) && c.resumo.length > 0 && Array.isArray(c.conceitos) && c.conceitos.length > 0);
}

/* ---------- Jornada 3D ---------- */
const J = json("dados/jornada.json").modelos;
const cenas = ler("js/cenas.js");
const bloco = (ini, fim) => cenas.slice(cenas.indexOf(ini), cenas.indexOf(fim, cenas.indexOf(ini)));
const chaves = txt => [...txt.matchAll(/^ {2}([a-z]+)\(/gm)].map(m => m[1]);
const MODELOS = chaves(bloco("export const MODELOS", "export const EXPERIMENTOS"));
const EXPER = chaves(bloco("export const EXPERIMENTOS", "export const MOLECULAS"));
teste("jornada: 7 paradas, sem repetição", J.length === 7 && new Set(J.map(m => m.id)).size === 7);
for (const m of J) {
  teste(`jornada ${m.id}: o modelo 3D existe`, MODELOS.includes(m.id));
  teste(`jornada ${m.id}: o experimento existe`, EXPER.includes(m.experimento && m.experimento.cena), m.experimento && m.experimento.cena);
  teste(`jornada ${m.id}: os eixos são válidos`, (m.eixos || []).length > 0 && m.eixos.every(e => EIXOS.includes(e)));
  teste(`jornada ${m.id}: tem fala, desafio e curiosidade`, !!m.fala && !!m.desafio && !!m.curiosidade);
  for (const c of m.cientistas || []) teste(`jornada ${m.id}: o retrato de ${c.nome} existe e tem crédito`, existe(c.foto) && !!c.credito, c.foto);
  const p = m.pergunta || {};
  teste(`jornada ${m.id}: a pergunta relâmpago tem a certa e a explicação`, Array.isArray(p.alts) && p.certa >= 0 && p.certa < p.alts.length && !!p.exp);
}

/* ---------- Moléculas 3D: o ângulo da ficha bate com as posições ---------- */
const MOL = Function(`return ${bloco("export const MOLECULAS", "export function construirMolecula").replace("export const MOLECULAS =", "").trim().replace(/;$/, "")}`)();
teste("moléculas: 7 itens", MOL.length === 7);
for (const m of MOL) {
  if (m.cristal || m.at.length < 3) continue;
  // ângulo no primeiro átomo, entre os dois primeiros vizinhos ligados a ele
  const viz = m.lig.filter(l => l[0] === 0 || l[1] === 0).map(l => l[0] === 0 ? l[1] : l[0]);
  const c = m.at[0], v = k => [m.at[k][1] - c[1], m.at[k][2] - c[2], m.at[k][3] - c[3]], t = a => Math.hypot(...a);
  const a = v(viz[0]), b = v(viz[1]), ang = Math.acos((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (t(a) * t(b))) * 180 / Math.PI;
  const ficha = parseFloat(String(m.ang).replace("≈", "").replace(",", "."));
  teste(`molécula ${m.id}: ângulo calculado (${ang.toFixed(1)}°) perto do da ficha (${m.ang})`, Math.abs(ang - ficha) <= 2.5);
  teste(`molécula ${m.id}: ligações entre 0,9 e 1,6 Å`, m.lig.every(([i, j]) => { const d = t([0, 1, 2].map(k => m.at[j][k + 1] - m.at[i][k + 1])); return d > 0.9 && d < 1.6; }));
}

/* ---------- caderno do professor ---------- */
const editar = ler("editar.html");
const etapas = [...editar.matchAll(/\{ n: (\d), [^\n]*?arquivo: "([^"?]+)/g)].map(m => [+m[1], m[2]]);
teste("caderno: as 8 etapas estão publicadas", etapas.length === 8, `${etapas.length} com arquivo`);
for (const [n, f] of etapas) {
  const h = existe(f) ? ler(f) : "";
  teste(`etapa ${n}: o arquivo existe`, !!h, f);
  teste(`etapa ${n}: tem as 9 partes`, ["abertura", "ideia", "mao", "plataforma", "erros", "teste", "check", "formacao", "glossario"].every(p => h.includes(`id="e${n}-${p}"`)));
  teste(`etapa ${n}: 3 exemplos e 4 perguntas`, (h.match(/class="pf-play"/g) || []).length === 3 && (h.match(/class="pf-quiz"/g) || []).length === 4);
  teste(`etapa ${n}: lista "Eu consigo" própria`, h.includes(`data-id="farm-e${n}"`));
}

/* ---------- carimbos de versão ---------- */
const app = ler("js/app.js"), V = (app.match(/const V = "([^"]+)"/) || [])[1];
teste("versão: index.html chama o app.js com o carimbo de js/app.js", ler("index.html").includes(`js/app.js?v=${V}`), V);
for (const f of readdirSync(JS).filter(f => f.endsWith(".js")))
  for (const [, alvo] of ler("js/" + f).matchAll(/from "\.\/([a-z0-9-]+\.js)\?v=/g)) teste(`${f}: importa ${alvo}, que existe`, existsSync(join(JS, alvo)));

console.log(`\n${falhas ? "✗" : "✓"} ${ok} conferências passaram${falhas ? `, ${falhas} falharam` : ""}.`);
process.exit(falhas ? 1 : 0);
