/* RadioLab 3D · certificado de participação (V8.0, seção 28). #/certificado
   É um registro de participação nas atividades da plataforma: não atribui nota, carga horária nem aprovação.
   O nome vem da conta (ou é digitado na hora) e não é guardado nem enviado. */
import { $, esc } from "../../geometriamolecular/js/util.js";
import * as XP from "./xp.js";

export function montar(el, ctx){
  const P = ctx.progresso.dados, x = XP.xp(P), nv = XP.nivel(x.total), at = XP.atividades(P).filter(([, v]) => v > 0);
  const u = window.GEPTEC_AUTH && GEPTEC_AUTH.usuario, nome0 = (u && typeof u.nome === "string" && u.nome) || "";
  const hoje = new Date().toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
  el.innerHTML = `
  <div class="cab nao-imprimir"><h1>Certificado de participação</h1><p>Confira o nome e imprima ou salve em PDF pelo botão abaixo. O certificado registra a participação nas atividades do RadioLab 3D; não é um certificado de curso e não vale carga horária.</p>
    <form class="linha cert-f" id="ceF"><label class="campo">Nome no certificado <input id="ceN" maxlength="80" autocomplete="name" value="${esc(nome0)}" placeholder="Escreva o seu nome"></label>
      <button type="button" class="btn pri" id="ceI">🖨️ Imprimir ou salvar em PDF</button> <a class="btn sec" href="#/progresso">Voltar ao progresso</a></form>
    ${at.length ? "" : `<p class="aviso-lab">Ainda não há atividades concluídas para registrar. Faça uma unidade, um experimento ou uma partida e volte aqui.</p>`}</div>
  <article class="cert" aria-label="Certificado">
    <div class="cert-logos"><img src="ifal-horizontal.png" alt="Instituto Federal de Alagoas, Campus Batalha"><img src="geptec-horizontal.png" alt="GEPTEC"></div>
    <p class="cert-sup">RadioLab 3D · Séries Radioativas</p>
    <h2>Certificado de participação</h2>
    <p class="cert-txt">Certificamos que <b id="ceNome">${esc(nome0) || "________________________________"}</b> participou das atividades de aprendizagem da plataforma RadioLab 3D, do GEPTEC (IFAL Campus Batalha), e alcançou o nível <b>${esc(nv.nome)}</b> (${nv.n} de ${XP.NIVEIS.length}), com <b>${x.total.toLocaleString("pt-BR")} XP</b>.</p>
    ${at.length ? `<ul class="cert-at">${at.map(([t, v, s]) => `<li><b>${v}</b> ${esc((v === 1 ? s : t).toLowerCase())}</li>`).join("")}</ul>` : ""}
    <p class="cert-data">Emitido em ${esc(hoje)}.</p>
    <p class="cert-nota">Registro de participação gerado pela própria plataforma a partir do progresso do estudante. Não atribui nota, aprovação nem carga horária.</p>
  </article>`;
  $("#ceN", el).oninput = e => { $("#ceNome", el).textContent = e.target.value.trim() || "________________________________"; };
  $("#ceI", el).onclick = () => window.print();
}
