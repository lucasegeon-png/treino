"use strict";
/* Catálogo de exercícios
   t: w = carga+reps | r = reps | t = tempo (s) | c = carregar (kg + m) | k = cardio (min)
   img: slug das ilustrações (pasta ex/) | svg: animação própria (ver CUSTOM_SVG) */
const EX = {
  cat:{n:"Gato-camelo",img:"cat-cow-stretch",t:"r",m:["Coluna","Mobilidade"],yt:"gato camelo mobilidade coluna",cue:"Em quatro apoios, alterne arredondar e estender a coluna devagar, sem forçar o fim do movimento."},
  hipflex:{gif:"Mobilidade/Alongamento dos flexores de quadril ajoelhado",n:"Flexor do quadril",img:"kneeling-hip-flexor-stretch",t:"t",m:["Flexores do quadril"],yt:"alongamento flexor do quadril meio ajoelhado",cue:"Meio ajoelhado. Contraia o glúteo da perna de trás e leve o quadril à frente sem arquear a lombar. 30 s por lado."},
  openbook:{gif:"Mobilidade/Rotação do corpo superior deitado",n:"Rotação torácica (open book)",svg:"openbook",t:"r",m:["Coluna torácica"],yt:"open book rotação torácica mobilidade",cue:"Deitado de lado, joelhos a 90°. Abra o braço de cima acompanhando com o olhar. Gire a parte de cima das costas, não a lombar."},
  hip9090:{gif:"Mobilidade/Alongamento de quadril 90-90",n:"90/90 de quadril",svg:"hip9090",t:"r",m:["Quadril"],yt:"90 90 mobilidade quadril",cue:"Sentado com as duas pernas em 90°, gire os joelhos de um lado para o outro mantendo o tronco alto."},
  curlup:{n:"Curl-up de McGill",svg:"curlup",t:"r",m:["Reto abdominal","Estabilidade"],yt:"curl up McGill big 3",cue:"Deitado, uma perna dobrada, mãos sob a lombar. Eleve só cabeça e ombros alguns centímetros e segure 8 s. A lombar não se mexe."},
  sideplank:{n:"Prancha lateral",img:"side-plank",t:"t",m:["Quadrado lombar","Oblíquos"],yt:"prancha lateral McGill",cue:"Apoio no antebraço e nos joelhos (ou pés), corpo em linha reta, quadril alto. Respire normalmente. Faça os dois lados."},
  birddog:{gif:"Funcional e HIT/Quadrúpede com elevação de braço e perna contralateral",n:"Bird dog",img:"bird-dog",t:"r",m:["Eretores","Glúteo","Estabilidade"],yt:"bird dog exercício McGill",cue:"Em quatro apoios, estenda braço e perna opostos e segure 8 s sem girar o quadril nem arquear a lombar."},
  suitcase:{gif:"Crossfit/Caminhada com Halteres",n:"Carregamento unilateral",img:"farmer-carry",t:"c",m:["Quadrado lombar","Oblíquos","Pegada"],yt:"suitcase carry exercício",cue:"Peso em UMA mão só (a ilustração mostra as duas). Caminhe com o tronco reto, sem inclinar para o lado do peso. Troque de mão."},
  pallof:{n:"Pallof press",img:"pallof-press",t:"w",m:["Core","Anti-rotação"],yt:"pallof press execução",cue:"De lado para a polia, mãos no peito. Estenda os braços resistindo à rotação, segure 2 s e volte."},
  deadbug:{n:"Dead bug",img:"dead-bug",t:"r",m:["Core profundo","Transverso"],yt:"dead bug exercício execução",cue:"Deitado, braços para cima e joelhos a 90°. Solte o ar enquanto estende braço e perna opostos devagar, mantendo a lombar colada no chão. Volte e troque de lado."},
  breath90:{n:"Respiração 90/90",svg:"breath90",t:"r",m:["Diafragma","Transverso","Assoalho pélvico"],yt:"respiração 90 90 diafragmática deitado",cue:"Deitado, pés na parede ou no banco com quadril e joelhos a 90°. Inspire pelo nariz abrindo as costelas para os lados. Solte o ar devagar pela boca até sentir a parte baixa da barriga firmar e o assoalho pélvico subir de leve. Lombar encostada, sem prender o ar."},
  heelslide:{n:"Deslize de calcanhar",svg:"heelslide",t:"r",m:["Transverso","Core profundo"],yt:"heel slide ativação transverso abdominal",cue:"Deitado, joelhos dobrados. Firme de leve a parte baixa da barriga (cerca de 30% da força) sem prender o ar. Deslize um calcanhar até esticar a perna e volte, sem a pelve girar nem a lombar sair do chão. Alterne os lados."},
  bearhold:{n:"Prancha urso",svg:"bearhold",t:"t",m:["Transverso","Anti-extensão"],yt:"bear plank hold prancha urso",cue:"Em quatro apoios, mãos sob os ombros e joelhos sob o quadril. Tire os joelhos 2 a 3 cm do chão e segure com a coluna neutra, respirando curto pelo nariz. Se a lombar afundar, apoie os joelhos e recomece."},
  bridgemarch:{gif:"Funcional e HIT/Ponte de Glúteos",n:"Ponte com marcha",svg:"bridgemarch",t:"r",m:["Glúteo","Multífidos","Anti-rotação"],yt:"ponte com marcha glúteo estabilidade",cue:"Suba em ponte. Com o quadril alto e nivelado, tire um pé do chão alguns centímetros e troque, como uma marcha lenta (o GIF mostra só a ponte). A pelve não pode cair para o lado da perna que sobe."},
  hollowmod:{n:"Hollow ajustado",svg:"hollowmod",t:"t",m:["Transverso","Reto abdominal","Anti-extensão"],yt:"hollow hold joelhos dobrados regressão",cue:"Deitado, lombar colada no chão, joelhos dobrados no ar e braços à frente. Tire só os ombros do chão e segure respirando. Se a lombar descolar, aproxime os joelhos do peito. Estique as pernas só quando ficar fácil."},
  incDb:{gif:"Peitoral/Supino Inclinado com Halteres",n:"Supino inclinado halteres",img:"incline-dumbbell-press",t:"w",m:["Peitoral superior","Ombro","Tríceps"],yt:"supino inclinado com halteres execução",cue:"Banco a ~30°, escápulas encaixadas, desça até a linha do peito, pés firmes no chão."},
  machBench:{gif:"Peitoral/Supino Reto na Máquina",n:"Supino máquina",img:"machine-chest-press",t:"w",m:["Peitoral","Tríceps"],yt:"supino máquina execução",cue:"Ajuste o banco para a pegada ficar na linha do meio do peito. Costas apoiadas o tempo todo."},
  machShoulder:{gif:"Ombros/Desenvolvimento de ombro na máquina",n:"Desenvolvimento máquina",img:"machine-shoulder-press",t:"w",m:["Ombro","Tríceps"],yt:"desenvolvimento máquina sentado execução",cue:"Costas coladas no encosto. Não arqueie a lombar para empurrar."},
  latRaise:{gif:"Ombros/Elevação lateral de braços com halteres",n:"Elevação lateral",img:"lateral-raise",t:"w",m:["Deltoide lateral"],yt:"elevação lateral halteres execução",cue:"Cotovelos levemente flexionados, suba até a altura do ombro sem balançar o tronco."},
  rope:{gif:"Tríceps/Tríceps pulley corda",n:"Tríceps corda",img:"rope-tricep-pushdown",t:"w",m:["Tríceps"],yt:"tríceps corda polia execução",cue:"Cotovelos colados ao corpo, abra a corda no final do movimento."},
  legPress:{gif:"Pernas/Leg Press",n:"Leg press 45°",img:"leg-press",t:"w",m:["Quadríceps","Glúteo"],yt:"leg press 45 execução correta lombar",cue:"Desça só até o ponto em que o quadril ainda não descola do banco. A lombar fica apoiada o tempo todo."},
  split:{gif:"Pernas/Agachamento Búlgaro com Halteres",n:"Búlgaro com halteres",img:"bulgarian-split-squat",t:"w",m:["Quadríceps","Glúteo"],yt:"agachamento búlgaro halteres execução",cue:"Pé de trás no banco, tronco levemente à frente, desça controlando o joelho da frente. Registre a carga de cada halter."},
  legExt:{gif:"Pernas/Cadeira extensora",n:"Cadeira extensora",img:"leg-extension",t:"w",m:["Quadríceps"],yt:"cadeira extensora execução",cue:"Controle a descida em 2–3 s, segure 1 s no topo."},
  adductor:{gif:"Pernas/Máquina de Adução de Quadril",n:"Cadeira adutora",img:"hip-adduction-machine",t:"w",m:["Adutores"],yt:"cadeira adutora execução",cue:"Movimento controlado, sem bater as placas."},
  seatedCalf:{gif:"Panturrilhas/Elevação de Panturrilha Sentado com Alavanca",n:"Panturrilha sentado",img:"seated-calf-raise",t:"w",m:["Sóleo"],yt:"panturrilha sentado execução",cue:"Amplitude total: alongue embaixo, segure 1 s em cima."},
  latPull:{gif:"Costas/Puxada Alta",n:"Puxada frontal",img:"lat-pulldown",t:"w",m:["Dorsal","Bíceps"],yt:"puxada frontal execução",cue:"Peito alto, puxe a barra até a parte de cima do peito sem jogar o tronco para trás."},
  chestRow:{gif:"Costas/Remada Inclinada com Pegada Neutra com Halteres",n:"Remada com peito apoiado",img:"chest-supported-row",t:"w",m:["Dorsal","Romboides"],yt:"remada com apoio no peito execução",cue:"Peito apoiado no banco ou na máquina, o que tira a carga da lombar. Puxe com os cotovelos."},
  dbRow:{gif:"Costas/Serrote",n:"Remada unilateral",img:"one-arm-dumbbell-row",t:"w",m:["Dorsal"],yt:"remada unilateral halter execução",cue:"Mão e joelho no banco, coluna neutra, puxe o halter em direção ao quadril."},
  facePull:{gif:"Trapézio/Face Pull",n:"Face pull",img:"face-pull",t:"w",m:["Deltoide posterior","Manguito"],yt:"face pull execução",cue:"Corda na altura do rosto. Puxe abrindo as mãos e rodando os ombros para fora."},
  dbCurl:{gif:"Bíceps/Rosca bíceps com halteres",n:"Rosca com halteres",img:"bicep-curl",t:"w",m:["Bíceps"],yt:"rosca direta halteres execução",cue:"Cotovelos fixos, sem balançar o tronco."},
  hammer:{gif:"Bíceps/Rosca martelo",n:"Rosca martelo",img:"hammer-curl",t:"w",m:["Braquial","Bíceps"],yt:"rosca martelo execução",cue:"Pegada neutra, cotovelos fixos."},
  hipThrust:{gif:"Glúteos/Elevação Pélvica Com Barra",n:"Elevação pélvica",img:"hip-thrust",t:"w",m:["Glúteo"],yt:"elevação pélvica hip thrust execução",cue:"Escápulas no banco, queixo levemente para dentro. Suba contraindo o glúteo, sem arquear a lombar no topo."},
  lyingCurl:{gif:"Pernas/Mesa flexora",n:"Mesa flexora",img:"lying-leg-curl",t:"w",m:["Posteriores de coxa"],yt:"mesa flexora execução",cue:"Quadril colado no banco, controle a descida."},
  seatedCurl:{gif:"Pernas/Cadeira flexora",n:"Cadeira flexora",img:"seated-leg-curl",t:"w",m:["Posteriores de coxa"],yt:"cadeira flexora execução",cue:"Costas apoiadas, controle a volta."},
  backExt:{gif:"Eretor Lombar/Hiperextensão",n:"Extensão 45°",img:"glute-focused-back-extension",t:"r",m:["Glúteo","Eretores"],yt:"extensão lombar 45 graus glúteo execução",cue:"Só o peso do corpo. Suba até alinhar o tronco com as pernas, sem passar disso. Confirme com sua fisioterapeuta."},
  abductor:{gif:"Glúteos/Máquina de Abdução de Quadril",n:"Cadeira abdutora",img:"hip-abduction-machine",t:"w",m:["Glúteo médio"],yt:"cadeira abdutora execução",cue:"Tronco apoiado, abra com controle e segure 1 s."},
  lpCalf:{gif:"Panturrilhas/Elevação de Panturrilha no Leg Press",n:"Panturrilha no leg press",img:"leg-press-calf-raise",t:"w",m:["Gastrocnêmio"],yt:"panturrilha no leg press execução",cue:"Só a ponta dos pés na plataforma, amplitude total."},
  cableRow:{gif:"Costas/Remada Sentada com Cabo",n:"Remada baixa",img:"seated-row",t:"w",m:["Dorsal","Romboides"],yt:"remada baixa polia execução",cue:"Tronco parado e reto. Puxe com os cotovelos sem balançar."},
  incMach:{gif:"Peitoral/Supino inclinado na máquina",n:"Supino inclinado",img:"incline-bench-press",t:"w",m:["Peitoral superior"],yt:"supino inclinado máquina execução",cue:"Na máquina ou no smith. Costas apoiadas, empurre sem tirar as escápulas do banco."},
  neutralPull:{gif:"Costas/Puxada Alta com Triângulo",n:"Puxada pegada neutra",img:"close-grip-lat-pulldown",t:"w",m:["Dorsal"],yt:"puxada triângulo pegada neutra execução",cue:"Triângulo, puxe até o peito mantendo o tronco estável."},
  cableLat:{gif:"Ombros/Elevação lateral unilateral com cabo",n:"Elevação lateral no cabo",img:"cable-lateral-raise",t:"w",m:["Deltoide lateral"],yt:"elevação lateral no cabo execução",cue:"Suba até a altura do ombro, sem balançar o tronco."},
  cardio:{gif:"Cardio/Esteira com Inclinação",n:"Cardio zona 2",img:"treadmill-incline-walk",t:"k",m:["Cardio"],yt:"treino zona 2 o que é",cue:"Ritmo em que você ainda consegue conversar. Esteira inclinada ou elíptico; bicicleta só se não doer."}
};

