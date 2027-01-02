/* Ludo das Ligações Químicas · cartas especiais (modo expandido, seção 15 do plano). Não mudam o modo clássico: só entram quando a partida liga
   "Cartas especiais". Quem acerta uma Casa de Questão ganha uma carta especial (até MAO na mão) e usa no máximo uma por vez, antes de lançar o dado.
   Os efeitos no tabuleiro são metáforas do jogo, não o comportamento real dos átomos: o texto de cada carta avisa.
   Aqui ficam as definições (sem tela) e a janela das cartas que têm atividade. Escudo, Energia, Catalisador e Segunda Chance são resolvidos em jogar.js. */
import { esc, tocar } from "./util.js";
import { embaralhar } from "../../geometriamolecular/js/util.js";
import { INFO } from "./tabuleiro.js";
import { TEMAS } from "./cartas.js";
import { QUESTOES } from "./conteudo/questoes.js";
import { NA_CQ } from "./conteudo/regras-questoes.js";
import { DESAFIOS, ion, carga, certa, formula, resposta } from "./conteudo/ionicos.js";

export const MAO = 3, AVANCO = 3, AVANCO_COOP = 2, RECUO = 3;
export const METAFORA = "Os efeitos no tabuleiro (avançar, voltar, proteger) são metáforas do jogo: não representam o comportamento real dos átomos e das ligações.";
/* quando: "vez" = usada na própria vez, antes do dado; "erro" = usada ao errar uma Casa de Questão. bot: o computador também recebe e usa. */
export const ESPECIAIS = {
  escudo: { nome: "Escudo Químico", ic: "🛡️", quando: "vez", bot: true,
    faz: "Escolha uma peça sua do percurso: ela não pode ser capturada até a sua próxima vez.",
    nota: "Não existe escudo entre átomos. A carta lembra a estabilidade de quem tem o octeto completo, como os gases nobres, que quase não reagem." },
  energia: { nome: "Energia de Ligação", ic: "⚡", quando: "vez", bot: true,
    faz: `Antes de lançar o dado, escolha uma peça sua do percurso ou da Área de Segurança para avançar ${AVANCO} casas.`,
    nota: "Na química, energia de ligação é a energia necessária para romper uma ligação. No jogo, ela vira um impulso para a peça." },
  molecular: { nome: "Desafio Molecular", ic: "🧩", quando: "vez",
    faz: `Monte a molécula: diga se cada ligação é simples, dupla ou tripla. Se acertar, a sua peça mais adiantada que puder andar avança ${AVANCO} casas.`,
    nota: "Cada par de elétrons compartilhado é um traço: um par, ligação simples; dois, dupla; três, tripla." },
  transferencia: { nome: "Transferência Eletrônica", ic: "➡️", quando: "vez",
    faz: `Forme um composto iônico: escolha quantos cátions e quantos ânions zeram a carga. Se acertar, a sua peça mais adiantada que puder andar avança ${AVANCO} casas.`,
    nota: "Na ligação iônica, o metal perde elétrons (vira cátion) e o ametal ganha (vira ânion). A fórmula usa os menores números que deixam a carga total igual a zero." },
  compartilhamento: { nome: "Compartilhamento Eletrônico", ic: "🤝", quando: "vez",
    faz: `Escolha outra base para responder junto uma questão de ligação covalente. Se acertarem, as duas bases avançam ${AVANCO_COOP} casas com a peça mais adiantada que puder andar.`,
    nota: "Como na ligação covalente, em que dois átomos compartilham elétrons, aqui as duas bases ganham juntas." },
  geometria: { nome: "Geometria Secreta", ic: "🔺", quando: "vez",
    faz: `Observe a molécula em 3D e diga qual é a geometria dela. Se acertar, a sua peça mais adiantada que puder andar avança ${AVANCO} casas.`,
    nota: "Conte as regiões de elétrons em volta do átomo central: elas se afastam o máximo possível (teoria VSEPR)." },
  catalisador: { nome: "Catalisador", ic: "🧪", quando: "vez", bot: true,
    faz: "No lance desta vez, o dado é jogado duas vezes e vale o maior número.",
    nota: "Um catalisador acelera uma reação sem ser consumido. No jogo, ele só melhora o lance." },
  cientista: { nome: "Cientista Especialista", ic: "🔬", quando: "vez",
    faz: `Escolha uma base adversária e um tema. Ela responde uma questão desse tema; se errar, a peça mais adiantada dela no percurso volta até ${RECUO} casas (nunca para a Base Química).`,
    nota: "Desafiar alguém é também ensinar: depois da resposta, todos veem a explicação." },
  segunda: { nome: "Segunda Chance", ic: "🔁", quando: "erro", bot: true,
    faz: "Quando errar uma Casa de Questão, use esta carta para responder outra carta da mesma cor. Vale o resultado da segunda.",
    nota: "Errar faz parte de aprender: a segunda tentativa vem depois de ler a explicação da primeira." },
  portal: { nome: "Portal Molecular", ic: "🌀", quando: "vez",
    faz: `Abra uma molécula em 3D (com realidade aumentada e virtual, se o aparelho permitir) e responda uma questão sobre ela. Se acertar, a sua peça mais adiantada que puder andar avança ${AVANCO} casas.`,
    nota: "Ver a molécula no espaço ajuda a entender ângulos, pares de elétrons e polaridade." }
};
export const ESTRATEGICAS = Object.keys(ESPECIAIS).filter(k => ESPECIAIS[k].bot);
export const ATIVIDADES = Object.keys(ESPECIAIS).filter(k => !ESPECIAIS[k].bot);
/* o baralho especial: duas de cada, embaralhadas (o computador só recebe as estratégicas) */
export const novaPilha = () => embaralhar(Object.keys(ESPECIAIS).flatMap(k => [k, k]));
export function sacar(esp, bot){
  if (!esp.pilha.length) esp.pilha = novaPilha();
  const i = bot ? esp.pilha.findIndex(k => ESPECIAIS[k].bot) : esp.pilha.length - 1;
  return i < 0 ? ESTRATEGICAS[Math.floor(Math.random() * ESTRATEGICAS.length)] : esp.pilha.splice(i, 1)[0];
}

