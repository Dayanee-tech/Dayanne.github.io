const ARC=["O Louco","O Mago","A Sacerdotisa","A Imperatriz","O Imperador","O Hierofante","Os Enamorados","O Carro","A Força","O Eremita","A Roda da Fortuna","A Justiça","O Enforcado","A Morte","A Temperança","O Diabo","A Torre","A Estrela","A Lua","O Sol","O Julgamento","O Mundo"];
const EX=[
`# Olá, Arcano!
guardar nome = "viajante"
dizer "Olá, " + nome + "!"
buff nome "?"
dizer nome`,
`# Uma tiragem de três cartas
capítulo leitura(posição)
  tirar carta
  dizer posição + ": " + carta + " (" + sentido + ")"
fim

ler leitura("Passado")
ler leitura("Presente")
ler leitura("Futuro")

tirar carta
se numero > 11
  dizer "A última carta pesa: " + carta
senão
  dizer "A última carta é leve: " + carta
fim`,
`# Quanto aguenta uma maratona?
guardar energia = 10
episódios 5
  nerf energia 2
  dizer "Ep. " + ep + " — energia: " + energia
  se energia <= 4
    dizer "Hora de uma pausa e um chá"
    buff energia 3
  fim
fim
dizer "Fim da temporada. Energia final: " + energia`,
`# Uma quest com dado de 20 lados
capítulo atacar(força)
  guardar dado = sortear(20)
  se dado == 20
    devolver força * 2
  fim
  se dado < 5
    devolver 0
  fim
  devolver força
fim

guardar vida = 30
episódios 4
  guardar dano = atacar(6)
  nerf vida dano
  dizer "Rodada " + ep + ": dano " + dano + ", vida do chefe " + vida
  se vida <= 0
    dizer "Chefe derrotado!"
  fim
fim`];

const NAI=["Copas","Paus","Espadas","Ouros"],VAL=["Ás","2","3","4","5","6","7","8","9","10","Valete","Cavaleiro","Rainha","Rei"];
const DECK=ARC.map(n=>({n,s:"Arcano Maior"}));NAI.forEach(s=>VAL.forEach(v=>DECK.push({n:v+" de "+s,s})));
const LEN=["O Cavaleiro","O Trevo","O Navio","A Casa","A Árvore","As Nuvens","A Serpente","O Caixão","O Buquê","A Foice","O Chicote","Os Pássaros","A Criança","A Raposa","O Urso","A Estrela","A Cegonha","O Cão","A Torre","O Jardim","A Montanha","Os Caminhos","Os Ratos","O Coração","A Aliança","Os Livros","A Carta","O Homem","A Mulher","Os Lírios","O Sol","A Lua","A Chave","Os Peixes","A Âncora","A Cruz"].map(n=>({n,s:"Baralho Cigano"}));
const BUILT={sortear:n=>1+Math.floor(Math.random()*n),tamanho:l=>l.length,embaralhar:l=>l.slice().sort(()=>Math.random()-.5),escolher:l=>l[Math.floor(Math.random()*l.length)]};
EX.push(`# Minha estante
estante livros = ["Duna", "Berserk", "O Hobbit"]
empilhar livros "Sandman"
dizer "Tenho " + tamanho(livros) + " na estante"
cada livro em livros
  dizer "Lendo: " + livro
fim
dizer "Primeiro: " + livros[0]
dizer "Escolhi: " + escolher(livros)
dizer "Embaralhada: " + embaralhar(livros)`,
`# Tiragem de três cartas com o baralho completo
estante mesa = []
episódios 3
  tirar carta
  empilhar mesa carta
  dizer "Carta " + ep + ": " + carta + " [" + naipe + ", " + sentido + "]"
fim
dizer "Na mesa: " + mesa
dizer "A última foi arcano maior? " + (naipe == "Arcano Maior")`,
`# Gacha de personagens
estante banner = ["Kael", "Mira", "Tobi", "Luna", "Rex"]
guardar cristais = 30
guardar giros = 0
episódios 5
  se cristais >= 10
    nerf cristais 10
    buff giros 1
    gacha banner
    dizer "Giro " + giros + ": " + premio + " " + raridade
  senão
    dizer "Sem cristais!"
  fim
fim
dizer "Cristais restantes: " + cristais`,
`# Salvar, plot twist e isekai
guardar vida = 10
salvar jogo
nerf vida 7
dizer "Depois do chefe: " + vida
carregar jogo
dizer "Carreguei o save: " + vida

guardar herói = "Aiko"
plot twist herói
dizer herói

isekai
  guardar herói = "Aiko, o Slime"
  dizer herói
fim
dizer "De volta ao mundo real: " + herói`);
EX.push(`# Mesa de Baralho Cigano: passado, presente e futuro
capítulo casa(posição)
  tirar cigana
  dizer posição + " (carta " + numero + "): " + carta
fim

ler casa("Passado")
ler casa("Presente")
ler casa("Futuro")`);
const norm=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
class Ret{constructor(v){this.v=v}}
let steps,out,drawn,SAVE;