// [chave, séries, alvo, descanso(s)]
// Mobilidade abre com respiração (diafragma, transverso e assoalho pélvico). Dias de pernas trocam o open book pelo 90/90.
const MOB = {
  up:[["breath90",1,"5 respirações",0],["cat",1,"8 reps",0],["hipflex",1,"30 s/lado",0],["openbook",1,"6/lado",0]],
  low:[["breath90",1,"5 respirações",0],["cat",1,"8 reps",0],["hipflex",1,"30 s/lado",0],["hip9090",1,"5/lado",0]]
};
// Core profundo: estabilidade e anti-movimento, sem abdominal de flexão repetida.
// 1 = controle motor · 2 = anti-extensão e lateral · 3 = anti-rotação e carga
const CORE = {
  1:[["heelslide",2,"8/lado",30],["deadbug",3,"6/lado",45],["birddog",2,"6/lado × 5 s",45]],
  2:[["bearhold",3,"20–30 s",45],["sideplank",2,"20–30 s/lado",45],["bridgemarch",2,"8/lado",45]],
  3:[["pallof",3,"10/lado",45],["hollowmod",3,"15–20 s",45],["suitcase",2,"30 m/lado",60]]
};
const PLAN_REV = 2; // muda quando a mobilidade/core padrão muda (o app oferece atualizar as rotinas salvas)
const DAYS = [
  {id:"A",wd:1,dia:"Seg",nome:"Peito, ombro e tríceps",tag:"Empurrar",mob:"up",core:1,main:[["incDb",3,"8–10",90],["machBench",3,"10–12",90],["machShoulder",3,"10",90],["latRaise",3,"12–15",60],["rope",3,"12",60]]},
  {id:"B",wd:2,dia:"Ter",nome:"Pernas · quadríceps",tag:"Pernas",mob:"low",core:2,main:[["legPress",4,"10",120],["split",3,"8/perna",90],["legExt",3,"12–15",60],["adductor",3,"12",60],["seatedCalf",3,"15",45]]},
  {id:"C",wd:3,dia:"Qua",nome:"Costas e bíceps",tag:"Puxar",mob:"up",core:3,main:[["latPull",3,"10",90],["chestRow",3,"10",90],["dbRow",3,"10",75],["facePull",3,"15",60],["dbCurl",3,"10",60],["hammer",2,"12",60]]},
  {id:"D",wd:4,dia:"Qui",nome:"Posterior e glúteo",tag:"Pernas",mob:"low",core:1,main:[["hipThrust",4,"8–10",120],["lyingCurl",3,"10–12",75],["seatedCurl",3,"12",60],["backExt",3,"12",60],["abductor",3,"15",45],["lpCalf",3,"15",45]]},
  {id:"E",wd:5,dia:"Sex",nome:"Superiores completo",tag:"Full upper",mob:"up",core:2,main:[["cableRow",3,"10",90],["incMach",3,"10",90],["neutralPull",3,"10",90],["cableLat",3,"12",60],["dbCurl",3,"12",45],["rope",3,"12",45]]}
];

