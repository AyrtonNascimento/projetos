/* =========================================================
   LABQUIM · dados dos desafios (originais)
   CENARIOS = missões do "Monte a Bancada" · DICAS = dicas de segurança do Prof.
   O administrador pode editar as duas listas no painel (editar.html); a versão editada vem de
   api/projeto-conteudo.php?p=labquim (listas.bancadas / listas.dicas) e substitui estas, sem apagar este arquivo.
   ========================================================= */
const CENARIOS = [
  { id:"vacuo", emoji:"🌀", titulo:"Filtração a vácuo", nivel:"Fácil",
    missao:"Vocês precisam separar, rapidamente, cristais que estão em um líquido, usando uma bomba de vácuo.",
    certos:{ "funil-buchner":"Sustenta o papel de filtro sobre a placa perfurada.", "kitassato":"Recebe o filtrado e se liga ao vácuo pela saída lateral.", "papel-filtro":"Retém os cristais e deixa o líquido passar." },
    errados:{ "funil-vidro":"Serve para filtração simples (por gravidade), mais lenta e sem vácuo.", "bequer":"Não tem saída lateral para o vácuo e não aguenta a diferença de pressão.", "balao-volumetrico":"Serve para preparar soluções exatas, não para filtrar.", "bico-bunsen":"Esta separação não precisa de aquecimento." },
    dica:"Büchner + kitassato: a dupla clássica da filtração a vácuo." },
  { id:"aquecer", emoji:"🔥", titulo:"Aquecer água na chama", nivel:"Fácil",
    missao:"Aqueçam 100 mL de água com o bico de Bunsen, com segurança e sem quebrar a vidraria.",
    certos:{ "bico-bunsen":"Fonte de calor.", "tripe":"Apoia a tela sobre a chama.", "tela":"Distribui o calor e protege o vidro.", "bequer":"Recipiente de vidro borossilicato que pode ser aquecido." },
    errados:{ "balao-volumetrico":"Aquecer faz o balão volumétrico perder a calibração.", "proveta":"A proveta não vai ao fogo: pode trincar e perde a calibração.", "kitassato":"As paredes grossas trincam com o calor.", "pinca-madeira":"Serve para segurar tubos de ensaio, não béqueres.", "placa-petri":"Vidro fino ou plástico: não vai à chama." },
    dica:"Vidro na chama direta? Quase nunca. Use a tela de aquecimento." },
  { id:"titulacao", emoji:"🎯", titulo:"Titulação ácido-base", nivel:"Médio",
    missao:"Montem a aparelhagem para descobrir a concentração de um ácido gotejando uma base de concentração conhecida.",
    certos:{ "bureta":"Libera a base gota a gota e mede o volume gasto com precisão.", "erlenmeyer":"Recebe o ácido; o formato cônico deixa agitar sem respingar.", "suporte":"Sustenta toda a montagem.", "garra":"Prende a bureta ao suporte." },
    errados:{ "bequer":"Agitando o béquer o líquido respinga. O Erlenmeyer, cônico, evita perdas.", "proveta":"Não tem precisão para medir o volume gasto gota a gota.", "funil-bromo":"Serve para separar líquidos imiscíveis.", "cadinho":"É para calcinar sólidos em alta temperatura." },
    dica:"O ponto de viragem do indicador pode acontecer com uma única gota." },
  { id:"agua-oleo", emoji:"💧", titulo:"Separar água e óleo", nivel:"Médio",
    missao:"Uma mistura de água e óleo precisa ser separada em dois recipientes diferentes.",
    certos:{ "funil-bromo":"Separa líquidos imiscíveis: a fase de baixo sai pela torneira.", "suporte":"Base da montagem.", "argola":"Sustenta o funil de separação.", "bequer":"Recolhe a fase que escoa." },
    errados:{ "funil-buchner":"A filtração separa sólido de líquido, não dois líquidos.", "papel-filtro":"Não separa dois líquidos: os dois o atravessariam ou o molhariam.", "bico-bunsen":"Não é preciso aquecer.", "almofariz":"Serve para triturar sólidos." },
    dica:"Quem é mais denso fica embaixo e sai primeiro." },
  { id:"solucao", emoji:"⚖️", titulo:"Solução de concentração exata", nivel:"Difícil",
    missao:"Preparem 100,00 mL de uma solução com concentração exata a partir de um sólido.",
    certos:{ "balanca":"Mede a massa do soluto com precisão de 0,0001 g.", "vidro-relogio":"Recipiente para pesar o sólido, sem tocar o prato.", "espatula":"Transfere o sólido do frasco.", "balao-volumetrico":"Garante o volume final exato.", "pisseta":"Completa o volume até o traço, gota a gota." },
    errados:{ "proveta":"Não tem precisão suficiente para uma concentração exata.", "bico-bunsen":"Aquecer não faz parte do preparo e descalibraria o balão.", "funil-bromo":"É para separar líquidos.", "tubo-ensaio":"É para reações pequenas e qualitativas." },
    dica:"Concentração exata pede massa exata (balança analítica) e volume exato (balão volumétrico)." },
  { id:"calcinacao", emoji:"🌋", titulo:"Calcinação de uma amostra", nivel:"Difícil",
    missao:"Aqueçam um sólido a mais de 800 °C para queimar a matéria orgânica e medir as cinzas.",
    certos:{ "cadinho":"Porcelana refratária que aguenta a chama forte.", "triangulo":"Apoia o cadinho sobre o tripé.", "tripe":"Sustenta o triângulo sobre a chama.", "bico-bunsen":"Fonte de calor intensa.", "pinca-metalica":"No modelo tenaz (longo), retira o cadinho quente com segurança." },
    errados:{ "pinca-madeira":"A madeira queimaria em contato com o cadinho em brasa.", "bequer":"O vidro não aguenta temperaturas tão altas.", "dessecador":"É usado depois, para esfriar sem umidade. Não faz parte da montagem do aquecimento.", "placa-petri":"Não suporta chama." },
    dica:"Depois de calcinar: esfriar no dessecador e só então pesar." },
  { id:"destilacao", emoji:"♨️", titulo:"Destilação simples", nivel:"Desafio",
    missao:"Separem a água do sal de uma solução salina, recolhendo a água pura.",
    certos:{ "balao-destilacao":"Contém a mistura; a saída lateral leva o vapor.", "condensador":"Resfria o vapor e o transforma em líquido.", "manta":"Aquece o balão de forma uniforme.", "suporte":"Sustenta a montagem.", "garra":"Prende o balão e o condensador.", "erlenmeyer":"Recolhe o destilado." },
    errados:{ "funil-buchner":"Filtração não separa um sal dissolvido na água.", "kitassato":"É para filtração a vácuo.", "funil-bromo":"Separa líquidos imiscíveis, e aqui só há um líquido.", "cadinho":"É para calcinar sólidos." },
    dica:"Água entra por baixo do condensador e sai por cima!" },
  { id:"epi", emoji:"🥽", titulo:"Segurança em primeiro lugar", nivel:"Fácil",
    missao:"Vocês vão diluir um ácido concentrado que solta vapores irritantes. Escolham os EPIs.",
    certos:{ "oculos":"Protegem os olhos de respingos.", "luvas":"Evitam o contato do ácido com a pele.", "mascara":"Um respirador com filtro químico protege dos vapores (máscara cirúrgica não basta!)." },
    errados:{ "pinca-madeira":"É instrumento de laboratório, não equipamento de proteção individual.", "estante":"Organiza tubos, não protege você.", "conta-gotas":"É material de laboratório, não EPI." },
    dica:"Regra de ouro: coloque o ÁCIDO na ÁGUA, nunca o contrário. E de preferência na capela!" }
];

const DICAS = [
  "Óculos de proteção o tempo todo, mesmo quando você só está observando.",
  "Nunca pipete com a boca: use a pera ou o pipetador.",
  "Ácido na água, nunca água no ácido!",
  "Cabelo preso, calçado fechado e jaleco abotoado.",
  "Vidraria volumétrica não vai ao fogo nem à estufa: ela perde a calibração.",
  "Ao aquecer um tubo de ensaio, aponte a boca para longe de todos.",
  "Não coma, não beba e não leve as mãos ao rosto no laboratório.",
  "Viu vidro trincado? Separe e avise o professor. Não use!",
  "Leia o rótulo duas vezes antes de usar qualquer reagente.",
  "Centrífuga desbalanceada é perigosa: tubos iguais em posições opostas."
];
