// Três perfis locais independentes dos três saves de MUNDOS (KEY-ponto*).
// Não importa inventário/XP de uma sala remota: o anfitrião valida a progressão.
const Herois = (() => {
  const KEY = 'sandbox-herois-v1', MAX = 3;
  const CLASSES_VALIDAS=['guerreiro','arqueiro','mago','clerigo','necromante','invocador','assassino'];
  let escolhido = 0, aberto = false, vinculo = false;
  // cores de fábrica de cada povo: [pele, cabelo, olhos, roupa, calça]
  const CORES=[['#f2c08d','#7a4526','#2a1a2e','#3d7fd6','#3a3150'],['#fbdcb8','#f6e08a','#1f4a3a','#2f9e6b','#6b5a3a'],['#f2bf94','#e06d2e','#2a1a2e','#7d4a8c','#4a3a2a'],['#7fae3f','#2e2418','#d6203a','#6e3a2a','#3b2320']];
  const PARTES=['pele','cabelo','olhos','roupa','calca'];
  const ANTIGAS={pele:'#d6a077',cabelo:'#563b30',olhos:'#3e8aaf'}; // padrão do editor 1.331: vale como "não escolhida"
  const PENTEADOS=['Curto','Volumoso','Laterais','Alto','Topete','Comprido','Careca','Moicano','Rabo'];
  const BARBAS=['Sem barba','Bigode','Curta','Cheia'];
  const PADRAO=[[0,0],[5,0],[0,3],[6,0]]; // [penteado, barba] inicial de cada povo
  const LETRAS=/^[.shecpbwijklmnoq]{10}$/;
  const base = (race=0) => ({nome:'Novo herói',race,cls:'guerreiro',nivel:1,especial:null,aparencia:{v:2,pele:CORES[race][0],cabelo:CORES[race][1],olhos:CORES[race][2],roupa:CORES[race][3],calca:CORES[race][4],altura:100,penteado:PADRAO[race][0],barba:PADRAO[race][1],pixels:null,antigo:false,desenho:null},mundos:[],chefes:[],titulos:[]});
  const clean = v => {
    if(!v || typeof v !== 'object' || Array.isArray(v)) return null;
    const race=Number.isInteger(v.race)&&v.race>=0&&v.race<4?v.race:0;
    const q=base(race), a=v.aparencia || {}, novo=a.v===2;
    q.nome=String(v.nome||'Herói').replace(/[<>\x00-\x1f]/g,'').slice(0,16);
    q.cls=CLASSES_VALIDAS.includes(v.cls)?v.cls:q.cls;
    q.nivel=Math.max(1,Math.min(999,Number(v.nivel)||1));
    q.especial=typeof v.especial==='string'?v.especial.slice(0,36):null;
    if(v.progresso&&typeof v.progresso==='object'){
      const x=v.progresso;
      const num=(n,max=1000000000)=>Number.isSafeInteger(n)&&n>=0&&n<=max?n:0;
      q.progresso={lvl:Math.max(1,num(x.lvl,999)),xp:num(x.xp),pts:num(x.pts,999),st:Array.isArray(x.st)?x.st.slice(0,8).map(v=>num(v,999)):[],skills:Array.isArray(x.skills)?x.skills.filter(v=>typeof v==='string'&&/^[a-z0-9:._-]{1,40}$/i.test(v)).slice(0,4):[],known:Array.isArray(x.known)?x.known.filter(v=>typeof v==='string'&&/^[a-z0-9:._-]{1,40}$/i.test(v)).slice(0,60):[]};
    }
    const d=q.aparencia;
    for(const k of PARTES) if(/^#[0-9a-f]{6}$/i.test(a[k])&&(novo||a[k]!==ANTIGAS[k])) d[k]=a[k];
    if(Number.isInteger(a.penteado)) d.penteado=Math.max(0,Math.min(PENTEADOS.length-1,a.penteado));
    if(Number.isInteger(a.barba)) d.barba=Math.max(0,Math.min(BARBAS.length-1,a.barba));
    if(Number.isInteger(a.altura)) d.altura=Math.max(80,Math.min(120,a.altura));
    if(Array.isArray(a.pixels)&&a.pixels.length===256&&a.pixels.every(x=>Number.isInteger(x)&&x>=0&&x<=5)) d.pixels=a.pixels.slice();
    // desenho 16×16 feito à mão na versão antiga continua valendo até o jogador trocar
    d.antigo=!!d.pixels&&(novo?a.antigo===true:d.pixels.join('')!==modelo(a.penteado|0,a.barba|0).join(''));
    if(Array.isArray(a.cores)&&a.cores.length===8&&a.cores.every(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)))d.cores=a.cores.slice();
    if(Array.isArray(a.desenho)&&a.desenho.length>=5&&a.desenho.length<=12&&a.desenho.every(l=>typeof l==='string'&&LETRAS.test(l))) d.desenho=a.desenho.slice();
    for(const k of ['mundos','chefes','titulos']) q[k]=Array.isArray(v[k])?v[k].filter(x=>typeof x==='string').slice(-20).map(x=>x.slice(0,60)):[];
    return q;
  };
  function ler(){
    try { const o=JSON.parse(localStorage.getItem(KEY)); if(o&&o.v===1&&Array.isArray(o.slots)) {
      escolhido=Number.isInteger(o.ativo)&&o.ativo>=0&&o.ativo<MAX?o.ativo:0;
      return Array.from({length:MAX},(_,i)=>clean(o.slots[i]));
    } } catch {}
    return [null,null,null];
  }
  let slots=ler();
  function guardar(){try {localStorage.setItem(KEY,JSON.stringify({v:1,ativo:escolhido,slots}));return true;}catch{return false;}}
  const atual=()=>slots[escolhido];
  const indice=()=>escolhido;
  const todos=()=>slots.map(p=>p?clean(p):null);
  const existe=()=>!!atual();
  function selecionar(i){if(!Number.isInteger(i)||i<0||i>=MAX)return;escolhido=i;vinculo=false;guardar();preencher();mostrar();}
  // habilidade inicial: sorteada uma vez por personagem, entre as de primeiro nível
  function sortear(q){
    if(typeof SKILLS==='undefined')return false;
    const lista=Object.keys(SKILLS).filter(k=>Array.isArray(SKILLS[k])&&SKILLS[k][1]===1);
    if(!lista.length||lista.includes(q.especial))return false;
    q.especial=lista[Math.random()*lista.length|0];return true;
  }
  function preencher(){const p=atual();if(!p)return;if(sortear(p))guardar();try{
    if(typeof race!=='undefined')race=p.race;
    if(typeof cls!=='undefined'&&CLASSES[p.cls])cls=p.cls;
    if(typeof spSkill!=='undefined'&&p.especial&&SKILLS[p.especial])spSkill=p.especial;
    const a=document.getElementById('hero-name'),b=document.getElementById('nick');
    if(a)a.value=p.nome;if(b)b.value=p.nome;
    if(typeof menu==='function'&&document.getElementById('rpick')?.children.length)menu();
  }catch{}}
  function registrar(p,u){
    if(!p||!u||u.hp<=0)return false;
    if(atual()&&(atual().nome!==p.name||atual().race!==p.race||atual().cls!==p.cls))return false;
    const old=atual(), q=old?clean(old):base();
    q.nome=String(u.n||p.name||q.nome).slice(0,16);q.race=p.race;q.cls=p.cls;q.nivel=Math.max(q.nivel,Number(u.lvl)||1);
    if(p.special)q.especial=p.special;
    // Somente progressão conquistada no próprio mundo solo; sem economia/itens do Criador.
    const ant=q.progresso, lvl=Number(u.lvl)||1, xp=Number(u.xp)||0;
    // carregar um mundo antigo, com o herói mais fraco, não apaga o que o perfil já conquistou
    if(typeof net!=='undefined'&&!net.room&&p.id==='eu'&&(!ant||lvl>ant.lvl||lvl===ant.lvl&&xp>=ant.xp))q.progresso={lvl:Number(u.lvl)||1,xp:Number(u.xp)||0,pts:Number(u.pts)||0,st:Array.isArray(u.st)?u.st.slice():[],skills:Array.isArray(u.skills)?u.skills.slice(0,4):[],known:Array.isArray(u.known)?u.known.slice(0,60):[]};
    const mundo=String(typeof G==='object'&&(G.name||G.seed)||'Mundo').slice(0,60);
    if(mundo&&!q.mundos.includes(mundo))q.mundos.push(mundo);
    q.mundos=q.mundos.slice(-20);slots[escolhido]=clean(q);p.ap=visual(slots[escolhido]);
    return guardar();
  }
  function aplicar(p,u){
    const q=atual();if(!p||!u||!q||!q.progresso||q.nome!==p.name||q.race!==p.race||q.cls!==p.cls)return false;
    if(typeof net!=='undefined'&&net.room)return false; // salas têm autoridade própria
    const d=q.progresso;if(!Array.isArray(d.st)||d.st.length!==u.st.length)return false;
    u.lvl=Math.max(u.lvl,d.lvl);u.xp=d.xp;u.pts=d.pts;u.st=d.st.slice();
    u.skills=d.skills.filter(x=>typeof SKILLS==='undefined'||SKILLS[x]||typeof treeNode==='function'&&treeNode(x));
    u.known=d.known.filter(x=>typeof SKILLS==='undefined'||SKILLS[x]||typeof treeNode==='function'&&treeNode(x));
    if(typeof maxHp==='function')u.hp=maxHp(u);
    p.hero={n:u.n,st:u.st.slice(),trait:u.trait,lvl:u.lvl,xp:u.xp,pts:u.pts,skills:u.skills.slice(),known:u.known.slice()};
    return true;
  }
  function entrar(p,u){vinculo=true;return registrar(p,u);}
  function atualizar(p,u){if(!vinculo||!p||!u)return false;const q=atual();if(!q||q.nome!==p.name||q.race!==p.race||q.cls!==p.cls){vinculo=false;return false;}return registrar(p,u);}
  function migrar(p,u){vinculo=false;if(!p||!u)return;
    const i=slots.findIndex(q=>q&&q.nome===p.name&&q.race===p.race&&q.cls===p.cls);
    if(i>=0){escolhido=i;vinculo=true;registrar(p,u);return;}
    if(!slots.some(Boolean)){escolhido=0;entrar(p,u);}
  }
  function modelo(penteado=0,barba=0){
    const a=Array(256).fill(0),put=(x,y,v)=>{if(x>=0&&x<16&&y>=0&&y<16)a[y*16+x]=v;};
    for(let y=2;y<=6;y++)for(let x=5;x<=10;x++)put(x,y,1);
    for(let x=5;x<=10;x++)put(x,2,2);
    if(penteado===1)for(let y=1;y<=2;y++)for(let x=4;x<=11;x++)put(x,y,2);
    if(penteado===2)for(let y=2;y<=5;y++){put(4,y,2);put(11,y,2);}
    if(penteado===3)for(let x=5;x<=10;x++)put(x,1,2);
    if(penteado===4)for(let y=1;y<=3;y++)for(let x=6;x<=9;x++)put(x,y,2);
    if(penteado===5)for(let y=2;y<=6;y++){put(4,y,2);put(11,y,2);}
    put(6,4,3);put(9,4,3);
    if(barba)for(let x=6;x<=9;x++)put(x,barba>2?6:5,2);
    for(let y=7;y<=11;y++)for(let x=4;x<=11;x++)put(x,y,4);
    for(let y=8;y<=10;y++){put(3,y,1);put(12,y,1);}
    for(let y=12;y<=15;y++)for(let x of [5,6,9,10])put(x,y,y===15?5:4);
    return a;
  }
  // ---- desenho no mesmo tamanho e estilo dos outros bonecos do jogo ----
  // 10 colunas; a última linha são as pernas. s pele, h cabelo, e olhos, c roupa, p calça, b detalhe, w presas
  const CORPOS=[
    ['...hhhh...','...hhss...','...hese...','...cccc...','..sccccs..','...cbbc...'],
    ['...hhhh...','...hhss...','..shese...','...cccc...','..scbccs..','...cccc...'],
    ['...hhhh...','...hhss...','...hese...','..cccccc..','.scbbbbcs.'],
    ['...ssss...','..sssese..','...swsw...','..ssccss..','.ssccccss.','.s.cccc.s.']];
  const PERNAS=[['...p..p...','....pp....'],['...p..p...','....pp....'],['..pp..pp..','...pppp...'],['...p..p...','....pp....']];
  function molde(race,a){
    const g=[Array(10).fill('.'),Array(10).fill('.'),...CORPOS[race].map(l=>[...l])];
    if(a.altura<95) g.splice(g.length-1,1); else if(a.altura>105) g.splice(g.length-1,0,[...g[g.length-1]]);
    const set=(x,y,c='h')=>{if(g[y+2]&&x>=0&&x<10)g[y+2][x]=c;};
    const n=a.penteado;
    if(n===6||n===7){for(let y=0;y<3;y++)for(let x=0;x<10;x++)if(g[y+2][x]==='h')set(x,y,'s');}
    else if(race===3) for(let x=3;x<7;x++)set(x,0);
    if(n===1){for(let x=3;x<7;x++)set(x,-1);set(2,0);set(7,0);set(2,1);}
    if(n===2){set(2,0);set(2,1);set(2,2);set(7,0);set(7,1);}
    if(n===3){for(let x=3;x<7;x++)set(x,-1);set(4,-2);set(5,-2);}
    if(n===4){set(5,-1);set(6,-1);set(7,-1);set(7,0);}
    if(n===5){for(let y=0;y<5;y++)set(2,y);set(3,3);set(7,0);}
    if(n===7){set(4,-1);set(5,-1);set(4,0);set(5,0);}
    if(n===8){set(2,0);set(2,1);set(1,1);set(1,2);set(1,3);}
    if(a.barba===1) set(5,2);
    if(a.barba===2){set(4,3);set(5,3);set(6,3);}
    if(a.barba===3){for(let x=3;x<7;x++)set(x,3);set(4,4);set(5,4);set(5,2);}
    return [...g.map(l=>l.join('')),PERNAS[race][0]];
  }
  // letras i..q são cores livres do jogador (até 8), guardadas em aparencia.cores
  const LIVRES='ijklmnoq';
  const corDe=(c,extra=[])=>{const m={s:c[0],h:c[1],e:c[2],c:c[3],p:c[4],b:'#f1d36b',w:'#fff5d6'};[...LIVRES].forEach((k,i)=>{m[k]=extra[i]||'#808080';});return m;};
  // aparência compacta: é o que vai no save do mundo e para os outros jogadores
  function visual(q){
    const a=q.aparencia;
    return {p:a.penteado,b:a.barba,h:a.altura<95?0:a.altura>105?2:1,c:PARTES.map(k=>a[k]),d:a.desenho?a.desenho.slice():null,k:a.cores?a.cores.slice():null,x:a.antigo&&a.pixels?a.pixels.join(''):null};
  }
  const doVisual=v=>({penteado:v.p,barba:v.b,altura:[80,100,120][v.h]??100});
  function pintar16(x,c){ // desenho antigo 16×16
    const cv=document.createElement('canvas');cv.width=cv.height=16;const g=cv.getContext('2d'),cor=[null,c[0],c[1],c[2],'#51405a','#d8c4aa'];
    for(let i=0;i<256;i++)if(+x[i]){g.fillStyle=cor[+x[i]];g.fillRect(i%16,i/16|0,1,1);}
    // reduzido para o tamanho dos bonecos do jogo (o desenho guardado continua inteiro)
    const m=document.createElement('canvas');m.width=m.height=12;const h=m.getContext('2d');h.imageSmoothingEnabled=false;h.drawImage(cv,0,0,12,12);return m;
  }
  const artes=new Map();
  // quatro quadros como os do jogo: [direita A, direita B, esquerda A, esquerda B]
  function quadrosDe(race,v,ar=0){
    const key=race+'|'+ar+'|'+JSON.stringify(v);let q=artes.get(key);if(q)return q;
    let par;
    if(v.x){const s=pintar16(v.x,v.c);par=[s,s];}
    else{
      let rows=v.d?v.d.slice():molde(race,doVisual(v));
      while(rows.length>1&&rows[0]==='..........')rows.shift();
      const pal=corDe(v.c,v.k||[]), pernas=rows.pop();
      const A=ar&&typeof DRESS!=='undefined'&&(DRESS[ar]||typeof ARMORS!=='undefined'&&ARMORS[ar]&&ARMORS[ar].dr);
      let legs=[pernas,PERNAS[race][1]];
      if(A){pal.A=A[0];pal.B=A[1];pal.C=A[2];rows=rows.map((l,i)=>l.replace(/c/g,i===rows.length-1?'B':'A').replace(/b/g,'B'));legs=legs.map(l=>l.replace(/p/g,'C'));}
      par=legs.map(l=>spr([...rows,l],pal));
    }
    q=[par[0],par[1],flip(par[0]),flip(par[1])];
    if(artes.size>60)artes.clear();artes.set(key,q);return q;
  }
  // o visual de uma unidade no mapa: anfitrião e solo leem o jogador; convidado lê o mapa G.ap
  function quadros(u){
    const p=typeof PL!=='undefined'&&u.pl?PL.get(u.pl):null;
    const v=p&&p.uid===u.id&&p.ap||typeof G!=='undefined'&&G.ap&&G.ap[u.id];
    return v?quadrosDe(u.k,v,u.ar||0):null;
  }
  function tela(classe){const c=document.createElement('canvas');c.width=18;c.height=18;c.className=classe;return c;}
  function desenha(c,p,passo=0){
    const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.clearRect(0,0,c.width,c.height);
    const s=quadrosDe(p.race,visual(p))[passo];
    g.drawImage(s,(c.width-s.width)>>1,c.height-1-s.height);
  }
  function mini(p,classe='hero-preview'){const c=tela(classe);if(p)desenha(c,p);else c.classList.add('vazio');return c;}
  function montar(){
    if(typeof document==='undefined')return;
    const hub=document.getElementById('hub-modes');if(!hub||document.getElementById('hero-slots'))return;
    const box=document.createElement('section');box.id='hero-slots';box.className='hero-slots';
    hub.parentNode.insertBefore(box,hub);mostrar();
  }
  const nomePovo=i=>typeof RACES!=='undefined'?RACES[i].n:['Humanos','Elfos','Anões','Orcs'][i];
  const nomeClasse=k=>typeof CLASSES!=='undefined'&&CLASSES[k]?CLASSES[k].n:k[0].toUpperCase()+k.slice(1);
  function el_(tag,classe,texto){const e=document.createElement(tag);if(classe)e.className=classe;if(texto!==undefined)e.textContent=texto;return e;}
  function botao(classe,texto,cb){const b=el_('button',classe,texto);b.type='button';b.onclick=cb;return b;}
  function seletor(alvo){
    if(!alvo)return;
    alvo.replaceChildren();
    const section=el_('section','hero-selector');
    section.append(el_('h3','','Seus personagens'));
    const palco=el_('div','hero-stage');section.append(palco);
    const left=botao('hero-turn','◀',()=>selecionar((escolhido+MAX-1)%MAX));left.setAttribute('aria-label','Personagem anterior');
    const right=botao('hero-turn','▶',()=>selecionar((escolhido+1)%MAX));right.setAttribute('aria-label','Próximo personagem');
    const chars=el_('div','hero-stage-chars');
    for(const offset of [-1,0,1]){
      const i=(escolhido+offset+MAX)%MAX,p=slots[i];
      const b=botao('hero-figure'+(offset===0?' principal':' secundario'),undefined,()=>{if(i===escolhido){editor();}else selecionar(i);});
      b.setAttribute('aria-label',p?p.nome:'Criar personagem '+(i+1));
      const pe=el_('span','hero-plinth');pe.append(p?mini(p):el_('i','hero-plus','＋'));
      b.append(pe,el_('span','hero-name',p?p.nome:'Vazio'));
      chars.append(b);
    }
    palco.append(left,chars,right);
    const p=atual();
    section.append(el_('p','hero-selected-info',p?nomePovo(p.race)+' · '+nomeClasse(p.cls)+' · Nível '+p.nivel:'Espaço '+(escolhido+1)+' de '+MAX+' livre'));
    section.append(botao('hero-edit',p?'Editar personagem':'Criar personagem',editor));
    alvo.append(section);
  }
  function mostrar(){
    if(typeof document==='undefined')return;
    seletor(document.getElementById('hero-slots'));
    seletor(document.getElementById('hero-game-select'));
  }
  function editor(){
    if(aberto||typeof document==='undefined')return;
    aberto=true;const old=atual();let p=clean(old||base());if(!old)p.nome='';
    const wrap=el_('div');wrap.id='hero-editor';
    wrap.setAttribute('role','dialog');wrap.setAttribute('aria-modal','true');wrap.setAttribute('aria-label','Criador de personagem');
    const panel=el_('section','hero-editor-panel');wrap.append(panel);
    const topo=el_('header','hero-top');panel.append(topo);
    const preview=tela('hero-editor-preview'),resumo=el_('div','hero-resumo');
    const titulo=el_('h2','',old?'Editar personagem':'Novo personagem'),linha=el_('p');
    resumo.append(titulo,linha);topo.append(preview,resumo);
    const abas=el_('nav','hero-tabs'),corpo=el_('div','hero-body'),aviso=el_('p','hero-aviso');aviso.setAttribute('role','status');
    const nav=el_('footer','hero-editor-nav');panel.append(abas,corpo,aviso,nav);
    let aba=0,tinta='s',history=[],confirma=false,passo=0;
    const a=()=>p.aparencia;
    const guardaPasso=()=>{history.push(JSON.stringify(a()));if(history.length>40)history.shift();};
    const mudaForma=(k,v)=>{guardaPasso();a()[k]=v;a().desenho=null;a().antigo=false;render();};
    function previa(){desenha(preview,p,passo);linha.textContent=nomePovo(p.race)+' · '+nomeClasse(p.cls);}
    function grupo(nome,opcoes,valor,cb,classe=''){
      const f=el_('fieldset','hero-group '+classe);f.append(el_('legend','',nome));
      const d=el_('div','hero-chips');f.append(d);
      for(const [k,txt] of opcoes){const b=botao('hero-chip'+(k===valor?' ativo':''),txt,()=>cb(k));b.dataset.v=k;b.setAttribute('aria-pressed',k===valor);d.append(b);}
      corpo.append(f);return f;
    }
    function cor(nome,parte,lista){
      const f=el_('fieldset','hero-group hero-cor');f.dataset.parte=parte;f.append(el_('legend','',nome));
      const d=el_('div','hero-swatches');f.append(d);
      for(const c of lista){const b=botao('hero-swatch'+(a()[parte]===c?' ativo':''),'',()=>{guardaPasso();a()[parte]=c;render();});b.style.background=c;b.setAttribute('aria-label',nome+' '+c);d.append(b);}
      const livre=el_('input','hero-livre');livre.type='color';livre.value=a()[parte];livre.setAttribute('aria-label',nome+': outra cor');
      livre.onchange=()=>{guardaPasso();a()[parte]=livre.value;render();};d.append(livre);corpo.append(f);
    }
    function trocaPovo(r){
      const antes=CORES[p.race];
      PARTES.forEach((k,i)=>{if(a()[k]===antes[i])a()[k]=CORES[r][i];}); // cores não escolhidas acompanham o povo
      if(a().penteado===PADRAO[p.race][0])a().penteado=PADRAO[r][0];
      if(a().barba===PADRAO[p.race][1])a().barba=PADRAO[r][1];
      p.race=r;a().desenho=null;a().antigo=false;confirma=false;render();
    }
    function abaHeroi(){
      const l=el_('label','hero-nome','Nome'),i=el_('input');i.type='text';i.maxLength=16;i.value=p.nome;i.placeholder='Nome do herói';i.autocomplete='off';
      i.oninput=()=>{p.nome=i.value;aviso.textContent='';};l.append(i);corpo.append(l);
      grupo('Povo',[0,1,2,3].map(r=>[r,nomePovo(r)]),p.race,trocaPovo,'hero-povo quatro');
      grupo('Classe',CLASSES_VALIDAS.map(k=>[k,nomeClasse(k)]),p.cls,k=>{p.cls=k;confirma=false;render();},'hero-classe');
      if(typeof CLASSES!=='undefined'&&CLASSES[p.cls]?.d)corpo.append(el_('p','hero-dica',CLASSES[p.cls].d));
      if(old&&p.especial&&typeof SKILLS!=='undefined'&&SKILLS[p.especial])corpo.append(el_('p','hero-dica','Habilidade inicial (sorteada): '+SKILLS[p.especial][0]));
      else if(!old)corpo.append(el_('p','hero-dica','A habilidade inicial é sorteada ao criar o personagem.'));
    }
    function abaAparencia(){
      cor('Pele','pele',p.race===3?['#7fae3f','#5f8f4a','#a3c45a','#4f7d6a','#8c9a7a','#b5764a']:['#fbdcb8','#f2c08d','#d6a077','#b5764a','#8c5236','#5a3626']);
      grupo('Cabelo',PENTEADOS.map((n,i)=>[i,n]),a().penteado,v=>mudaForma('penteado',v),'hero-cabelo');
      cor('Cor do cabelo','cabelo',['#2e2418','#7a4526','#e06d2e','#f6e08a','#c9ced8','#d6203a','#7a5ad0']);
      grupo('Barba',BARBAS.map((n,i)=>[i,n]),a().barba,v=>mudaForma('barba',v),'hero-barba quatro');
      cor('Olhos','olhos',['#2a1a2e','#1f4a3a','#2f6fd0','#7a4526','#d6203a','#ffd23f']);
      cor('Roupa','roupa',['#3d7fd6','#2f9e6b','#7d4a8c','#c23b4e','#e8b92e','#6e3a2a','#d8dce8','#2b2440']);
      cor('Calça','calca',['#3a3150','#6b5a3a','#4a3a2a','#3b2320','#2e4152','#8a8fa3']);
      grupo('Altura',[[80,'Baixa'],[100,'Média'],[120,'Alta']],a().altura<95?80:a().altura>105?120:100,v=>mudaForma('altura',v),'hero-altura');
    }
    function abaDesenho(){
      if(a().antigo){
        corpo.append(el_('p','hero-dica','Este personagem usa um desenho 16×16 feito na versão anterior. Ele continua valendo.'));
        corpo.append(botao('hero-chip hero-trocar','Trocar pelo modelo novo',()=>{guardaPasso();a().antigo=false;render();}));
        return;
      }
      const rows=()=>a().desenho||molde(p.race,a());
      const cores=corDe(PARTES.map(k=>a()[k]),a().cores||[]);
      // código do corpo inteiro: a pintura é o desenho todo (uma linha por fileira), não só o rosto
      const codigo=el_('textarea','hero-codigo');codigo.readOnly=true;codigo.rows=Math.min(12,rows().length);codigo.value=rows().join('\n');codigo.setAttribute('aria-label','Código do corpo inteiro');
      const cod=el_('details','hero-codigo-box');cod.append(el_('summary','','Código do corpo inteiro'),codigo);corpo.append(cod);
      const paleta=el_('div','hero-colors');corpo.append(paleta);
      for(const [k,nome] of [['.','Apagar'],['s','Pele'],['h','Cabelo'],['e','Olhos'],['c','Roupa'],['p','Calça'],['b','Detalhe'],['w','Branco']]){
        const b=botao(k===tinta?'ativo':'',nome,()=>{tinta=k;paleta.querySelectorAll('button').forEach(x=>x.classList.toggle('ativo',x===b));});
        const q=el_('i');if(k!=='.')q.style.background=cores[k];b.prepend(q);paleta.append(b);
      }
      // cores livres: 8 pixels com cor própria, escolhida pelo seletor
      [...LIVRES].forEach((k,n)=>{const b=botao(k===tinta?'ativo':'','Livre '+(n+1),()=>{tinta=k;paleta.querySelectorAll('button').forEach(x=>x.classList.toggle('ativo',x===b));});const q=el_('i');q.style.background=cores[k];b.prepend(q);paleta.append(b);});
      const seletor=el_('input','hero-livre');seletor.type='color';seletor.setAttribute('aria-label','Cor do pixel escolhido');
      seletor.value=cores[LIVRES.includes(tinta)?tinta:'i'];
      seletor.oninput=()=>{const alvo=LIVRES.includes(tinta)?tinta:'i';tinta=alvo;const cs=Array.from({length:8},(_,i)=>(a().cores||[])[i]||'#808080');cs[LIVRES.indexOf(alvo)]=seletor.value;a().cores=cs;cores[alvo]=seletor.value;paleta.querySelectorAll('button').forEach(x=>{const i=x.querySelector('i');if(i&&x.textContent.startsWith('Livre')){const n=+x.textContent.slice(6)-1;if(LIVRES[n]===alvo)i.style.background=seletor.value;}});pinta();previa();};
      paleta.append(seletor);
      const c=el_('canvas','hero-editor-canvas'),N=24,h=rows().length;c.width=10*N;c.height=h*N;c.style.aspectRatio='10/'+h;c.setAttribute('aria-label','Desenho do personagem, pixel por pixel');
      const pinta=()=>{const g=c.getContext('2d'),r=rows();for(let y=0;y<h;y++)for(let x=0;x<10;x++){g.fillStyle=(x+y)%2?'#241a33':'#2b2040';g.fillRect(x*N,y*N,N,N);const k=r[y][x];if(k!=='.'){g.fillStyle=cores[k];g.fillRect(x*N,y*N,N,N);}}};
      const toca=e=>{const r=c.getBoundingClientRect();if(!r.width||!r.height)return;const x=Math.floor((e.clientX-r.left)*10/r.width),y=Math.floor((e.clientY-r.top)*h/r.height);
        if(x<0||x>9||y<0||y>=h)return;const d=rows().slice();if(d[y][x]===tinta)return;d[y]=d[y].slice(0,x)+tinta+d[y].slice(x+1);a().desenho=d;pinta();previa();};
      c.onpointerdown=e=>{guardaPasso();try{c.setPointerCapture(e.pointerId);}catch{}toca(e);};
      c.onpointermove=e=>{if(e.buttons)toca(e);};
      corpo.append(c);pinta();
      const acoes=el_('div','hero-acoes');corpo.append(acoes);
      acoes.append(botao('hero-chip','Desfazer',()=>{if(history.length){p.aparencia=JSON.parse(history.pop());render();}}),
        botao('hero-chip','Espelhar',()=>{guardaPasso();a().desenho=rows().map(l=>[...l].reverse().join(''));render();}),
        botao('hero-chip','Voltar ao modelo',()=>{guardaPasso();a().desenho=null;render();}));
      corpo.append(el_('p','hero-dica','Toque ou arraste para pintar. A última linha são os pés. Mudar cabelo, barba, altura ou povo refaz o desenho.'));
    }
    const ABAS=[['Herói',abaHeroi],['Aparência',abaAparencia],['Desenho',abaDesenho]];
    function render(){
      const y=corpo.scrollTop;
      abas.querySelectorAll('button').forEach((b,i)=>{b.classList.toggle('ativo',i===aba);b.setAttribute('aria-pressed',i===aba);});
      corpo.replaceChildren();ABAS[aba][1]();corpo.scrollTop=y;previa();
    }
    ABAS.forEach(([nome],i)=>abas.append(botao('',nome,()=>{aba=i;corpo.scrollTop=0;render();})));
    const anda=setInterval(()=>{passo=passo?0:1;desenha(preview,p,passo);},350);
    const close=()=>{aberto=false;clearInterval(anda);wrap.remove();};
    wrap.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape')close();};
    const salvar=botao('hero-salvar','Salvar',()=>{
      p.nome=p.nome.trim();
      if(!p.nome){aba=0;render();aviso.textContent='Dê um nome ao personagem.';corpo.querySelector('input')?.focus();return;}
      const oldSlot=slots[escolhido];
      if(oldSlot&&(oldSlot.race!==p.race||oldSlot.cls!==p.cls)&&(oldSlot.nivel>1||oldSlot.progresso)){
        if(!confirma){confirma=true;aviso.textContent='Trocar povo ou classe volta este personagem ao nível 1. Toque em Salvar de novo para confirmar.';return;}
        delete p.progresso;p.nivel=1;p.mundos=[];p.chefes=[];p.titulos=[];
      }
      sortear(p);
      slots[escolhido]=clean(p);
      if(guardar()){preencher();mostrar();close();}
      else {slots[escolhido]=oldSlot;aviso.textContent='Não foi possível salvar. Confira o armazenamento do aparelho.';}
    });
    nav.append(botao('hero-cancelar','Cancelar',close),salvar);
    document.body.append(wrap);render();
  }
  return {base,clean,ler,atual,indice,todos,existe,selecionar,preencher,entrar,aplicar,atualizar,migrar,montar,mostrar,editor,modelo,molde,visual,quadros,quadrosDe,PENTEADOS};
})();
if(typeof module!=='undefined')module.exports=Herois;
