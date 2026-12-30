/* Gera css/ponte.css a partir de css/roletasdonox.css: os mesmos estilos, valendo só dentro de .rn, para o Laboratório, o Dia a dia,
   a Tabela etc. aparecerem em outros jogos de NOX (Baralho e DOMINOX) com as cores da casa. Rode de novo quando mudar o roletasdonox.css:
   node roletasdonox/scripts/gerar-ponte.mjs */
import fs from "node:fs"; import path from "node:path";
const D = path.join(import.meta.dirname, "..", "css"), css = fs.readFileSync(path.join(D, "roletasdonox.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const CASCA = /\.(topo|topo-inst|abas|marca|rodape|menu-bt|pular|xp-chip|som-bt|xp-a|xp-avisos|off-aviso|carregando|tetra|tetra-c|balao|cab-j|jor|jor-[a-z]+|unj|rodas|temas|pj-[a-z]+|uns|un|un-[a-z]|sl-[a-z]+|mn|mn-[a-z]|carta-on|palco3|medalhas|portais)(?![\w-])|:root|data-instalar/, SOLTO = /^(:is\(\.xr-ov|html:has|\.(im-d|xr-|rv-|db-j|toast|toasts|cam |estereo|modos|modo(?![\w-])|confete|fo-)|#folha|body\.imprime|body\.sem-rola)/, BASE = /^(\*|html|body|main|main:focus.*|h1|h2|h3|p|a|sup|button|select|input|textarea|:focus-visible|\[hidden\]|\.sr)$/;
const separa = s => { const L = []; let n = 0, a = ""; for (const c of s) { if (c === "(" || c === "[") n++; if (c === ")" || c === "]") n--; if (c === "," && !n) { L.push(a.trim()); a = ""; } else a += c; } L.push(a.trim()); return L; };
function troca(s){
  if (s.startsWith("#folha")) return "body>" + s; if (SOLTO.test(s)) return s; /* a folha do jogo da casa fica dentro de main e não pode ser atingida */ if (CASCA.test(s)) return null; if (BASE.test(s)) return null; if (/^body\.jogo$/.test(s)) return null;
  if (s.startsWith(".a11y-movimento ")) return ".a11y-movimento .rn " + s.slice(16);
  s = s.replace(/^body\.jogo main\b ?/, "").replace(/^body\.jogo ?/, "").trim(); return s ? (s === ":focus-visible" ? null : ".rn " + s) : null;
}
function faz(t){
  let saida = "", i = 0;
  while (i < t.length) {
    const a = t.indexOf("{", i); if (a < 0) break; let n = 1, f = a + 1; while (n) { if (t[f] === "{") n++; if (t[f] === "}") n--; f++; }
    const sel = t.slice(i, a).trim(), corpo = t.slice(a + 1, f - 1); i = f;
    if (sel.startsWith("@keyframes")) saida += `${sel}{${corpo}}\n`; else if (sel.startsWith("@")) { const d = faz(corpo); if (d.trim() && !/reduced-motion/.test(sel)) saida += `${sel}{${d.trim()}}\n`; else if (/reduced-motion/.test(sel) && /cq-o/.test(d)) saida += `${sel}{${d.trim()}}\n`; }
    else { const S = separa(sel).map(troca).filter(Boolean); if (S.length) saida += `${S.join(",")}{${corpo.trim()}}\n`; }
  }
  return saida;
}
const CLARO = "color-scheme:light;--tinta:#1b2126;--tinta2:#4a545c;--linha:#d3d9dd;--borda:#8d99a1;--n:#1f4bb0;--link:#1257c9;--papel:#fff;--fundo:#fff;--traco:#1b2126;--bf:#fff;--bb:#8d99a1;--bt:#1b2126;--bh:#f1f4f6;--bb2:#1b2126;--pf:#1257c9;--pt:#fff;--ph:#0c429c;--ok:#1257c9;--erro:#a3231d";
fs.writeFileSync(path.join(D, "ponte.css"), `/* GERADO por scripts/gerar-ponte.mjs a partir de roletasdonox.css. Não edite à mão. */
.rn{--f:var(--ft);--r:10px;--claro:var(--tinta);--claro2:var(--tinta2);--vidro:var(--papel);--vidro2:var(--fundo);--risco:var(--linha);--borda:var(--traco);--n:var(--link);--aura:var(--link);--ouro:var(--link);--bf:var(--papel);--bb:var(--traco);--bt:var(--tinta);--bh:var(--fundo);--bb2:var(--link);--pf:var(--amarelo);--pt:#201a15;--ph:var(--amarelo)}
.rn svg{max-width:100%}.rn a{color:var(--n)}
${faz(css).replaceAll("'Titillium Web',", "")}
.rn :is(.painel,.lousa,.palco,.etapa,.passo,.cartao,.estado,.tab,.vazio,.cap-barra,.sem-c,.ct,.preg button,.cot-l button,.campo :is(select,input,textarea)),.db-j,.im-d{${CLARO}}
.rn .painel{border:1.5px solid #1b2126;color:#1b2126}.rn .cats :is([aria-current],[aria-pressed=true]){border-color:#1b2126}.rn .tp [aria-pressed=true]{border-color:#1b2126;box-shadow:0 0 0 3px var(--link)}.rn .tp button:hover{border-color:#1b2126}.rn .cot-l [aria-pressed=true]{outline-color:var(--link)}.rn .cot-l button,.rn .preg button{border-top:1.5px solid #8d99a1;border-left:1.5px solid #8d99a1;border-right:1.5px solid #8d99a1}.rn .cab{margin-bottom:0}.rn>.cab{margin-bottom:20px}
.db-j{background:#fff;color:#1b2126;border-radius:18px;padding:18px}
/* a folha da prova e do diário, quando o jogo da casa já tem outra folha (cartas ou peças) */
@media print{body.imprime>*{display:none!important}body.imprime>#folha{display:block!important;background:#fff;${CLARO}}body.imprime>#folha mark{outline:0}body.imprime>#folha table{background:#fff;color:#000}body.imprime>#folha section{display:block;break-after:auto}body.imprime>#folha img{width:auto;height:auto;max-width:100%;max-height:85mm;outline:0;object-fit:contain}}
`);
console.log("ponte.css", fs.statSync(path.join(D, "ponte.css")).size, "bytes");