/* a carta como aparece no Manual e na mão (sem atividade) */
export const cartaHTML = (k, extra = "") => { const d = ESPECIAIS[k];
  return `<article class="esp-carta cartao"><h3><span aria-hidden="true">${d.ic}</span> ${esc(d.nome)}</h3><p>${esc(d.faz)}</p><p class="mini">${esc(d.nota)}</p>${extra}</article>`; };

/* ---------- Desafio Molecular: moléculas do catálogo, com o tipo de cada ligação ---------- */
export const MOLS_DM = [
  { id: "h2", f: "H₂", at: "H, H", lig: [["H–H", 1]], e: "Cada H tem 1 elétron de valência e fica estável com 2, como o hélio: os dois compartilham um par. Ligação simples." },
  { id: "o2", f: "O₂", at: "O, O", lig: [["O–O", 2]], e: "Cada O tem 6 elétrons de valência e precisa de mais 2 para o octeto: os dois compartilham dois pares. Ligação dupla (O=O)." },
  { id: "n2", f: "N₂", at: "N, N", lig: [["N–N", 3]], e: "Cada N tem 5 elétrons de valência e precisa de mais 3: os dois compartilham três pares. Ligação tripla (N≡N)." },
  { id: "hcl", f: "HCl", at: "H, Cl", lig: [["H–Cl", 1]], e: "O H precisa de 1 elétron e o Cl (7 de valência) também: um par compartilhado. Ligação simples." },
  { id: "h2o", f: "H₂O", at: "O, H, H", lig: [["O–H (cada uma)", 1]], e: "O O tem 6 elétrons de valência e precisa de 2: faz duas ligações simples com os H e fica com dois pares livres." },
  { id: "nh3", f: "NH₃", at: "N, H, H, H", lig: [["N–H (cada uma)", 1]], e: "O N tem 5 elétrons de valência e precisa de 3: faz três ligações simples com os H e fica com um par livre." },
  { id: "co2", f: "CO₂", at: "C, O, O", lig: [["C–O (cada uma)", 2]], e: "O C faz 4 ligações e cada O faz 2: O=C=O, com duas ligações duplas." },
  { id: "c2h4", f: "C₂H₄ (eteno)", at: "C, C, H, H, H, H", lig: [["C–C", 2], ["C–H (cada uma)", 1]], e: "Cada C faz 4 ligações: duas simples com H e uma dupla com o outro C (H₂C=CH₂)." },
  { id: "c2h2", f: "C₂H₂ (etino)", at: "C, C, H, H", lig: [["C–C", 3], ["C–H (cada uma)", 1]], e: "Cada C faz uma ligação simples com H e uma tripla com o outro C (HC≡CH): 1 + 3 = 4 ligações." },
  { id: "ch2o", f: "CH₂O (metanal)", at: "C, O, H, H", lig: [["C–O", 2], ["C–H (cada uma)", 1]], e: "O C faz duas ligações simples com H e uma dupla com o O (H₂C=O). O O fica com dois pares livres." }
];
const TIPO_LIG = ["", "simples (1 par)", "dupla (2 pares)", "tripla (3 pares)"];