function parse(src){
  const L=src.split("\n").map((t,i)=>({t:t.trim(),n:i+1})).filter(l=>l.t&&!l.t.startsWith("#"));
  let i=0;
  function block(){
    const nodes=[];
    while(i<L.length){
      const {t,n}=L[i],m=t.match(/^(\S+)\s*(.*)$/),kw=norm(m[1]),rest=m[2];
      if(kw==="fim"){i++;return {nodes,end:"fim"}}
      if(kw==="senao"){i++;return {nodes,end:"senao"}}
      i++;
      if(kw==="dizer")nodes.push({k:"say",e:rest,n});
      else if(kw==="guardar"||kw==="estante"){const a=rest.match(/^(\S+)\s*=\s*(.+)$/);if(!a)throw err(n,"use: guardar nome = valor");nodes.push({k:"set",v:a[1],e:a[2],n})}
      else if(kw==="buff"||kw==="nerf"){const a=rest.match(/^(\S+)\s+(.+)$/);if(!a)throw err(n,"use: "+kw+" nome valor");nodes.push({k:kw,v:a[1],e:a[2],n})}
      else if(kw==="episodios"){const b=block();if(b.end!=="fim")throw err(n,"falta o fim");nodes.push({k:"loop",e:rest,b:b.nodes,n})}
      else if(kw==="se"){const b=block();let el=[];if(b.end==="senao"){const c=block();if(c.end!=="fim")throw err(n,"falta o fim");el=c.nodes}else if(b.end!=="fim")throw err(n,"falta o fim");nodes.push({k:"if",e:rest,b:b.nodes,el,n})}
      else if(kw==="capitulo"){const a=rest.match(/^([^\s(]+)\s*\(([^)]*)\)$/);if(!a)throw err(n,"use: capítulo nome(a, b)");const b=block();if(b.end!=="fim")throw err(n,"falta o fim");nodes.push({k:"def",name:a[1],ps:a[2].split(",").map(s=>s.trim()).filter(Boolean),b:b.nodes,n})}
      else if(kw==="devolver")nodes.push({k:"ret",e:rest,n});
      else if(kw==="ler")nodes.push({k:"expr",e:rest,n});
      else if(kw==="tirar")nodes.push({k:"draw",e:norm(rest),n});
      else if(kw==="empilhar"){const a=rest.match(/^(\S+)\s+(.+)$/);if(!a)throw err(n,"use: empilhar lista item");nodes.push({k:"push",v:a[1],e:a[2],n})}
      else if(kw==="cada"){const a=rest.match(/^(\S+)\s+em\s+(.+)$/);if(!a)throw err(n,"use: cada item em lista");const b=block();if(b.end!=="fim")throw err(n,"falta o fim");nodes.push({k:"each",v:a[1],e:a[2],b:b.nodes,n})}
      else if(kw==="isekai"){const b=block();if(b.end!=="fim")throw err(n,"falta o fim");nodes.push({k:"isekai",b:b.nodes,n})}
      else if(kw==="salvar")nodes.push({k:"save",n});
      else if(kw==="carregar")nodes.push({k:"load",n});
      else if(kw==="plot"){const a=rest.match(/^twist\s+(\S+)$/);if(!a)throw err(n,"use: plot twist nome");nodes.push({k:"twist",v:a[1],n})}
      else if(kw==="gacha")nodes.push({k:"gacha",e:rest,n});
      else throw err(n,"não conheço o comando “"+m[1]+"”");
    }
    return {nodes,end:"eof"};
  }
  const r=block();
  if(r.end!=="eof")throw err(0,"há um fim ou senão sobrando");
  return r.nodes;
}
function err(n,msg){const e=new Error(msg);e.ln=n;return e}

function ev(src,env,n){
  const js=src.replace(/("[^"]*"|[^"]+)/g,m=>m[0]==='"'?m:m
    .replace(/(?<![\w\u00C0-\u00FF])n[ãa]o(?![\w\u00C0-\u00FF])/g,"!")
    .replace(/(?<![\w\u00C0-\u00FF])e(?![\w\u00C0-\u00FF])/g,"&&")
    .replace(/(?<![\w\u00C0-\u00FF])ou(?![\w\u00C0-\u00FF])/g,"||")
    .replace(/(?<![\w\u00C0-\u00FF])verdade(?![\w\u00C0-\u00FF])/g,"true")
    .replace(/(?<![\w\u00C0-\u00FF])falso(?![\w\u00C0-\u00FF])/g,"false"));
  try{return new Function("env","with(env){return ("+js+")}")(env)}
  catch(e){throw err(n,e.name==="ReferenceError"?"variável desconhecida ("+e.message.split(" ")[0]+")":"expressão inválida")}
}
function setVar(env,name,val){let o=env;while(o&&!Object.prototype.hasOwnProperty.call(o,name))o=Object.getPrototypeOf(o);(o&&o!==Object.prototype?o:env)[name]=val}
function fmt(v){return Array.isArray(v)?v.map(fmt).join(", "):v===true?"verdade":v===false?"falso":String(v)}

