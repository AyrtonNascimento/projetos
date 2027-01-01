/* RadioLab 3D · Cientistas (V4.0, seção 10): linha do tempo, fichas e o jogo "Quem fez essa descoberta?". #/cientistas
   Retratos: todos em domínio público no Wikimedia Commons (licença conferida arquivo por arquivo em 01/01/2027;
   a lista dos arquivos de origem está em img/cientistas/CREDITOS.md). Sem foto, o cartão mostra as iniciais. */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { UNIDADES, REFS } from "./jornada/indice.js";

export const CIENTISTAS = [
  { id: "rontgen", nome: "Wilhelm Conrad Röntgen", vida: "1845–1923", pais: "Alemanha", foto: "img/cientistas/rontgen.jpg", credito: "Wilhelm Conrad Röntgen, fotografia de Erwin Hanfstaengl (entre 1888 e 1900). Domínio público, via Wikimedia Commons.",
    resumo: "Físico alemão. Estudando descargas elétricas em tubos de vidro, percebeu uma radiação invisível que atravessava papel e madeira e deixava marcas em chapas fotográficas.",
    contrib: ["Descobriu os raios X (1895).", "Fez a primeira radiografia conhecida, da mão de sua esposa, Anna Bertha."],
    contexto: "A descoberta dos raios X levou Becquerel a investigar se materiais fosforescentes emitiam radiações parecidas.",
    curio: "Recebeu o primeiro Prêmio Nobel de Física, em 1901, e não quis patentear a descoberta.",
    marcos: [["1895", "descoberta dos raios X"], ["1901", "primeiro Nobel de Física"]], un: ["ionizante", "historia"], ref: ["nobel"] },
  { id: "becquerel", nome: "Henri Becquerel", vida: "1852–1908", pais: "França", foto: "img/cientistas/becquerel.jpg", credito: "Henri Becquerel, fotografia de Paul Nadar (entre 1890 e 1908). Domínio público, via Wikimedia Commons.",
    resumo: "Físico francês, de uma família de físicos. Investigava a fosforescência de sais de urânio quando descobriu que eles emitiam radiação por conta própria.",
    contrib: ["Descobriu a radiação emitida pelo urânio (1896).", "Mostrou que ela não dependia da luz do Sol nem do estado químico do urânio."],
    contexto: "Os dias nublados de fevereiro de 1896 o obrigaram a guardar os sais numa gaveta, e as chapas foram marcadas mesmo assim.",
    curio: "A unidade de atividade do Sistema Internacional, o becquerel (Bq), tem o seu nome.",
    marcos: [["1896", "radiação do urânio"], ["1903", "Nobel de Física, com Marie e Pierre Curie"]], un: ["historia", "conceito"], ref: ["nobel"] },
  { id: "mcurie", nome: "Marie Skłodowska-Curie", vida: "1867–1934", pais: "Polônia e França", foto: "img/cientistas/mcurie.jpg", credito: "Marie Curie, fotografia de cerca de 1900 (autor desconhecido). Domínio público, via Wikimedia Commons.",
    resumo: "Física e química nascida em Varsóvia, que fez carreira em Paris. Mediu a radiação de minerais de urânio e concluiu que ela é uma propriedade dos átomos.",
    contrib: ["Criou o termo radioatividade.", "Descobriu, com Pierre Curie, o polônio e o rádio (1898).", "Isolou o rádio metálico e determinou sua massa atômica."],
    contexto: "Trabalhou com toneladas de resíduo de minério de urânio, em condições precárias, para separar frações de grama de rádio.",
    curio: "Foi a primeira pessoa a ganhar dois Prêmios Nobel e é, até hoje, a única premiada em duas ciências diferentes: Física (1903) e Química (1911).",
    marcos: [["1898", "descoberta do polônio e do rádio"], ["1903", "Nobel de Física"], ["1911", "Nobel de Química"]], un: ["historia", "conceito", "radioterapia"], ref: ["nobel"] },
  { id: "pcurie", nome: "Pierre Curie", vida: "1859–1906", pais: "França", foto: "img/cientistas/pcurie.jpg", credito: "Pierre Curie, fotografia de Dujardin (cerca de 1906). Domínio público, via Wikimedia Commons.",
    resumo: "Físico francês. Antes da radioatividade, estudou cristais e magnetismo. Juntou-se a Marie Curie na investigação dos minerais de urânio.",
    contrib: ["Descobriu, com Jacques Curie, a piezoeletricidade (1880).", "Estudou o magnetismo e a temperatura (lei de Curie).", "Descobriu, com Marie Curie, o polônio e o rádio (1898)."],
    contexto: "Os aparelhos de medição que ele e o irmão criaram foram essenciais para medir a fraca corrente produzida pela radiação.",
    curio: "Morreu em 1906, em Paris, atropelado por uma carruagem.",
    marcos: [["1880", "piezoeletricidade, com Jacques Curie"], ["1898", "polônio e rádio, com Marie Curie"], ["1903", "Nobel de Física"]], un: ["historia"], ref: ["nobel"] },
  { id: "rutherford", nome: "Ernest Rutherford", vida: "1871–1937", pais: "Nova Zelândia", foto: "img/cientistas/rutherford.jpg", credito: "Ernest Rutherford, fotografia de 1908. Domínio público, via Wikimedia Commons.",
    resumo: "Físico neozelandês que trabalhou no Canadá e na Inglaterra. É considerado o pai da física nuclear.",
    contrib: ["Distinguiu as radiações α e β (1899).", "Explicou, com Soddy, o decaimento como transmutação de elementos (1902).", "Propôs o núcleo atômico (1911).", "Realizou a primeira transmutação provocada e identificou o próton (1919)."],
    contexto: "No experimento da folha de ouro, feito por Geiger e Marsden sob sua direção, algumas partículas α voltavam para trás: o átomo tinha um núcleo pequeno e denso.",
    curio: "Ganhou o Nobel de Química de 1908, embora se considerasse físico. O elemento rutherfórdio (Z = 104) leva o seu nome.",
    marcos: [["1899", "radiações α e β"], ["1902", "transmutação, com Soddy"], ["1908", "Nobel de Química"], ["1911", "o núcleo atômico"], ["1919", "o próton e a primeira transmutação provocada"]], un: ["historia", "alfa", "nucleo"], ref: ["nobel"] },
  { id: "soddy", nome: "Frederick Soddy", vida: "1877–1956", pais: "Inglaterra", foto: "img/cientistas/soddy.jpg", credito: "Frederick Soddy, fotografia de 1921 (autor desconhecido). Domínio público, via Wikimedia Commons.",
    resumo: "Químico inglês. Trabalhou com Rutherford no Canadá e, depois, estudou a química dos elementos radioativos na Escócia.",
    contrib: ["Explicou, com Rutherford, o decaimento como transmutação (1902).", "Propôs o conceito de isótopo (1913).", "Formulou, como Kasimir Fajans, as leis do deslocamento radioativo (1913)."],
    contexto: "Percebeu que substâncias de massas diferentes produzidas nas séries eram quimicamente inseparáveis: ocupavam o mesmo lugar na tabela.",
    curio: "A palavra isótopo foi sugerida a ele pela médica Margaret Todd: em grego, quer dizer \"mesmo lugar\".",
    marcos: [["1902", "transmutação, com Rutherford"], ["1913", "isótopos e leis do deslocamento"], ["1921", "Nobel de Química"]], un: ["soddy-1", "soddy-2", "isotopos"], ref: ["soddy", "nobel"] },
  { id: "chadwick", nome: "James Chadwick", vida: "1891–1974", pais: "Inglaterra", foto: "img/cientistas/chadwick.jpg", credito: "James Chadwick na Conferência Solvay de 1933 (recorte). Domínio público, via Wikimedia Commons.",
    resumo: "Físico inglês, aluno e colaborador de Rutherford em Cambridge.",
    contrib: ["Descobriu o nêutron (1932)."],
    contexto: "Outros grupos tinham observado uma radiação penetrante ao bombardear berílio com α e a interpretaram como raios γ; Chadwick mostrou que eram partículas neutras com massa próxima à do próton.",
    curio: "Recebeu o Nobel de Física de 1935. A descoberta do nêutron abriu o caminho para a fissão nuclear.",
    marcos: [["1932", "descoberta do nêutron"], ["1935", "Nobel de Física"]], un: ["neutrons", "historia"], ref: ["nobel"] },
  { id: "joliot", nome: "Irène e Frédéric Joliot-Curie", vida: "1897–1956 e 1900–1958", pais: "França", foto: "img/cientistas/joliot.jpg", credito: "Irène Joliot-Curie (foto de K. G. D. Horovitz, 1932) e Frédéric Joliot-Curie (foto do Studio Harcourt, 1948), lado a lado. Domínio público, via Wikimedia Commons.",
    resumo: "Casal de físicos e químicos franceses. Irène era filha de Marie e Pierre Curie; Frédéric foi assistente de Marie Curie.",
    contrib: ["Descobriram a radioatividade artificial (1934), bombardeando alumínio com partículas α e obtendo fósforo-30, radioativo."],
    contexto: "A descoberta mostrou que era possível produzir radionuclídeos em laboratório, base da medicina nuclear moderna.",
    curio: "Receberam juntos o Nobel de Química de 1935. Com eles, a família Curie somou cinco prêmios Nobel.",
    marcos: [["1934", "radioatividade artificial"], ["1935", "Nobel de Química"]], un: ["artificial", "historia"], ref: ["nobel"] },
  { id: "meitner", nome: "Lise Meitner", vida: "1878–1968", pais: "Áustria", foto: "img/cientistas/meitner.jpg", credito: "Lise Meitner dando aula na Universidade Católica da América, em Washington (acervo da Smithsonian Institution). Domínio público, via Wikimedia Commons.",
    resumo: "Física austríaca. Trabalhou por cerca de trinta anos em Berlim com Otto Hahn. Em 1938, por ser de origem judaica, precisou deixar a Alemanha nazista.",
    contrib: ["Identificou, com Hahn, o protactínio-231 (1918).", "Explicou, com seu sobrinho Otto Frisch, a fissão nuclear (1939), usando a equivalência massa-energia."],
    contexto: "Exilada na Suécia, recebeu por cartas os resultados de Hahn e Strassmann e entendeu que o núcleo de urânio tinha se partido.",
    curio: "Não recebeu o Nobel pela fissão. O elemento meitnério (Z = 109) a homenageia.",
    marcos: [["1918", "protactínio-231, com Hahn"], ["1939", "explicação da fissão, com Frisch"]], un: ["fissao", "massa-energia"], ref: ["nobel"] },
  { id: "hahn", nome: "Otto Hahn", vida: "1879–1968", pais: "Alemanha", foto: "img/cientistas/hahn.jpg", credito: "Otto Hahn, fotografia da Fundação Nobel (1944). Domínio público, via Wikimedia Commons.",
    resumo: "Químico alemão, especialista em química de elementos radioativos.",
    contrib: ["Observou, com Fritz Strassmann, que o urânio bombardeado com nêutrons produzia bário (dezembro de 1938)."],
    contexto: "Os resultados químicos eram claros, mas a interpretação física, a de que o núcleo se partia, veio de Meitner e Frisch.",
    curio: "Recebeu o Nobel de Química de 1944, sozinho.",
    marcos: [["1938", "observação da fissão, com Strassmann"], ["1944", "Nobel de Química"]], un: ["fissao"], ref: ["nobel"] },
  { id: "fermi", nome: "Enrico Fermi", vida: "1901–1954", pais: "Itália", foto: "img/cientistas/fermi.jpg", credito: "Enrico Fermi, fotografia do Departamento de Energia dos Estados Unidos (entre 1943 e 1949). Domínio público, via Wikimedia Commons.",
    resumo: "Físico italiano, igualmente forte na teoria e na experiência. Emigrou para os Estados Unidos em 1938.",
    contrib: ["Propôs uma teoria do decaimento β com o neutrino (1933–1934).", "Produziu radioatividade bombardeando núcleos com nêutrons e mostrou o efeito dos nêutrons lentos (1934).", "Dirigiu o primeiro reator nuclear, o Chicago Pile-1, que manteve a primeira reação em cadeia controlada (1942)."],
    contexto: "Ao receber o Nobel em Estocolmo, em 1938, seguiu com a família para os Estados Unidos, deixando a Itália fascista.",
    curio: "Recebeu o Nobel de Física de 1938. O elemento férmio (Z = 100) e a partícula férmion levam o seu nome.",
    marcos: [["1934", "radioatividade induzida por nêutrons"], ["1938", "Nobel de Física"], ["1942", "primeira reação em cadeia controlada"]], un: ["fissao", "beta-menos"], ref: ["nobel"] },
  { id: "lattes", nome: "César Lattes", vida: "1924–2005", pais: "Brasil", foto: "img/cientistas/lattes.jpg", credito: "César Lattes, fotografia de 1954 (autor desconhecido). Domínio público, via Wikimedia Commons.",
    resumo: "Físico brasileiro, nascido em Curitiba. É um dos cientistas mais importantes da história do Brasil.",
    contrib: ["Participou da descoberta do méson pi (píon) nos raios cósmicos, com Giuseppe Occhialini e Cecil Powell, usando emulsões fotográficas expostas no monte Chacaltaya, na Bolívia (1947).", "Detectou, com Eugene Gardner, píons produzidos artificialmente no acelerador de Berkeley, nos Estados Unidos (1948).", "Ajudou a fundar o Centro Brasileiro de Pesquisas Físicas (CBPF), em 1949."],
    contexto: "O píon era a partícula prevista por Hideki Yukawa para explicar a força nuclear forte, que mantém o núcleo unido.",
    curio: "O Nobel de Física de 1950 foi dado a Powell pelo método das emulsões. A plataforma de currículos do CNPq, a Plataforma Lattes, leva o seu nome.",
    marcos: [["1947", "descoberta do píon nos raios cósmicos"], ["1948", "píons artificiais em Berkeley"], ["1949", "fundação do CBPF"]], un: ["nucleo"], ref: ["nobel"] }
];

