/* Ludo das Ligações Químicas · as regras do servidor (api/_ludo_motor.php) contra as do jogo (js/motor.js):
   as mesmas partidas, os mesmos dados e escolhas, comparação a cada lance (jogadas possíveis, peças, vez, colocação).
   Uso: node scripts/testes-servidor.mjs caminho/do/php.exe [partidas]. Precisa do PHP no computador; não usa banco. */
import { spawnSync } from "node:child_process"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { fileURLToPath } from "node:url"; import assert from "node:assert/strict";
import * as M from "../js/motor.js"; import { ORDEM } from "../js/tabuleiro.js";
const [, , PHP, QUANTAS = "240"] = process.argv; if (!PHP) { console.error("Informe o caminho do php.exe."); process.exit(1); }
const API = fileURLToPath(new URL("../../api/", import.meta.url)).replaceAll("\\", "/"), D = fs.mkdtempSync(path.join(os.tmpdir(), "ludo-")).replaceAll("\\", "/");
let s = 4242; const mb = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const retrato = E => structuredClone({ pecas: E.pecas, vez: E.vez, dado: E.dado, lances: E.lances, pular: E.pular, colocacao: E.colocacao, lugarEquipes: E.lugarEquipes, fim: E.fim, rodada: E.rodada });
const P = [];
for (let g = 0; g < +QUANTAS; g++) {
  const n = [4, 5, 6][g % 3], todas = ORDEM[n], eq = n !== 5 && g % 4 === 1;
  const bases = eq ? todas : todas.filter((_, i) => i < 2 || mb() < 0.6);
  const op = { tab: n, torres: g % 5 !== 0, bonus: g % 7 !== 0, equipes: eq };
  const E = M.novaPartida(bases, op), L = [], S = [];                 // L: os lances; S: o que cada lance deixou
  const vale = (o, r) => { L.push(o); S.push(r); };
  for (let t = 0; t < 900 && !E.fim; t++) {
    const d = M.rolar(mb); E.dado = d; const J = M.jogadas(E); vale(["dado", d], { J, E: retrato(E) });
    let seis = d === 6;
    if (!J.length) { const p = M.proxima(E, seis); vale(["proxima", seis], { p, E: retrato(E) }); continue; }
    const usados = []; const rnd = () => { const x = mb(); usados.push(x); return x; };
    const i = mb() < 0.7 ? J.indexOf(M.escolher(E, J, "estrategico", rnd)) : Math.floor(mb() * J.length);
    if (usados.length) vale(["escolher", 0, usados], { i: J.indexOf(M.escolher(E, J, "estrategico", (k => () => usados[k++])(0))), E: retrato(E) });
    const m = J[i], b = E.bases[E.vez], ev = M.aplicar(E, m); vale(["mover", i], { ev, E: retrato(E) });
    let cap = false;
    if (ev.cq !== null && !E.fim) {
      const nn = [1, 2, -1, 0][Math.floor(mb() * 4)], k = m.tipo === "torre" ? m.ks[0] : m.k;
      if (nn) { const x = M.efeitoCarta(E, m.base, k, nn); cap = !!x.ev?.captura?.length; vale(["efeito", m.base, k, nn], { x, E: retrato(E) }); }
      else if (mb() < 0.5) { E.pular[b]++; vale(["pular", b], { E: retrato(E) }); }
    }
    if ((ev.concluiu || m.captura.length || cap) && !E.fim && !M.fora(E, b)) {
      const LB = M.jogadasBonus(E); vale(["bonus"], { J: LB, E: retrato(E) });
      if (LB.length) { const j = Math.floor(mb() * LB.length); const e2 = M.aplicar(E, LB[j]); vale(["moverBonus", j], { ev: e2, E: retrato(E) }); }
    }
    const p = M.proxima(E, seis); vale(["proxima", seis], { p, E: retrato(E) });
  }
  P.push({ bases, op, L, S });
}
fs.writeFileSync(D + "/p.json", JSON.stringify(P.map(({ bases, op, L }) => ({ bases, op, L }))));
fs.writeFileSync(D + "/t.php", `<?php require '${API}_ludo_motor.php';
$R = function ($E) { return array_intersect_key($E, array_flip(['pecas','vez','dado','lances','pular','colocacao','lugarEquipes','fim','rodada'])); };
$T = []; foreach (json_decode(file_get_contents('${D}/p.json'), true) as $p) { $E = ldNova($p['bases'], $p['op']); $J = []; $S = [];
  foreach ($p['L'] as $l) { switch ($l[0]) {
    case 'dado': $E['dado'] = $l[1]; $J = ldJogadas($E); $S[] = ['J' => $J, 'E' => $R($E)]; break;
    case 'escolher': $k = 0; $u = $l[2]; $GLOBALS['ld_sorte'] = function () use (&$k, $u) { return $u[$k++]; }; $S[] = ['i' => ldEscolher($E, $J), 'E' => $R($E)]; $GLOBALS['ld_sorte'] = null; break;
    case 'mover': $ev = ldAplicar($E, $J[$l[1]]); $S[] = ['ev' => $ev, 'E' => $R($E)]; break;
    case 'efeito': $x = ldEfeitoCarta($E, $l[1], $l[2], $l[3]); $S[] = ['x' => $x, 'E' => $R($E)]; break;
    case 'pular': $E['pular'][$l[1]]++; $S[] = ['E' => $R($E)]; break;
    case 'bonus': $J = ldJogadasBonus($E); $S[] = ['J' => $J, 'E' => $R($E)]; break;
    case 'moverBonus': $ev = ldAplicar($E, $J[$l[1]]); $S[] = ['ev' => $ev, 'E' => $R($E)]; break;
    case 'proxima': $pl = ldProxima($E, $l[1]); $S[] = ['p' => $pl, 'E' => $R($E)]; break;
  } }
  $T[] = $S; }
/* partidas inteiras da sala, só com o computador jogando (api/_ludo.php): todas precisam chegar ao fim, com as peças no lugar */
require '${API}_ludo_cartas.php'; require '${API}_ludo.php'; $auto = ['fim' => 0, 'passos' => 0, 'cartas' => 0, 'erro' => ''];
for ($g = 0; $g < 150; $g++) { $n = 1 + $g % 6; $c = ['nb' => [4, 5, 6][$g % 3], 'torres' => $g % 4 > 0, 'bonus' => $g % 5 > 0, 'equipes' => $g % 7 === 3, 'completar' => $g % 2 === 1, 'inclusivo' => true, 'conjunto' => $g % 3 ? 'todas' : 'originais'];
  $j = llNova($n, $c); for ($k = 0; $k < 20000 && $j['fase'] !== 'fim'; $k++) { if ($j['fase'] === 'carta') $auto['cartas']++; llAuto($j); }
  $auto['passos'] += $k; if ($j['fase'] === 'fim' && $j['fim'] && $j['E']['fim']) $auto['fim']++; elseif (!$auto['erro']) $auto['erro'] = json_encode([$g, $c, $j['fase']]);
  if ($j['p'] !== $k) $auto['erro'] = "p errado na partida $g"; }
file_put_contents('${D}/s.json', json_encode(['T' => $T, 'auto' => $auto]));`);
const r = spawnSync(PHP, ["-d", "memory_limit=2G", "-d", "display_errors=1", "-d", "error_reporting=E_ALL", D + "/t.php"], { encoding: "utf8" }); if (r.status || r.stdout) { console.error(r.stdout.slice(0, 1500), r.stderr); process.exit(1); }
/* o PHP grava {} vazio como []: iguala antes de comparar */
const norm = x => JSON.parse(JSON.stringify(x, (k, v) => v && typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length ? [] : v));
const { T, auto } = JSON.parse(fs.readFileSync(D + "/s.json")); let n = 0;
P.forEach((p, g) => p.S.forEach((e, i) => { assert.deepEqual(norm(T[g][i]), norm(e), `partida ${g}, lance ${i}: ${JSON.stringify(p.L[i]).slice(0, 300)}`); n++; }));
const fim = P.filter(p => p.S.at(-1).E.fim).length, eqs = P.filter(p => p.op.equipes).length;
console.log(`${P.length} partidas (${eqs} com equipes) e ${n} situações iguais no servidor e no jogo; ${fim} chegaram ao fim.`);
assert.equal(auto.fim, 150, "partida da sala que não terminou: " + auto.erro);
console.log(`Sala só com o computador: ${auto.fim} de 150 partidas terminaram (${auto.passos} passos, ${auto.cartas} cartas respondidas).`); fs.rmSync(D, { recursive: true, force: true });
