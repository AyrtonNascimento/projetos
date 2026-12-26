// Aura Orgânica · testes do "Treino sem internet"
// Uso (da pasta projetos):  node auraorganica/testes/treino.test.mjs
//   com PHP=caminho/do/php.exe também confere se dados/treino.json está igual ao banco do servidor.
import { readFileSync, writeFileSync, existsSync, mkdtempSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import vm from "node:vm";

const PASTA = join(dirname(fileURLToPath(import.meta.url)), "..");
let certos = 0, falhas = 0;
const ok = (cond, nome) => { if (cond) certos++; else { falhas++; console.log("✗ " + nome); } };

const treino = JSON.parse(readFileSync(join(PASTA, "dados", "treino.json"), "utf8"));
const Q = treino.questoes;
ok(Q.length === 40, "o treino tem as 40 questões do banco");
Q.forEach((q, i) => {
  ok(q.id === i, `questão ${i}: id na ordem`);
  ok(Number.isInteger(q.c) && q.c >= 0 && q.c < q.a.length, `questão ${i}: gabarito dentro das alternativas`);
  ok(typeof q.res === "string" && q.res.length > 20, `questão ${i}: tem resolução`);
  ok(q.nivel === (i < 10 ? "Iniciante" : i < 20 ? "Intermediário" : i < 30 ? "Avançado" : "Mestre"), `questão ${i}: nível pela posição`);
});

// imagens e moléculas existem e estão na lista do sw.js
const ctx = { self: { location: { href: "http://site/auraorganica/sw.js?v=1" }, addEventListener() {} }, URL, Response: class {}, console };
const lista = new Set(vm.runInNewContext(readFileSync(join(PASTA, "sw.js"), "utf8") + "\n;ARQUIVOS", ctx));
const indice = JSON.parse(readFileSync(join(PASTA, "mol", "indice.json"), "utf8"));
for (const img of new Set(Q.map(q => q.img).filter(Boolean))) {
  ok(existsSync(join(PASTA, img)), `imagem ${img} existe`);
  ok(lista.has(img), `imagem ${img} está guardada pelo sw.js`);
}
for (const cid of new Set(Q.flatMap(q => q.mol_todas.map(m => m.cid)))) {
  ok(indice[cid] === "3d" || indice[cid] === "2d", `molécula ${cid} está em mol/indice.json`);
  ok(existsSync(join(PASTA, "mol", cid + ".sdf")), `molécula ${cid}: mol/${cid}.sdf existe`);
  ok(lista.has(`mol/${cid}.sdf`), `molécula ${cid} está guardada pelo sw.js`);
  ok(Q.every(q => q.mol.every(m => q.mol_todas.some(t => t.cid === m.cid))), "as moléculas de antes também aparecem depois");
}
for (const f of ["dados/treino.json", "lib/3Dmol-2.5.5-min.js", "mol/indice.json", "js/offline.js"]) ok(lista.has(f), `${f} está guardado pelo sw.js`);
ok(existsSync(join(PASTA, "lib", "LICENSE-3Dmol.txt")), "licença do 3Dmol junto da cópia");

// o mesmo banco do servidor (precisa do PHP)
if (process.env.PHP) {
  const tmp = mkdtempSync(join(tmpdir(), "aura-"));
  const gerador = readFileSync(join(PASTA, "scripts", "gerar-treino.php"), "utf8")
    .replace("__DIR__ . '/../../api/_aura_questoes.php'", JSON.stringify(join(PASTA, "..", "api", "_aura_questoes.php").replace(/\\/g, "/")))
    .replace("__DIR__ . '/../dados/treino.json'", JSON.stringify(join(tmp, "treino.json").replace(/\\/g, "/")));
  const arq = join(tmp, "gerar.php");
  writeFileSync(arq, gerador);
  execFileSync(process.env.PHP, [arq]);
  ok(readFileSync(join(tmp, "treino.json"), "utf8") === readFileSync(join(PASTA, "dados", "treino.json"), "utf8"),
     "dados/treino.json está igual ao banco do servidor (rode: php auraorganica/scripts/gerar-treino.php)");
} else console.log("ℹ️ PHP não informado: a comparação com o banco do servidor foi pulada (defina PHP=caminho do php.exe).");

// o motor local, tirado da página, num treino de verdade
const html = readFileSync(join(PASTA, "index.html"), "utf8");
const ini = html.indexOf("const semRede = () =>"), fim = html.indexOf('return nao("Esta ação precisa de internet.");');
ok(ini > 0 && fim > ini, "o motor local está na página");
const codigo = html.slice(ini, html.indexOf("}", fim) + 1);
const sandbox = { navigator: { onLine: false }, fetch: async () => ({ ok: true, json: async () => treino }), Math, console };
vm.runInNewContext(codigo + "\n;globalThis.treinoLocal = treinoLocal; globalThis.sortearLocal = sortearLocal;", sandbox);
const T = sandbox.treinoLocal;
for (const n of [10, 20, 40]) {
  const o = sandbox.sortearLocal(n, 40);
  ok(o.length === n && new Set(o).size === n, `sorteio de ${n}: sem repetir`);
  ok(o.every((x, i) => i === 0 || x > o[i - 1]), `sorteio de ${n}: em ordem de dificuldade`);
  ok([0, 1, 2, 3].every(nv => o.filter(x => Math.floor(x / 10) === nv).length >= Math.floor(n / 4)), `sorteio de ${n}: espalhado pelos 4 níveis`);
}
let r = await T("solo_iniciar", { qtd: 10, modo: "dupla" });
ok(r.ok && r.j.local && r.j.questoes.length === 10 && r.j.parceiro === null, "iniciar: 10 questões, individual, marcado como local");
ok(r.j.questoes.every(q => !("c" in q) && !("res" in q)), "iniciar: a questão vai para a tela sem o gabarito e sem a resolução");
const ordem = r.j.questoes.map(q => q.id);
r = await T("solo_responder", { pos: 1, escolha: 0 });
ok(!r.ok && /fora de ordem/.test(r.msg), "responder fora de ordem é recusado");
r = await T("solo_ajuda", { pos: 0 });
const q0 = Q[ordem[0]];
ok(r.ok && r.j.eliminadas.length === 2 && !r.j.eliminadas.includes(q0.c), "ajuda: elimina 2 alternativas erradas");
r = await T("solo_ajuda", { pos: 0 });
ok(!r.ok, "ajuda: só uma por treino");
r = await T("solo_responder", { pos: 0, escolha: q0.c });
ok(r.ok && r.j.acertou && r.j.correta === q0.c && r.j.pontos === q0.pontos && r.j.resolucao === q0.res, "responder certo: acerta, mostra a resolução");
const q1 = Q[ordem[1]], errada = q1.c === 0 ? 1 : 0;
r = await T("solo_responder", { pos: 1, escolha: errada });
ok(r.ok && !r.j.acertou && r.j.pontos === 0 && r.j.correta === q1.c, "responder errado: zero pontos e mostra a certa");
for (let p = 2; p < 5; p++) { r = await T("solo_pular", { pos: p }); ok(r.ok, `pular ${p - 1}º`); }
r = await T("solo_pular", { pos: 5 });
ok(!r.ok && /3 pulos/.test(r.msg), "pular: no máximo 3");
r = await T("solo_infracao", { tipo: "print" });
ok(r.ok && r.j.alertas === 1 && r.j.perdeu === 0, "1º alerta de tela: só aviso");
r = await T("solo_infracao", { tipo: "saiu" });
ok(r.ok && r.j.perdeu === Math.round(Q[ordem[5]].pontos / 2), "2º alerta: perde metade do valor da questão");
for (let p = 5; p < 10; p++) r = await T("solo_responder", { pos: p, escolha: 0 });
ok(r.ok && r.j.fim, "a 10ª resposta encerra o treino");

console.log(falhas ? `✗ Treino sem internet: ${certos} certos, ${falhas} com falha.` : `✓ Treino sem internet: ${certos} testes certos.`);
process.exit(falhas ? 1 : 0);
