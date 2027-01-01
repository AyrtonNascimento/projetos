/* RadioLab 3D · o caderno científico digital (V7.0, seção 24). Guarda no aparelho (localStorage) as hipóteses,
   os dados e as conclusões dos experimentos, das investigações e do simulador. Nada vai para o servidor.
   entrada = { titulo, tipo: "experimento" | "investigacao" | "simulador" | "mundo", rota, campos: { rótulo: texto }, em } */
const CHAVE = "radiolab-caderno";
const MAX_CAMPO = 4000;

export function ler(){
  try { const v = JSON.parse(localStorage.getItem(CHAVE)); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch (e) { return {}; }
}
function gravar(c){ try { localStorage.setItem(CHAVE, JSON.stringify(c)); return true; } catch (e) { return false; } }
export const limpo = s => String(s == null ? "" : s).slice(0, MAX_CAMPO);

export function entrada(id){ return ler()[id] || null; }
/* junta os campos novos aos que já estavam (um campo vazio apaga o antigo) */
export function guardar(id, { titulo, tipo, rota, campos = {} }){
  const c = ler(), velho = c[id] || { campos: {} }, novos = { ...velho.campos };
  for (const [k, v] of Object.entries(campos)) { const t = limpo(v).trim(); if (t) novos[String(k).slice(0, 80)] = t; else delete novos[k]; }
  c[id] = { titulo: limpo(titulo || velho.titulo).slice(0, 160), tipo: tipo || velho.tipo || "experimento", rota: rota || velho.rota || "", campos: novos, em: new Date().toISOString() };
  if (!Object.keys(novos).length) delete c[id];
  return gravar(c);
}
export function remover(id){ const c = ler(); delete c[id]; return gravar(c); }
export function apagarTudo(){ return gravar({}); }

export const TIPOS = { experimento: "Experimento", investigacao: "Investigação", simulador: "Simulador de meia-vida", mundo: "Mundo Real" };
/* o caderno inteiro em texto simples, para baixar ou imprimir */
export function texto(c = ler()){
  const L = ["Caderno científico · RadioLab 3D", "Guardado neste aparelho. Dados marcados como simulados não são medidas.", ""];
  for (const e of Object.values(c).sort((a, b) => String(a.em).localeCompare(String(b.em)))) {
    L.push("=".repeat(60), `${TIPOS[e.tipo] || e.tipo}: ${e.titulo}`, `Atualizado em ${new Date(e.em).toLocaleString("pt-BR")}`, "");
    for (const [k, v] of Object.entries(e.campos)) L.push(`${k}:`, v, "");
  }
  return L.join("\n");
}
