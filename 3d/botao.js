/* GEPTEC Estúdio 3D · faixa “Modelos 3D” nos projetos.
   Uso, no index do projeto: <script src="../3d/botao.js?v=1" data-p="labquim" defer></script>
   Só aparece quando o administrador direciona alguma cena publicada para o projeto. */
(function(){
"use strict";
const eu = document.currentScript, p = eu.dataset.p, base = new URL("./", eu.src);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const CSS = `.e3{max-width:1180px;margin:14px auto;padding:0 16px;box-sizing:border-box;width:100%}
.e3-in{background:#fff;color:#14213D;border:1px solid #d5dbe5;border-radius:16px;padding:12px 14px;font-family:'Segoe UI',system-ui,sans-serif}
.e3-t{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin:0 0 10px}
.e3-t h2{font-size:1.05rem;line-height:1.3;font-weight:700;margin:0;color:#14213D;font-family:inherit}.e3-t a{color:#0A6B60;font-weight:700;white-space:nowrap}
.e3-l{display:flex;gap:10px;overflow-x:auto;padding:2px 2px 6px;margin:0;list-style:none}
.e3-l li{flex:0 0 150px;margin:0}
.e3-l a{display:block;color:#14213D;text-decoration:none;font-weight:700;font-size:.88rem;line-height:1.25}
.e3-l img{display:block;width:150px;height:112px;object-fit:cover;border-radius:10px;border:1px solid #d5dbe5;background:#eef2f5;margin-bottom:5px}
.e3-l a:hover img,.e3-l a:focus-visible img{outline:3px solid #0E9F8E}`;
function montar(l){
  if (!l.length) return;
  const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
  const d = document.createElement("section"); d.className = "e3 no-print"; d.setAttribute("aria-label", "Modelos 3D, RA e RV"); const ir = c => esc(new URL(`index.html?id=${c.id}&p=${p}`, base).href);
  d.innerHTML = `<div class="e3-in"><div class="e3-t"><h2>🧊 Modelos 3D, RA e RV</h2><a href="${esc(new URL("index.html?p=" + p, base).href)}">Ver todos</a></div><ul class="e3-l">${l.slice(0, 12).map(c => `<li><a href="${ir(c)}"><img src="${esc(new URL(c.capa, base).href)}" alt="" loading="lazy">${esc(c.nome)}</a></li>`).join("")}</ul></div>`;
  const barra = document.getElementById("gkBar"), alvo = barra && (barra.closest(".topo-inst,.inst-wrap,.gk-wrap") || barra), main = document.querySelector("main");
  if (alvo) alvo.after(d); else if (main) main.before(d); else document.body.prepend(d);
}
const ir = () => fetch(new URL(`../api/estudio3d.php?lista=1&p=${encodeURIComponent(p)}`, base), { credentials: "same-origin" }).then(r => r.ok ? r.json() : null).then(j => j && montar(j.cenas || [])).catch(() => {});
document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", ir) : ir();
})();