/* perguntas do banco que cabem numa carta (múltipla escolha ou verdadeiro/falso) */
const doBanco = f => QUESTOES.filter(q => NA_CQ(q) && f(q));
export const TEMAS_CIENTISTA = Object.keys(TEMAS).filter(t => doBanco(q => q.t === t).length >= 5);
const sortear = L => L[Math.floor(Math.random() * L.length)];

/* abre a janela da carta com atividade. o = { id, quem: {base, nome}, outras: [{base, nome, bot, nivel}], aoQuestao(q, ok, base) }
   → Promise<{ ok, com?, alvo?, cancelou? }>. "Guardar a carta" (antes de responder) devolve { cancelou: true } e a carta volta para a mão. */
export function abrirEspecial(o){
  const d = ESPECIAIS[o.id], I = INFO[o.quem.base];
  return new Promise(res => {
    const fundo = document.createElement("div"); fundo.className = "carta-fundo"; const antes = document.activeElement;
    fundo.innerHTML = `<section class="carta esp" role="dialog" aria-modal="true" aria-labelledby="espT" style="--c:${I.cor};--cc:${I.clara}">
      <header class="carta-cab"><span class="carta-tag">${d.ic} Carta especial</span><span class="carta-tema">modo expandido</span></header>
      <h2 id="espT" class="carta-p">${esc(d.nome)}</h2>
      <p class="carta-quem">${esc(o.quem.nome)} usou esta carta.</p>
      <p class="carta-cons">${esc(d.faz)}</p>
      <p class="mini">${esc(d.nota)} ${esc(METAFORA)}</p>
      <div class="esp-corpo"></div><div class="carta-fim" hidden></div>
      <p class="esp-guardar"><button type="button" class="bt sutil" data-a="guardar">Guardar a carta para depois</button></p>
    </section>`;
    document.body.appendChild(fundo);
    const $ = s => fundo.querySelector(s), corpo = $(".esp-corpo"), fim = $(".carta-fim"), guardar = $("[data-a=guardar]");
    let cena = null, q3 = null;
    fundo.addEventListener("keydown", e => { if (e.key === "Tab") { const f = [...fundo.querySelectorAll("button:not([disabled]),[href],input,select,summary")].filter(x => !x.closest("[hidden]")); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } });
    const fechar = r => { cena?.destruir?.(); q3?.desmontar?.(); fundo.remove(); antes?.focus?.(); res(r); };
    guardar.onclick = () => fechar({ cancelou: true });
    const travarGuardar = () => { guardar.parentElement.hidden = true; };
    const concluir = (r, txt) => {
      travarGuardar(); tocar(r.ok ? "certa" : "errada"); fim.hidden = false;
      fim.innerHTML = `<p class="carta-res ${r.ok ? "ok" : "nao"}" role="status">${txt}</p><div class="carta-bts"><button type="button" class="bt" data-a="seguir">Continuar a partida</button></div>`;
      const b = fim.querySelector("[data-a=seguir]"); b.onclick = () => fechar(r); b.focus();
    };
    const escolhaBase = (rot, nome) => `<label class="campo">${esc(rot)}<select name="${nome}">${o.outras.map(x => `<option value="${x.base}">${esc(x.nome)} (Base ${esc(INFO[x.base].nome)})${x.bot ? " · computador" : ""}</option>`).join("")}</select></label>`;
    /* uma questão do banco dentro da carta; q sem "m" para não repetir o botão do modelo 3D */
    async function questao(box, q, quem, fim1){
      const { mostrarQuestao } = await import("./questao.js");
      q3 = mostrarQuestao(box, { ...q, m: undefined }, { aoResponder(ok, primeira, final){ if (!final) return; travarGuardar(); o.aoQuestao?.(q, ok, quem); fim1(ok); } });
    }
    async function modelo3D(box, id){
      box.innerHTML = `<p class="mini">Carregando o modelo 3D…</p>`;
      try { const { molecula3D } = await import("./moleculas.js"); box.innerHTML = ""; cena = await molecula3D(box, id); if (!cena) box.innerHTML = `<p class="mini">O modelo desta substância não está disponível agora.</p>`; }
      catch (e) { box.innerHTML = `<p class="mini">Não foi possível abrir o modelo 3D (${esc(e.message)}).</p>`; }
    }

    if (o.id === "molecular") {
      const m = sortear(MOLS_DM);
      corpo.innerHTML = `<p>Monte <b>${esc(m.f)}</b>. Átomos: ${esc(m.at)}. Escolha o tipo de cada ligação:</p>
        <ul class="q-lista">${m.lig.map(([rot], i) => `<li class="q-li"><label for="espL${i}">${esc(rot)}</label><select id="espL${i}"><option value="">Escolha…</option>${[1, 2, 3].map(n => `<option value="${n}">${TIPO_LIG[n]}</option>`).join("")}</select><span class="q-marca" aria-hidden="true"></span></li>`).join("")}</ul>
        <p><button type="button" class="bt" data-a="conferir">Conferir</button></p><div class="esp-fb" role="status"></div><div class="c3d-slot esp-3d" hidden></div>`;
      $("[data-a=conferir]").onclick = e => {
        const v = [...corpo.querySelectorAll("select")].map(s => +s.value);
        if (v.some(x => !x)) { $(".esp-fb").innerHTML = `<p class="q-nao">Escolha o tipo de cada ligação antes de conferir.</p>`; return; }
        const ok = v.every((x, i) => x === m.lig[i][1]);
        corpo.querySelectorAll(".q-li").forEach((li, i) => { const bom = v[i] === m.lig[i][1]; li.classList.add(bom ? "ok" : "nao"); li.querySelector(".q-marca").textContent = bom ? "✔" : "✘ " + TIPO_LIG[m.lig[i][1]]; li.querySelector("select").disabled = true; });
        e.target.hidden = true; $(".esp-fb").innerHTML = `<p>${esc(m.e)}</p>`;
        const s = $(".esp-3d"); s.hidden = false; modelo3D(s, m.id);
        concluir({ ok }, ok ? `<b>Molécula montada!</b> ${esc(o.quem.nome)} avança ${AVANCO} casas.` : "<b>Não foi dessa vez.</b> A peça fica onde está; veja a explicação e o modelo.");
      };
    }
    else if (o.id === "transferencia") {
      const D = sortear(DESAFIOS), F = { c: 1, a: 1 };
      const pinta = () => { corpo.querySelector("[data-n=c]").textContent = F.c; corpo.querySelector("[data-n=a]").textContent = F.a; const z = carga(D, F);
        corpo.querySelector(".esp-carga").textContent = `Fórmula: ${formula(D, F)} · carga total: ${z > 0 ? "+" : z < 0 ? "−" : ""}${Math.abs(z)}`; };
      const cont = (k, rot) => `<div class="esp-cont"><span class="esp-ion">${esc(rot)}</span><button type="button" class="bt sec mini-bt" data-m="${k}" data-d="-1" aria-label="Um ${esc(rot)} a menos">−</button><b data-n="${k}" aria-live="polite">1</b><button type="button" class="bt sec mini-bt" data-m="${k}" data-d="1" aria-label="Um ${esc(rot)} a mais">+</button></div>`;
      corpo.innerHTML = `<p>Forme <b>${esc(D.t.toLowerCase())}</b> com os íons <b>${esc(ion(...D.c))}</b> e <b>${esc(ion(...D.a))}</b>. Quantos de cada íon deixam a carga total igual a zero, com os menores números possíveis?</p>
        <div class="esp-conts">${cont("c", ion(...D.c))}${cont("a", ion(...D.a))}</div><p class="esp-carga" aria-live="polite"></p>
        <p><button type="button" class="bt" data-a="conferir">Conferir</button></p><div class="esp-fb" role="status"></div>`;
      corpo.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { const k = b.dataset.m; F[k] = Math.max(1, Math.min(6, F[k] + +b.dataset.d)); pinta(); });
      pinta();
      $("[data-a=conferir]").onclick = e => {
        const ok = certa(D, F), R = resposta(D), conta = `${R.c} × (${D.c[1] > 0 ? "+" : ""}${D.c[1]}) + ${R.a} × (−${Math.abs(D.a[1])}) = 0`;
        corpo.querySelectorAll("[data-m]").forEach(b => { b.disabled = true; }); e.target.hidden = true;
        $(".esp-fb").innerHTML = `<p>${ok ? "" : carga(D, F) === 0 ? "A carga zerou, mas os números não são os menores possíveis. " : "A carga total não ficou zero. "}A fórmula de ${esc(D.t.toLowerCase())} é <b>${esc(formula(D, R))}</b>: ${esc(conta)}.</p>`;
        concluir({ ok }, ok ? `<b>Fórmula certa: ${esc(formula(D, R))}!</b> ${esc(o.quem.nome)} avança ${AVANCO} casas.` : "<b>Não foi dessa vez.</b> A peça fica onde está.");
      };
    }
    else if (o.id === "geometria") {
      const q = sortear(doBanco(x => x.t === "geometria" && x.f === "me" && x.m && x.id.startsWith("geo-")));
      corpo.innerHTML = `<div class="c3d-slot esp-3d"></div><div class="esp-q"></div>`;
      modelo3D($(".esp-3d"), q.m);
      questao($(".esp-q"), q, o.quem.base, ok => concluir({ ok }, ok ? `<b>Geometria certa!</b> ${esc(o.quem.nome)} avança ${AVANCO} casas.` : "<b>Não foi dessa vez.</b> A peça fica onde está; a explicação está acima."));
    }
    else if (o.id === "portal") {
      const q = sortear(doBanco(x => x.m));
      corpo.innerHTML = `<p>Explore a molécula: gire, aproxime e, se quiser, abra em RA ou RV pelos botões da cena. Quando estiver pronto, responda.</p>
        <div class="c3d-slot esp-3d"></div><p><button type="button" class="bt" data-a="responder">Responder sobre esta molécula</button></p><div class="esp-q"></div>`;
      modelo3D($(".esp-3d"), q.m);
      $("[data-a=responder]").onclick = e => { e.target.parentElement.hidden = true;
        questao($(".esp-q"), q, o.quem.base, ok => concluir({ ok }, ok ? `<b>Acertou!</b> ${esc(o.quem.nome)} avança ${AVANCO} casas.` : "<b>Não foi dessa vez.</b> A peça fica onde está.")); };
    }
    else if (o.id === "compartilhamento" || o.id === "cientista") {
      const coop = o.id === "compartilhamento";
      if (!o.outras.length) { corpo.innerHTML = `<p class="faixa">Não há outra base em jogo para esta carta.</p>`; return; }
      corpo.innerHTML = `<form class="esp-esc">${escolhaBase(coop ? "Com qual base vocês respondem juntos?" : "Qual base você desafia?", "b")}
        ${coop ? "" : `<label class="campo">Tema da questão<select name="t">${TEMAS_CIENTISTA.map(t => `<option value="${t}">${esc(TEMAS[t])}</option>`).join("")}</select></label>`}
        <p><button type="submit" class="bt">${coop ? "Ver a questão" : "Lançar o desafio"}</button></p></form><div class="esp-q"></div>`;
      corpo.querySelector("select").focus();
      corpo.querySelector("form").onsubmit = ev => {
        ev.preventDefault(); const f = new FormData(ev.target), b = f.get("b"), outro = o.outras.find(x => x.base === b), tema = coop ? "covalente" : f.get("t");
        const q = sortear(doBanco(x => x.t === tema)); ev.target.hidden = true; travarGuardar();
        const box = $(".esp-q");
        if (coop) {
          box.insertAdjacentHTML("beforebegin", `<p class="faixa">${esc(o.quem.nome)} e ${esc(outro.nome)}: conversem e respondam juntos.</p>`);
          questao(box, q, o.quem.base, ok => concluir({ ok, com: b }, ok ? `<b>Acertaram juntos!</b> ${esc(o.quem.nome)} e ${esc(outro.nome)} avançam ${AVANCO_COOP} casas.` : "<b>Não foi dessa vez.</b> As peças ficam onde estão."));
          return;
        }
        box.insertAdjacentHTML("beforebegin", `<p class="faixa">Desafio de ${esc(o.quem.nome)} para <b>${esc(outro.nome)}</b> · ${esc(TEMAS[tema])}.${outro.bot ? "" : ` Passe o aparelho para ${esc(outro.nome)}.`}</p>`);
        if (outro.bot) {                                             // o computador responde, com chance pelo nível
          const ok = Math.random() < (outro.nivel === "facil" ? 0.5 : 0.8), certaTxt = q.f === "me" ? q.a[0] : q.v ? "Verdadeiro" : "Falso";
          box.innerHTML = `<article class="questao cartao"><p class="q-p">${esc(q.p)}</p><p>${esc(outro.nome)} (computador) ${ok ? "acertou" : "errou"}. Resposta certa: <b>${esc(certaTxt)}</b>.</p><p>${esc(q.e)}</p></article>`;
          concluir({ ok: !ok, alvo: b, adversarioAcertou: ok }, ok ? `<b>${esc(outro.nome)} acertou</b> e nada muda no tabuleiro.` : `<b>${esc(outro.nome)} errou:</b> a peça mais adiantada volta até ${RECUO} casas.`);
        } else questao(box, q, b, ok => concluir({ ok: !ok, alvo: b, adversarioAcertou: ok }, ok ? `<b>${esc(outro.nome)} acertou</b> e nada muda no tabuleiro.` : `<b>${esc(outro.nome)} errou:</b> a peça mais adiantada volta até ${RECUO} casas.`));
      };
    }
    else fechar({ cancelou: true });
    (corpo.querySelector("select,button") || guardar).focus?.();
  });
}