/* o jogo: cada rodada é um marco, com quatro nomes para escolher */
export const DESCOBERTAS = [
  ["Descobriu os raios X, em 1895.", "rontgen"], ["Descobriu a radiação emitida pelo urânio, em 1896.", "becquerel"],
  ["Criou o termo radioatividade.", "mcurie"], ["Ganhou o Nobel em Física e em Química.", "mcurie"], ["Descobriu a piezoeletricidade com o irmão Jacques.", "pcurie"],
  ["Propôs o núcleo atômico, em 1911.", "rutherford"], ["Distinguiu as radiações α e β, em 1899.", "rutherford"],
  ["Propôs o conceito de isótopo, em 1913.", "soddy"], ["Descobriu o nêutron, em 1932.", "chadwick"],
  ["Descobriram a radioatividade artificial, em 1934.", "joliot"], ["Explicou a fissão nuclear com Otto Frisch, em 1939.", "meitner"],
  ["Observou com Strassmann que o urânio bombardeado produzia bário.", "hahn"], ["Dirigiu a primeira reação em cadeia controlada, em 1942.", "fermi"],
  ["Participou da descoberta do píon nos raios cósmicos, em 1947.", "lattes"], ["Ajudou a fundar o CBPF, no Rio de Janeiro.", "lattes"]
];

