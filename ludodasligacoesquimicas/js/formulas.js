/* Ludo das Ligações Químicas · as fórmulas das substâncias que têm modelo 3D (página Moléculas).
   Arquivo leve, para a carta do jogo achar as substâncias que cita sem carregar o 3D. */
export const FORMULAS = [
  ["h2", "H₂"],
  ["n2", "N₂"],
  ["o2", "O₂"],
  ["f2", "F₂"],
  ["cl2", "Cl₂"],
  ["o3", "O₃"],
  ["h2o", "H₂O"],
  ["nh3", "NH₃"],
  ["co2", "CO₂"],
  ["ch4", "CH₄"],
  ["hcl", "HCl"],
  ["bf3", "BF₃"],
  ["pcl5", "PCl₅"],
  ["sf6", "SF₆"],
  ["pf5", "PF₅"],
  ["sf4", "SF₄"],
  ["xef4", "XeF₄"],
  ["clf3", "ClF₃"],
  ["so2", "SO₂"],
  ["so3", "SO₃"],
  ["c2h4", "C₂H₄"],
  ["becl2", "BeCl₂"],
  ["c2h2", "C₂H₂"],
  ["ch2o", "CH₂O"],
  ["no2", "NO₂"],
  ["nf3", "NF₃"],
  ["if5", "IF₅"],
  ["asf5", "AsF₅"],
  ["ccl4", "CCl₄"],
  ["chcl3", "CHCl₃"],
  ["ch3cl", "CH₃Cl"],
  ["cis-c2h2cl2", "cis-C₂H₂Cl₂"],
  ["trans-c2h2cl2", "trans-C₂H₂Cl₂"],
  ["xef2", "XeF₂"],
  ["n2o", "N₂O"],
  ["cocl2", "COCl₂"],
  ["if3", "IF₃"],
  ["if7", "IF₇"],
  ["nh4", "NH₄⁺"],
  ["no2-", "NO₂⁻"],
  ["no3-", "NO₃⁻"],
  ["i3-", "I₃⁻"],
  ["co3-2", "CO₃²⁻"],
  ["so3-2", "SO₃²⁻"],
  ["clo2-", "ClO₂⁻"],
  ["if4+", "IF₄⁺"],
  ["nacl", "NaCl"]
];
const SUB = "₀₁₂₃₄₅₆₇₈₉⁺⁻⁰¹²³⁴⁵⁶⁷⁸⁹", esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const ORDEM_TAM = [...FORMULAS].sort((a, b) => b[1].length - a[1].length);
/* as substâncias citadas num texto, na ordem em que aparecem; "H₂" não conta dentro de "H₂O" */
export function citadas(texto){
  let t = String(texto); const achou = [];
  for (const [id, f] of ORDEM_TAM) {
    const re = new RegExp(`(^|[^A-Za-z0-9${SUB}-])${esc(f)}(?![A-Za-z0-9${SUB}])`, "g"); let m, pos = -1;
    while ((m = re.exec(t))) { if (pos < 0) pos = m.index + m[1].length; t = t.slice(0, m.index + m[1].length) + " ".repeat(f.length) + t.slice(m.index + m[1].length + f.length); re.lastIndex = 0; }
    if (pos >= 0) achou.push([pos, id, f]);
  }
  return achou.sort((a, b) => a[0] - b[0]).map(([, id, f]) => ({ id, formula: f }));
}