/* Orientação padrão de cada exercício (editável no app) */
const NOTES = {
  cat:"Leve e sem dor, amplitude controlada", hipflex:"Leve, sem arquear a lombar", openbook:"Devagar, gire as costas, não a lombar", hip9090:"Leve e sem dor, tronco alto",
  curlup:"Segure 8 s, lombar parada", sideplank:"Quadril alto, respiração normal", birddog:"Lento, sem girar o quadril",
  suitcase:"Peso que dê para andar sem inclinar", pallof:"Resista à rotação, 2 s de pausa", deadbug:"Solte o ar ao estender, lombar colada",
  breath90:"Solte todo o ar, sem prender", heelslide:"Força leve na barriga, pelve parada", bearhold:"Joelhos a 2 cm do chão, respire",
  bridgemarch:"Quadril nivelado, troque devagar", hollowmod:"Pare se a lombar descolar",
  incDb:"Carga pesada, parar 1–2 reps antes da falha", machBench:"Carga moderada, 3 s na descida", machShoulder:"Carga moderada, costas no encosto",
  latRaise:"Carga leve, execução lenta", rope:"Última série até a falha",
  legPress:"Carga pesada, quadril sem descolar do banco", split:"Carga moderada, descida controlada", legExt:"Carga moderada, 1 s de pausa no topo",
  adductor:"Carga moderada, sem bater as placas", seatedCalf:"Pausa de 1 s embaixo e em cima",
  latPull:"Carga pesada, parar 1–2 reps antes da falha", chestRow:"Carga moderada, 3 s na descida", dbRow:"Carga moderada, coluna neutra",
  facePull:"Carga leve, foco na contração", dbCurl:"Carga moderada, sem balançar", hammer:"Última série até a falha",
  hipThrust:"Carga pesada, 1 s de pausa no topo", lyingCurl:"Carga moderada, 3 s na descida", seatedCurl:"Última série até a falha",
  backExt:"Sem carga, lento e controlado", abductor:"Carga moderada, 1 s de pausa", lpCalf:"Pausa de 1 s embaixo e em cima",
  cableRow:"Carga pesada, parar 1–2 reps antes da falha", incMach:"Carga moderada, 3 s na descida", neutralPull:"Carga moderada, peito alto",
  cableLat:"Carga leve, execução lenta", cardio:"Zona 2: dá para conversar"
};
function defaultPlan(){
  const it = (sec) => ([k,n,alvo,rest]) => ({k, sets:n, alvo, rest, note: NOTES[k]||"", sec});
  return DAYS.map(d => ({
    id:d.id, wd:d.wd, dia:d.dia, nome:d.nome, tag:d.tag,
    items:[...MOB[d.mob].map(it("mob")), ...CORE[d.core].map(it("core")), ...d.main.map(it("main")), it("cardio")(["cardio",1,"10 min",0])]
  }));
}
/* Troca só a mobilidade e o core de uma rotina salva pelos padrões atuais; musculação e cardio ficam como estão */
function refreshMobCore(day){
  const d = DAYS.find(x => x.id === day.id); if (!d) return false;
  const fresh = defaultPlan().find(x => x.id === d.id);
  const keep = day.items.filter(i => i.sec !== "mob" && i.sec !== "core");
  day.items = [...fresh.items.filter(i => i.sec === "mob" || i.sec === "core"), ...keep];
  return true;
}