const ini = n => / e /.test(n) ? n.split(" e ").map(p => p[0]).join("") : n.split(" ").filter(p => /^[A-ZÀ-Ý]/.test(p)).map(p => p[0]).slice(0, 2).join("");
const nomeU = id => (UNIDADES.find(u => u.id === id) || {}).t || id;
function embaralhar(l, s){ const a = l.slice(); let x = s || 1; for (let i = a.length - 1; i > 0; i--) { x = (x * 16807) % 2147483647; const j = x % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export function montar(el, ctx){
  const linha = CIENTISTAS.flatMap(c => c.marcos.map(([a, t]) => [a, t, c])).sort((a, b) => a[0].localeCompare(b[0]));
  el.innerHTML = `<div class="cab"><h1>Cientistas</h1><p>Quem descobriu a radioatividade e explicou o núcleo, em ordem no tempo. Cada ficha liga às unidades da Jornada em que a descoberta aparece. No fim, teste a memória no jogo.</p></div>
    <section class="painel"><h2>Linha do tempo</h2><ol class="ci-linha">${linha.map(([a, t, c]) => `<li><b>${a}</b><span>${esc(t[0].toUpperCase() + t.slice(1))} · <a href="#ci-${c.id}" data-ci="${c.id}">${esc(c.nome)}</a></span></li>`).join("")}</ol></section>
    <div class="ci-lista">${CIENTISTAS.map(c => `<article class="painel ci-card" id="ci-${c.id}" tabindex="-1" aria-labelledby="ci-${c.id}-t">
      <div class="ci-top">${c.foto ? `<figure class="ci-foto"><img src="${c.foto}" alt="Retrato de ${esc(c.nome)}" width="120" height="150" loading="lazy"><figcaption>${esc(c.credito)}</figcaption></figure>` : `<div class="ci-ini" aria-hidden="true">${ini(c.nome)}</div>`}
        <div><h2 id="ci-${c.id}-t">${esc(c.nome)}</h2><p class="dica">${esc(c.vida)} · ${esc(c.pais)}</p><p>${esc(c.resumo)}</p></div></div>
      <h3>Contribuições</h3><ul>${c.contrib.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
      <h3>Contexto</h3><p>${esc(c.contexto)}</p>
      <aside class="bl-curio"><b>Curiosidade</b><p>${esc(c.curio)}</p></aside>
      <p class="ci-un"><b>Na Jornada:</b> ${c.un.map(id => `<a href="#/unidade/${id}">${esc(nomeU(id))}</a>`).join(" · ")}</p>
      <details><summary>Referências</summary><ul class="refs">${c.ref.map(k => `<li>${esc(REFS[k] || k)}</li>`).join("")}</ul></details>
      ${c.foto ? "" : `<p class="dica">Retrato: será incluído depois de conferida a licença de uso de uma imagem.</p>`}</article>`).join("")}</div>
    <section class="painel ci-jogo" id="ciJogo" aria-labelledby="ciJT"><h2 id="ciJT">Quem fez essa descoberta?</h2><p>Oito rodadas. Escolha quem fez cada descoberta.</p><div id="ciQ"></div></section>`;
  $$("[data-ci]", el).forEach(a => a.onclick = e => { e.preventDefault(); const c = $("#ci-" + a.dataset.ci, el); c.scrollIntoView(); c.focus({ preventScroll: true }); });

  let semente = Date.now() % 2147483646 + 1, rod, i, certas;
  const novo = () => { semente = (semente * 48271) % 2147483647; rod = embaralhar(DESCOBERTAS, semente).slice(0, 8); i = 0; certas = 0; vez(); };
  const vez = () => {
    const Q = $("#ciQ", el);
    if (i >= rod.length && certas >= 6 && ctx) ctx.progresso.conquistar("des", "cientistas:jogo");
    if (i >= rod.length) { Q.innerHTML = `<div class="ret ${certas >= 6 ? "ok" : "erro"}" role="status"><p><b>${certas} de ${rod.length} certas.</b> ${certas === rod.length ? "Excelente!" : certas >= 6 ? "Muito bem." : "Releia as fichas acima e tente de novo."}</p></div><p><button type="button" class="btn pri" id="ciDe">Jogar de novo</button></p>`; $("#ciDe", el).onclick = novo; $("#ciDe", el).focus(); return; }
    const [t, certo] = rod[i], outros = embaralhar(CIENTISTAS.filter(c => c.id !== certo), semente + i).slice(0, 3), ops = embaralhar([CIENTISTAS.find(c => c.id === certo), ...outros], semente + 7 * i);
    Q.innerHTML = `<p class="dica">Rodada ${i + 1} de ${rod.length} · ${certas} certas</p><p class="q-p">${esc(t)}</p><div class="ops" role="group" aria-label="Quem fez">${ops.map(c => `<button type="button" class="op" data-c="${c.id}">${esc(c.nome)}</button>`).join("")}</div><div class="bl-r" aria-live="polite"></div>`;
    $$("[data-c]", Q).forEach(b => b.onclick = () => {
      const ok = b.dataset.c === certo, C = CIENTISTAS.find(c => c.id === certo); if (ok) certas++;
      $$("[data-c]", Q).forEach(x => { x.disabled = true; if (x.dataset.c === certo) x.classList.add("certa"); }); if (!ok) b.classList.add("errada");
      $(".bl-r", Q).innerHTML = `<div class="ret ${ok ? "ok" : "erro"}"><p>${ok ? "✔ Certo." : `Foi ${esc(C.nome)}.`} ${esc(C.vida)}, ${esc(C.pais)}.</p></div><p><button type="button" class="btn pri peq" id="ciProx">${i + 1 < rod.length ? "Próxima" : "Ver resultado"}</button></p>`;
      $("#ciProx", el).onclick = () => { i++; vez(); }; $("#ciProx", el).focus();
    });
  };
  novo();
  /* cientista explorado (XP da V8.0): a ficha ficou visível por dois segundos */
  let io = null;
  if (ctx && "IntersectionObserver" in window) {
    const t0 = new Map();
    io = new IntersectionObserver(es => es.forEach(e => { const id = e.target.id.slice(3);
      if (e.isIntersecting) t0.set(id, setTimeout(() => { ctx.progresso.conquistar("cie", id); io.unobserve(e.target); }, 2000));
      else clearTimeout(t0.get(id)); }), { threshold: 0.35 });
    el.querySelectorAll(".ci-card").forEach(c => io.observe(c));
  }
  return { desmontar(){ if (io) io.disconnect(); } };
}
