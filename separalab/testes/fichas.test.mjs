const B = new URL("../js/", import.meta.url).href;
const { FICHAS, CURTAS } = await import(B + "fichas.js"); const { METODOS } = await import(B + "metodos.js");
const { MAT } = await import(B + "materiais.js"); const { classificar } = await import(B + "motor.js");
let ok = true; const err = s => { ok = false; console.log("ERRO", s); };
for (const [id, f] of Object.entries(FICHAS)) {
  if (!METODOS[id]) err("ficha sem método " + id);
  for (const k of ["conceito", "usar", "naoUsar", "exemplo", "lab", "passos", "cuidados", "erros", "aplicacao", "hip", "cond", "res"]) if (f[k] === undefined) err(id + " sem " + k);
  for (const q of [f.hip, f.cond, f.res]) if (!(q.c >= 0 && q.c < q.ops.length)) err(id + " gabarito");
  if (f.mix) { const it = f.mix.split(",").map(p => { const [mat, q] = p.split(":"); if (!MAT[mat]) err(id + " material " + mat); return { mat, massa: +q }; }); try { const r = classificar({ itens: it, T: 25 }); } catch (e) { err(id + " motor " + e.message); } }
}
const mat = Object.values(METODOS).filter(m => m.material).map(m => m.id);
console.log("Tópico 5 sem ficha completa:", mat.filter(x => !FICHAS[x]));
console.log("métodos sem ficha nenhuma:", Object.keys(METODOS).filter(x => !FICHAS[x] && !CURTAS[x]));
console.log("fichas:", Object.keys(FICHAS).length, ok ? "OK" : "COM ERROS");