/* Animações próprias (traço branco, CSS) para exercícios sem ilustração aberta */
const SVG_HEAD = (vb) => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round">`;
const CUSTOM_SVG = {
  breath90: SVG_HEAD("50 240 440 220") +
    '<path d="M40 422H472" stroke-width="3" opacity=".25"/>' +
    '<path d="M372 304H470V422" stroke-width="3" opacity=".35"/>' +
    '<circle cx="104" cy="394" r="26" stroke-width="9"/>' +
    '<path d="M140 398L296 398" stroke-width="22"/>' +
    '<path d="M164 400L210 414L262 410" stroke-width="10"/>' +
    '<path d="M296 396L306 296L414 296" stroke-width="13"/>' +
    '<g class="cs-br"><path d="M196 382Q236 350 276 382" stroke-width="8"/></g>' +
    '<g class="cs-air"><path d="M86 352q-12-10 0-20M70 356q-16-14 0-30" stroke-width="5"/></g>' +
    '</svg>',
  heelslide: SVG_HEAD("50 240 440 220") +
    '<path d="M40 422H472" stroke-width="3" opacity=".25"/>' +
    '<circle cx="104" cy="394" r="26" stroke-width="9"/>' +
    '<path d="M140 398L290 398" stroke-width="22"/>' +
    '<path d="M164 400L210 414L262 410" stroke-width="10"/>' +
    '<path d="M290 398L350 326L410 412" stroke-width="13" opacity=".55"/>' +
    '<g class="cs-pa"><path d="M290 398L346 330L404 412" stroke-width="13"/></g>' +
    '<g class="cs-pb"><path d="M290 398L384 404L470 410" stroke-width="13"/></g>' +
    '</svg>',
  bearhold: SVG_HEAD("60 220 420 230") +
    '<path d="M40 424H472" stroke-width="3" opacity=".25"/>' +
    '<circle cx="128" cy="292" r="26" stroke-width="9"/>' +
    '<path d="M166 306L332 306" stroke-width="22"/>' +
    '<path d="M172 310L172 422" stroke-width="10"/>' +
    '<path d="M332 310L336 404L430 418" stroke-width="13"/>' +
    '<g class="cs-gap"><path d="M318 414H354M318 424H354" stroke-width="4"/></g>' +
    '</svg>',
  bridgemarch: SVG_HEAD("50 200 440 260") +
    '<path d="M40 424H472" stroke-width="3" opacity=".25"/>' +
    '<circle cx="104" cy="396" r="26" stroke-width="9"/>' +
    '<path d="M140 402L292 334" stroke-width="22"/>' +
    '<path d="M150 406L200 418L250 418" stroke-width="10"/>' +
    '<path d="M292 334L376 304L398 422" stroke-width="13"/>' +
    '<g class="cs-pa"><path d="M292 334L380 312L410 422" stroke-width="13" opacity=".6"/></g>' +
    '<g class="cs-pb"><path d="M292 334L330 244L406 256" stroke-width="13"/></g>' +
    '</svg>',
  hollowmod: SVG_HEAD("60 230 430 220") +
    '<path d="M40 424H472" stroke-width="3" opacity=".25"/>' +
    '<path d="M300 404L356 330L438 346" stroke-width="13"/>' +
    '<g class="cs-ho"><path d="M300 404L186 386" stroke-width="22"/><circle cx="146" cy="366" r="26" stroke-width="9"/><path d="M186 386L262 352" stroke-width="10"/></g>' +
    '</svg>',
  curlup: SVG_HEAD("50 250 440 210") +
    '<path d="M40 420H472" stroke-width="3" opacity=".25"/>' +
    '<path d="M268 386L346 304L410 392" stroke-width="13"/><path d="M268 386L466 396" stroke-width="13"/>' +
    '<path d="M268 386L205 390" stroke-width="22"/>' +
    '<g class="cs-cu"><path d="M205 390L142 384" stroke-width="22"/><path d="M142 384L176 402L232 398" stroke-width="10"/><circle cx="100" cy="374" r="26" stroke-width="9"/></g>' +
    '</svg>',
  openbook: SVG_HEAD("40 190 430 260") +
    '<path d="M60 430H452" stroke-width="3" opacity=".25"/>' +
    '<path d="M330 360L300 420L410 420" stroke-width="13"/>' +
    '<path d="M152 368L330 360" stroke-width="22"/>' +
    '<path d="M150 378L172 424L250 424" stroke-width="10"/>' +
    '<g class="cs-ob"><path d="M152 366L215 404L280 400" stroke-width="10"/></g>' +
    '<g class="cs-obh"><circle cx="104" cy="358" r="26" stroke-width="9"/></g>' +
    '</svg>',
  hip9090: SVG_HEAD("70 100 372 350") +
    '<path d="M40 430H472" stroke-width="3" opacity=".25"/>' +
    '<circle cx="256" cy="150" r="26" stroke-width="9"/>' +
    '<path d="M256 190L256 330" stroke-width="22"/>' +
    '<path d="M256 206L210 266L218 316M256 206L302 266L294 316" stroke-width="10"/>' +
    '<g class="cs-pa"><path d="M246 336L122 372L172 424" stroke-width="13"/><path d="M266 336L322 412L212 420" stroke-width="13"/></g>' +
    '<g class="cs-pb"><path d="M244 336L190 412L300 420" stroke-width="13"/><path d="M266 336L390 372L340 424" stroke-width="13"/></g>' +
    '</svg>'
};
