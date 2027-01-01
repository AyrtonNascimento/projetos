/* OxiNomes · as regras do servidor (PHP) contra as do navegador (JS): as mesmas partidas, o mesmo sorteio, comparação a cada lance.
   Uso: node scripts/testes-servidor.mjs caminho/do/php.exe [partidas]. Precisa do PHP no computador; não usa banco. */
import { spawnSync } from "node:child_process"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { fileURLToPath } from "node:url"; import assert from "node:assert/strict";
import * as M from "../js/motor.js"; import { carta, FUNCOES7 } from "../js/cartas.js";
const [, , PHP, QUANTAS = "300"] = process.argv; if (!PHP) { console.error("Informe o caminho do php.exe."); process.exit(1); }
const API = fileURLToPath(new URL("../../api/", import.meta.url)).replaceAll("\\", "/"), D = fs.mkdtempSync(path.join(os.tmpdir(), "oxc-")).replaceAll("\\", "/");
let s = 12345; const mb = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const retrato = j => ({ maos: j.maos, monte: j.monte, descarte: j.descarte, cor: j.cor, vez: j.vez, sentido: j.sentido, pend: j.pend, pendTipo: j.pendTipo, comprou: j.comprou, gritou: j.gritou, fim: j.fim, jogadas: j.jogadas }), F = Object.keys(FUNCOES7), P = [];
for (let k = 0; k < +QUANTAS; k++) {
  const N = 2 + k % 8, c = { n: N, mao: N > 7 ? 7 : 5 + k % 4, funcoes: k % 5 ? F : F.slice(0, 2 + k % 3), criterio: k % 3 ? "cor-ou-funcao" : "so-funcao", acumula: k % 2 === 1, zero: k % 7 !== 0, sete: false, multa: k % 3, tapa: ["69", "9", "nao"][k % 3], tapaMulta: 1 + k % 3, mais4: true };
  const R = Array.from({ length: 6000 }, mb); let i = 0; const j = M.nova(c, () => R[i++]), L = [], E = [retrato(structuredClone({ ...j, r: 0 }))], faz = (op, ...a) => { const dado = { nova: 0, jogar: () => M.jogar(j, a[0], { ...(a[1] ? { cor: a[1] } : {}), ...(a[2] !== null && a[2] !== undefined ? { troca: a[2] } : {}) }), comprar: () => M.comprar(j), passar: () => M.passar(j), gritar: () => M.gritar(j, a[0]), flagrar: () => M.flagrar(j, a[0]), tapa: () => M.tapa(j, a[0]) }[op](); L.push([op, ...a]); E.push(retrato(structuredClone({ ...j, r: 0 }))); return dado; };
  let g = 0; while (!j.fim && g++ < 400) { const q = j.vez, mao = j.maos[q]; if (mb() < 0.5 && mao.length <= 2) faz("gritar", q); const e = Math.floor(mb() * N); if (mb() < 0.4) faz("flagrar", e);
    if (mb() < 0.15) { faz("jogar", mao[Math.floor(mb() * mao.length)], null, null); if (j.fim) break; continue; } /* às vezes uma carta que não entra, ou preta sem cor */
    const ok = M.possiveis(j); if (ok.length) { const id = ok[Math.floor(mb() * ok.length)], x = carta(id), ev = faz("jogar", id, ["coringa", "mais4"].includes(x.tipo) ? ["vm", "vd", "am", "az"][Math.floor(mb() * 4)] : null, x.tipo === "num" && x.valor === 0 && mb() < 0.7 ? Math.floor(mb() * N) : null); if (ev?.fez === "tapa") faz("tapa", Math.floor(mb() * N)); } else if (j.comprou) faz("passar"); else faz("comprar"); }
  P.push({ c, R: R.slice(0, i + 5), L, E });
}
fs.writeFileSync(D + "/p.json", JSON.stringify(P.map(({ c, R, L }) => ({ c, R, L }))));
fs.writeFileSync(D + "/t.php", `<?php require '${API}_oxinomes_cartas.php'; require '${API}_oxicartas_motor.php';
$S = []; foreach (json_decode(file_get_contents('${D}/p.json'), true) as $p) { $i = 0; $GLOBALS['oc_sorte'] = function () use (&$i, $p) { return $p['R'][$i++]; };
  $j = ocNova($p['c']); $E = []; $f = function () use (&$j, &$E) { $E[] = array_intersect_key($j, array_flip(['maos','monte','descarte','cor','vez','sentido','pend','pendTipo','comprou','gritou','fim','jogadas'])); }; $f();
  foreach ($p['L'] as $l) { switch ($l[0]) { case 'jogar': ocJogar($j, $l[1], $l[2] ?? null, $l[3] ?? null); break; case 'comprar': ocComprar($j); break; case 'passar': ocPassar($j); break; case 'gritar': ocGritar($j, $l[1]); break; case 'flagrar': ocFlagrar($j, $l[1]); break; case 'tapa': ocTapa($j, $l[1]); break; } $f(); }
  $S[] = $E; }
unset($GLOBALS['oc_sorte']); $auto = 0; for ($k = 0; $k < 200; $k++) { $j = ocNova($S ? json_decode(file_get_contents('${D}/p.json'), true)[$k % 8]['c'] : []); $t = count(array_merge(...$j['maos'])) + count($j['monte']) + 1; for ($g = 0; !$j['fim'] && $g < 4000; $g++) ocAuto($j); if (count(array_merge(...$j['maos'])) + count($j['monte']) + count($j['descarte']) !== $t) { echo 'SUMIU'; exit; } if ($j['fim']) $auto++; }
file_put_contents('${D}/s.json', json_encode(['S' => $S, 'auto' => $auto]));`);
const r = spawnSync(PHP, ["-d", "memory_limit=2G", "-d", "display_errors=1", "-d", "error_reporting=E_ALL", D + "/t.php"], { encoding: "utf8" }); if (r.status || r.stdout) { console.error(r.stdout.slice(0, 1500), r.stderr); process.exit(1); }
const S = JSON.parse(fs.readFileSync(D + "/s.json")); let n = 0; P.forEach((p, k) => p.E.forEach((e, i) => { assert.deepEqual(S.S[k][i], e, `partida ${k}, lance ${i}: ${JSON.stringify(p.L[i - 1])}`); n++; }));
console.log(`${P.length} partidas e ${n} situações iguais no servidor e no navegador; ${P.filter(p => p.E.at(-1).fim).length} chegaram ao fim. Só com o computador jogando: ${S.auto} de 200 terminaram.`); fs.rmSync(D, { recursive: true, force: true });