function exec(nodes,env){
  for(const x of nodes){
    if(++steps>20000)throw err(x.n,"feitiço em loop infinito, interrompido");
    try{
      switch(x.k){
        case"say":out.push(fmt(ev(x.e,env,x.n)));break;
        case"set":setVar(env,x.v,ev(x.e,env,x.n));break;
        case"buff":setVar(env,x.v,ev(x.v,env,x.n)+ev(x.e,env,x.n));break;
        case"nerf":setVar(env,x.v,ev(x.v,env,x.n)-ev(x.e,env,x.n));break;
        case"loop":{const t=ev(x.e,env,x.n);for(let k=1;k<=t;k++){env.ep=k;exec(x.b,env)}break}
        case"if":exec(ev(x.e,env,x.n)?x.b:x.el,env);break;
        case"def":env[x.name]=(...a)=>{const loc=Object.create(env);x.ps.forEach((p,i)=>loc[p]=a[i]);try{exec(x.b,loc)}catch(e){if(e instanceof Ret)return e.v;throw e}};break;
        case"ret":throw new Ret(ev(x.e,env,x.n));
        case"expr":ev(x.e,env,x.n);break;
        case"draw":{const cig=x.e.startsWith("cigan"),pool=cig?LEN:x.e==="arcano"?DECK.slice(0,22):DECK,c=pool[Math.floor(Math.random()*pool.length)],inv=!cig&&Math.random()<.35;env.carta=c.n;env.naipe=c.s;env.sentido=inv?"invertida":"direita";env.numero=pool.indexOf(c)+1;drawn.push([c.n,inv]);break}
        case"push":{const l=ev(x.v,env,x.n);if(!Array.isArray(l))throw err(x.n,x.v+" não é uma estante");l.push(ev(x.e,env,x.n));break}
        case"each":{const l=ev(x.e,env,x.n);if(!Array.isArray(l))throw err(x.n,"isso não é uma estante");for(const it of l.slice()){setVar(env,x.v,it);exec(x.b,env)}break}
        case"isekai":exec(x.b,Object.assign(Object.create(null),BUILT));break;
        case"save":SAVE={};for(const k of Object.keys(env)){const v=env[k];SAVE[k]=Array.isArray(v)?v.slice():v}break;
        case"load":{if(!SAVE)throw err(x.n,"nenhum save encontrado");for(const k of Object.keys(env))if(!(k in SAVE))delete env[k];for(const k of Object.keys(SAVE))env[k]=Array.isArray(SAVE[k])?SAVE[k].slice():SAVE[k];break}
        case"twist":{const v=ev(x.v,env,x.n);setVar(env,x.v,typeof v==="number"?-v:typeof v==="boolean"?!v:typeof v==="string"?[...v].reverse().join(""):Array.isArray(v)?v.slice().reverse():v);break}
        case"gacha":{const l=ev(x.e,env,x.n);if(!Array.isArray(l)||!l.length)throw err(x.n,"gacha precisa de uma estante com itens");const r=Math.random(),s=r<.06?5:r<.3?4:3;env.premio=l[Math.floor(Math.random()*l.length)];env.estrelas=s;env.raridade="★".repeat(s);break}
      }
    }catch(e){if(!(e instanceof Ret)&&!e.ln)e.ln=x.n;throw e}
  }
}

function run(){
  out=[];drawn=[];steps=0;SAVE=null;let bad=null;
  const env=Object.create(null);
  Object.assign(env,BUILT);
  try{exec(parse(document.getElementById("src").value),env)}
  catch(e){bad=e instanceof Ret?null:"Linha "+(e.ln||"?")+": "+e.message}
  const o=document.getElementById("out");
  o.textContent=out.join("\n")||(bad?"":"(nada foi dito)");
  if(bad){const s=document.createElement("div");s.className="e";s.textContent=bad;o.appendChild(s)}
  const m=document.getElementById("mesa");m.textContent="";
  drawn.forEach(([nm,inv])=>{const d=document.createElement("div");d.className="c"+(inv?" inv":"");d.textContent=nm;d.title=nm+(inv?" (invertida)":"");m.appendChild(d)});
}
document.getElementById("run").onclick=run;
document.querySelectorAll("[data-ex]").forEach(b=>b.onclick=()=>{document.getElementById("src").value=EX[b.dataset.ex];run()});
document.getElementById("src").value=EX[1];run();
