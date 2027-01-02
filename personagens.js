// Três perfis locais independentes dos três saves de MUNDOS (KEY-ponto*).
// Não importa inventário/XP de uma sala remota: o anfitrião valida a progressão.
const Herois = (() => {
  const KEY = 'sandbox-herois-v1', MAX = 3;
  const CLASSES_VALIDAS=['guerreiro','arqueiro','mago','clerigo','necromante','invocador','assassino'];
  let escolhido = 0, aberto = false, vinculo = false;
  const base = () => ({nome:'Novo herói',race:0,cls:'guerreiro',nivel:1,especial:null,aparencia:{pele:'#d6a077',cabelo:'#563b30',olhos:'#3e8aaf',altura:100,penteado:0,barba:0,pixels:null},mundos:[],chefes:[],titulos:[]});
  const clean = v => {
    if(!v || typeof v !== 'object' || Array.isArray(v)) return null;
    const q=base(), a=v.aparencia || {};
    q.nome=String(v.nome||'Herói').replace(/[<>\x00-\x1f]/g,'').slice(0,16);
    q.race=Number.isInteger(v.race)&&v.race>=0&&v.race<4?v.race:0;
    q.cls=CLASSES_VALIDAS.includes(v.cls)?v.cls:q.cls;
    q.nivel=Math.max(1,Math.min(999,Number(v.nivel)||1));
    q.especial=typeof v.especial==='string'?v.especial.slice(0,36):null;
    if(v.progresso&&typeof v.progresso==='object'){
      const x=v.progresso;
      const num=(n,max=1000000000)=>Number.isSafeInteger(n)&&n>=0&&n<=max?n:0;
      q.progresso={lvl:Math.max(1,num(x.lvl,999)),xp:num(x.xp),pts:num(x.pts,999),st:Array.isArray(x.st)?x.st.slice(0,8).map(v=>num(v,999)):[],skills:Array.isArray(x.skills)?x.skills.filter(v=>typeof v==='string'&&/^[a-z0-9:._-]{1,40}$/i.test(v)).slice(0,4):[],known:Array.isArray(x.known)?x.known.filter(v=>typeof v==='string'&&/^[a-z0-9:._-]{1,40}$/i.test(v)).slice(0,60):[]};
    }
    for(const k of ['pele','cabelo','olhos']) if(/^#[0-9a-f]{6}$/i.test(a[k])) q.aparencia[k]=a[k];
    for(const k of ['penteado','barba']) if(Number.isInteger(a[k])) q.aparencia[k]=Math.max(0,Math.min(5,a[k]));
    if(Number.isInteger(a.altura)) q.aparencia.altura=Math.max(80,Math.min(120,a.altura));
    if(Array.isArray(a.pixels)&&a.pixels.length===256&&a.pixels.every(x=>Number.isInteger(x)&&x>=0&&x<=5)) q.aparencia.pixels=a.pixels.slice();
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
  function preencher(){const p=atual();if(!p)return;try{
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
    if(typeof net!=='undefined'&&!net.room&&p.id==='eu')q.progresso={lvl:Number(u.lvl)||1,xp:Number(u.xp)||0,pts:Number(u.pts)||0,st:Array.isArray(u.st)?u.st.slice():[],skills:Array.isArray(u.skills)?u.skills.slice(0,4):[],known:Array.isArray(u.known)?u.known.slice(0,60):[]};
    const mundo=String(typeof G==='object'&&(G.name||G.seed)||'Mundo').slice(0,60);
    if(mundo&&!q.mundos.includes(mundo))q.mundos.push(mundo);
    q.mundos=q.mundos.slice(-20);slots[escolhido]=clean(q);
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
    if(!slots.some(Boolean)){slots[0]=base();escolhido=0;entrar(p,u);}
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
  function desenha(c,p){
    const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,160,160);
    const a=p.aparencia, pix=a.pixels;
    const colors=['transparent',a.pele,a.cabelo,a.olhos,'#51405a','#d8c4aa'];
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){
      let k=(pix||modelo(a.penteado,a.barba))[y*16+x];
      if(k) {ctx.fillStyle=colors[k];ctx.fillRect(x*10,y*10,10,10);}
    }
  }
  function mini(p,classe='hero-preview'){
    const c=document.createElement('canvas');c.width=160;c.height=160;c.className=classe;
    if(p)desenha(c,p);return c;
  }
  function montar(){
    if(typeof document==='undefined')return;
    const hub=document.getElementById('hub-modes');if(!hub||document.getElementById('hero-slots'))return;
    const box=document.createElement('section');box.id='hero-slots';box.className='hero-slots';
    hub.parentNode.insertBefore(box,hub);mostrar();
  }
  function seletor(alvo){
    if(!alvo)return;
    alvo.replaceChildren();
    const section=document.createElement('section');section.className='hero-selector';
    const h=document.createElement('h3');h.textContent='Escolha seu personagem';section.append(h);
    const palco=document.createElement('div');palco.className='hero-stage';section.append(palco);
    const left=document.createElement('button');left.type='button';left.className='hero-turn';left.textContent='◀';left.setAttribute('aria-label','Personagem anterior');
    const right=document.createElement('button');right.type='button';right.className='hero-turn';right.textContent='▶';right.setAttribute('aria-label','Próximo personagem');
    left.onclick=()=>selecionar((escolhido+MAX-1)%MAX);
    right.onclick=()=>selecionar((escolhido+1)%MAX);
    palco.append(left);
    const chars=document.createElement('div');chars.className='hero-stage-chars';palco.append(chars);
    for(const offset of [-1,0,1]){
      const i=(escolhido+offset+MAX)%MAX,p=slots[i],b=document.createElement('button');
      b.type='button';b.className='hero-figure'+(offset===0?' principal':' secundario');
      b.setAttribute('aria-label',p?p.nome:'Criar personagem '+(i+1));
      b.append(mini(p||base()));
      const label=document.createElement('span');label.textContent=p?p.nome:'＋ Criar';b.append(label);
      b.onclick=()=>{if(i===escolhido){if(!p)editor();}else selecionar(i);};
      chars.append(b);
    }
    palco.append(right);
    const p=atual(),details=document.createElement('p');details.className='hero-selected-info';
    details.textContent=p?('Nível '+p.nivel+' · '+(typeof RACES!=='undefined'?RACES[p.race]?.n||'Povo '+(p.race+1):'Povo '+(p.race+1))+' · '+(typeof CLASSES!=='undefined'?CLASSES[p.cls]?.n||p.cls:p.cls)):'Espaço '+(escolhido+1)+' vazio · crie seu personagem antes de jogar';
    section.append(details);
    const edit=document.createElement('button');edit.type='button';edit.className='hero-edit';
    edit.textContent=p?'Personalizar personagem':'Criar personagem';edit.onclick=editor;section.append(edit);
    alvo.append(section);
  }
  function mostrar(){
    if(typeof document==='undefined')return;
    const box=document.getElementById('hero-slots');
    if(box){seletor(box);const hint=document.createElement('p');hint.textContent='Três heróis permanentes, disponíveis em diferentes mundos. Os saves dos mundos continuam separados.';box.append(hint);}
    const local=document.getElementById('hero-game-select');
    if(local)seletor(local);
  }
  function editor(){
    if(aberto||typeof document==='undefined')return;
    aberto=true;const old=atual(),p=clean(old||base()),wrap=document.createElement('div');wrap.id='hero-editor';
    wrap.setAttribute('role','dialog');wrap.setAttribute('aria-modal','true');wrap.setAttribute('aria-label','Criador de personagem');
    const panel=document.createElement('section');panel.className='hero-editor-panel';wrap.append(panel);
    const h=document.createElement('h2');h.textContent=old?'Personalizar personagem':'Criar personagem';panel.append(h);
    const subtitle=document.createElement('p');subtitle.textContent='Escolha um modelo e personalize. Toque ou arraste no desenho para mudar os pixels.';panel.append(subtitle);
    const preview=mini(p,'hero-editor-preview');panel.append(preview);
    const fields=document.createElement('div');fields.className='hero-fields';panel.append(fields);
    const label=(name,control)=>{const l=document.createElement('label');l.textContent=name;l.append(control);fields.append(l);return control;};
    const input=(name,type,value,change)=>{const el=document.createElement('input');el.type=type;el.value=value;el.oninput=()=>change(el.value);return label(name,el);};
    input('Nome','text',p.nome,v=>p.nome=v.slice(0,16));
    const select=(name,options,value,change)=>{const el=document.createElement('select');for(const [key,text] of options){const op=document.createElement('option');op.value=key;op.textContent=text;el.append(op);}el.value=String(value);el.onchange=()=>change(el.value);return label(name,el);};
    select('Povo',Array.from({length:4},(_,i)=>[i,typeof RACES!=='undefined'?RACES[i].n:'Povo '+(i+1)]),p.race,v=>p.race=+v);
    select('Classe',CLASSES_VALIDAS.map(k=>[k,typeof CLASSES!=='undefined'&&CLASSES[k]?CLASSES[k].n:k]),p.cls,v=>p.cls=v);
    if(typeof SKILLS!=='undefined'){
      const choices=Object.entries(SKILLS).filter(([k,v])=>Array.isArray(v)&&v[1]===1).map(([k,v])=>[k,v[0]]);
      if(choices.length){if(!p.especial||!choices.some(([k])=>k===p.especial))p.especial=choices[0][0];
        select('Habilidade inicial',choices,p.especial,v=>p.especial=v);}
    }
    select('Cabelo',Array.from({length:6},(_,i)=>[i,['Curto','Longo','Laterais','Alto','Topete','Comprido'][i]]),p.aparencia.penteado,v=>{p.aparencia.penteado=+v;p.aparencia.pixels=modelo(+v,p.aparencia.barba);refresh();});
    select('Barba',Array.from({length:4},(_,i)=>[i,['Sem barba','Bigode','Barba curta','Barba cheia'][i]]),p.aparencia.barba,v=>{p.aparencia.barba=+v;p.aparencia.pixels=modelo(p.aparencia.penteado,+v);refresh();});
    for(const [key,name] of [['pele','Cor do corpo'],['cabelo','Cor do cabelo'],['olhos','Cor dos olhos']])input(name,'color',p.aparencia[key],v=>{p.aparencia[key]=v;refresh();});
    input('Altura','range',p.aparencia.altura,v=>{p.aparencia.altura=+v;preview.style.height=(160*+v/100)+'px';});
    const actions=document.createElement('div');actions.className='hero-colors';panel.append(actions);
    const add=(container,name,cb)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=cb;container.append(b);return b;};
    const canvas=mini(p,'hero-editor-canvas');canvas.style.touchAction='none';canvas.setAttribute('aria-label','Editor de pixels 16 por 16');panel.append(canvas);
    let tinta=1,history=[];
    const palette=['Apagar','Pele','Cabelo','Olhos','Roupa','Detalhe'];
    palette.forEach((name,i)=>add(actions,name,()=>{tinta=i;actions.querySelectorAll('button').forEach((b,j)=>b.classList.toggle('ativo',i===j));}));
    actions.children[1].classList.add('ativo');
    if(!p.aparencia.pixels)p.aparencia.pixels=modelo(p.aparencia.penteado,p.aparencia.barba);
    function refresh(){desenha(preview,p);desenha(canvas,p);}
    function pintar(e){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;const x=Math.floor((e.clientX-r.left)*16/r.width),y=Math.floor((e.clientY-r.top)*16/r.height);if(x>=0&&x<16&&y>=0&&y<16){p.aparencia.pixels[y*16+x]=tinta;refresh();}}
    canvas.onpointerdown=e=>{history.push(p.aparencia.pixels.slice());if(history.length>30)history.shift();canvas.setPointerCapture(e.pointerId);pintar(e);};
    canvas.onpointermove=e=>{if(e.buttons)pintar(e);};
    const nav=document.createElement('div');nav.className='hero-editor-nav';panel.append(nav);
    const close=()=>{aberto=false;wrap.remove();};
    add(nav,'Desfazer',()=>{if(history.length){p.aparencia.pixels=history.pop();refresh();}});
    add(nav,'Modelo base',()=>{history.push(p.aparencia.pixels.slice());p.aparencia.pixels=modelo(p.aparencia.penteado,p.aparencia.barba);refresh();});
    add(nav,'Espelhar',()=>{history.push(p.aparencia.pixels.slice());for(let y=0;y<16;y++)for(let x=0;x<8;x++){const a=y*16+x,b=y*16+15-x;[p.aparencia.pixels[a],p.aparencia.pixels[b]]=[p.aparencia.pixels[b],p.aparencia.pixels[a]];}refresh();});
    add(nav,'Cancelar',close);
    add(nav,'Salvar personagem',()=>{
      p.nome=p.nome.trim();
      if(!p.nome){alert('Informe um nome para o personagem.');return;}
      const oldSlot=slots[escolhido];
      if(oldSlot&&(oldSlot.nome!==p.nome||oldSlot.race!==p.race||oldSlot.cls!==p.cls)){
        // Identidade alterada: não importar automaticamente progressão de outra raça/classe.
        delete p.progresso;p.nivel=1;p.mundos=[];p.chefes=[];p.titulos=[];
      }
      slots[escolhido]=clean(p);
      if(guardar()){preencher();mostrar();close();}
      else {slots[escolhido]=oldSlot;alert('Não foi possível salvar. Confira o armazenamento do aparelho.');}
    });
    document.body.append(wrap);refresh();
  }
  let cacheKey='', cacheSprite=null;
  function spritePara(u){
    const p=atual(), j=typeof net!=='undefined'?(net.guest?net.p:PL.get('eu')):null;
    if(!p||!j||!u||p.nome!==j.name||p.race!==j.race||p.cls!==j.cls||!p.aparencia.pixels)return null;
    if(typeof net!=='undefined'&&net.guest){if(!net.me||net.me.id!==u.id)return null;}
    else if(u.pl!=='eu')return null;
    if(typeof Cria==='undefined'||typeof spr!=='function')return null;
    const a=p.aparencia, key=JSON.stringify(a);
    if(key===cacheKey)return cacheSprite;
    cacheKey=key;cacheSprite=null;
    const c={a:a.pele,b:a.cabelo,c:a.olhos,d:'#51405a',e:'#d8c4aa'};
    const map='.abcde',rows=[];
    for(let y=0;y<16;y++)rows.push(a.pixels.slice(y*16,y*16+16).map(n=>map[n]).join(''));
    const model=Cria.conferir({v:1,tipo:'enfeite',nome:'Herói',tam:16,cores:c,fps:1,quadros:[{camadas:[rows]}],enfeite:{lugar:'corpo'}});
    if(model.ok)cacheSprite=spr(rows,c);
    return cacheSprite;
  }
  return {base,clean,ler,atual,indice,todos,existe,selecionar,preencher,entrar,aplicar,atualizar,migrar,montar,mostrar,editor,modelo,spritePara};
})();
if(typeof module!=='undefined')module.exports=Herois;
