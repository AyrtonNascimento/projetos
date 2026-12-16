/* GEPTEC Publicações · pedido de correção, direitos autorais, retirada ou acessibilidade. */
import { $, esc, api, aviso, janela } from "./base.js";
export function pedido(item){
  const d = janela("Enviar pedido à equipe editorial", `${item ? `<p>Sobre: <b>${esc(item.titulo)}</b></p>` : ""}<form class="pb-form">
    <label>Assunto<select name="tipo"><option value="correcao">Corrigir uma informação</option><option value="direitos">Direitos autorais</option><option value="retirada">Retirar o conteúdo</option><option value="acessibilidade">Dificuldade de acesso</option><option value="outro">Outro assunto</option></select></label>
    <label>O que precisa ser visto?<textarea name="mensagem" required minlength="10" maxlength="3000"></textarea></label>
    <label>E-mail para resposta (opcional)<input name="contato" type="email" maxlength="160" autocomplete="email"></label>
    <label hidden aria-hidden="true">Site<input name="site" tabindex="-1" autocomplete="off"></label>
    <p class="pb-nota">O e-mail serve só para responder a este pedido e fica visível apenas para a equipe editorial.</p>
    <div class="bts"><button class="btn pri">Enviar</button></div></form>`);
  $("form", d).onsubmit = async e => {
    e.preventDefault(); const b = $(".btn.pri", d); b.disabled = true;
    try { await api("aviso", { id: item?.id, ...Object.fromEntries(new FormData(e.target)) }); d.close(); aviso("Pedido enviado. Obrigado!"); } catch (x) { aviso(x.message, true); b.disabled = false; }
  };
}
