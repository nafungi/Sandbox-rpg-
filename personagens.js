// Três perfis locais independentes dos três saves de MUNDOS (KEY-ponto*).
// Não importa inventário/XP de uma sala remota: o anfitrião valida a progressão.
const Herois = (() => {
  const KEY = 'sandbox-herois-v1', MAX = 3;
  let escolhido = 0, aberto = false, vinculo = false;
  const base = () => ({nome:'Novo herói',race:0,cls:'guerreiro',nivel:1,especial:null,aparencia:{pele:'#d6a077',cabelo:'#563b30',olhos:'#3e8aaf',altura:100,penteado:0,barba:0,pixels:null},mundos:[],chefes:[],titulos:[]});
  const clean = v => {
    if(!v || typeof v !== 'object' || Array.isArray(v)) return null;
    const q=base(), a=v.aparencia || {};
    q.nome=String(v.nome||'Herói').replace(/[<>\x00-\x1f]/g,'').slice(0,16);
    q.race=Number.isInteger(v.race)&&v.race>=0&&v.race<4?v.race:0;
    q.cls=String(v.cls||q.cls).slice(0,24);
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
  function desenha(c,p){
    const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,160,160);
    const a=p.aparencia, pix=a.pixels;
    const colors=['transparent',a.pele,a.cabelo,a.olhos,'#51405a','#d8c4aa'];
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){
      let k=pix?pix[y*16+x]:((x>=5&&x<=10&&y>=4&&y<=12)?(y<6?2:y===7&&(x===6||x===9)?3:y>=11?4:1):0);
      if(k) {ctx.fillStyle=colors[k];ctx.fillRect(x*10,y*10,10,10);}
    }
  }
  function montar(){
    if(typeof document==='undefined')return;
    const hub=document.getElementById('hub-modes');if(!hub||document.getElementById('hero-slots'))return;
    const box=document.createElement('section');box.id='hero-slots';box.className='hero-slots';
    hub.parentNode.insertBefore(box,hub);mostrar();
  }
  function mostrar(){
    if(typeof document==='undefined')return;
    const box=document.getElementById('hero-slots');if(!box)return;
    box.replaceChildren();
    const h=document.createElement('h3');h.textContent='Seus personagens · até 3';box.append(h);
    const row=document.createElement('div');row.className='hero-grid';box.append(row);
    slots.forEach((p,i)=>{
      const b=document.createElement('button');b.type='button';b.className='hero-slot'+(i===escolhido?' ativo':'');
      const title=document.createElement('strong');title.textContent=p?p.nome:'＋ Criar herói';
      const info=document.createElement('small');info.textContent=p?('Nível '+p.nivel+' · '+p.cls):'Espaço '+(i+1);
      b.append(title,info);b.onclick=()=>selecionar(i);row.append(b);
    });
    const edit=document.createElement('button');edit.type='button';edit.className='hero-edit';edit.textContent=atual()?'Editar aparência':'Criar aparência';edit.onclick=editor;box.append(edit);
    const hint=document.createElement('p');hint.textContent='Personagens e mundos são salvos separadamente neste aparelho. No online a sala valida a evolução.';box.append(hint);
  }
  function editor(){
    if(aberto)return;aberto=true;const old=atual(), p=clean(old||base()), wrap=document.createElement('div');wrap.id='hero-editor';
    wrap.setAttribute('role','dialog');wrap.setAttribute('aria-modal','true');wrap.setAttribute('aria-label','Editor de personagem');
    const panel=document.createElement('section');panel.className='hero-editor-panel';wrap.append(panel);
    const h=document.createElement('h2');h.textContent='Criar aparência';panel.append(h);
    const canvas=document.createElement('canvas');canvas.width=160;canvas.height=160;canvas.style.touchAction='none';canvas.setAttribute('aria-label','Desenho do personagem em grade 16 por 16');panel.append(canvas);
    const colors=document.createElement('div');colors.className='hero-colors';panel.append(colors);
    const fields=document.createElement('div');fields.className='hero-fields';panel.append(fields);
    const input=(label,type,value,onchange)=>{
      const l=document.createElement('label');l.textContent=label;const v=document.createElement('input');v.type=type;v.value=value;v.oninput=()=>onchange(v.value);l.append(v);fields.append(l);return v;};
    input('Nome','text',p.nome,v=>p.nome=v.slice(0,16));
    for(const [key,label] of [['pele','Cor do corpo'],['cabelo','Cabelo'],['olhos','Olhos']])input(label,'color',p.aparencia[key],v=>{p.aparencia[key]=v;desenha(canvas,p);});
    input('Altura (80–120%)','range',p.aparencia.altura,v=>p.aparencia.altura=+v);
    const mk=(name,cb)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=cb;colors.append(b);return b;};
    let tinta=1;const palette=['Borracha','Corpo','Cabelo','Olhos','Roupa','Detalhe'];
    palette.forEach((n,i)=>mk(n,()=>{tinta=i;}));
    const pontos=p.aparencia.pixels||(p.aparencia.pixels=Array.from({length:256},(_,i)=>{const x=i%16,y=i>>4;return x>=5&&x<=10&&y>=4&&y<=12?(y<6?2:y===7&&(x===6||x===9)?3:y>=11?4:1):0;}));
    function pintar(e){const r=canvas.getBoundingClientRect();const x=Math.floor((e.clientX-r.left)*16/r.width),y=Math.floor((e.clientY-r.top)*16/r.height);if(x>=0&&x<16&&y>=0&&y<16){pontos[y*16+x]=tinta;desenha(canvas,p);}}
    canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pintar(e);};canvas.onpointermove=e=>{if(e.buttons)pintar(e);};
    const nav=document.createElement('div');nav.className='hero-editor-nav';panel.append(nav);
    const close=()=>{aberto=false;wrap.remove();};
    for(const [name,cb] of [['Espelhar',()=>{for(let y=0;y<16;y++)for(let x=0;x<8;x++){let a=y*16+x,b=y*16+15-x;[pontos[a],pontos[b]]=[pontos[b],pontos[a]];}desenha(canvas,p);}],['Cancelar',close],['Salvar',()=>{slots[escolhido]=clean(p);if(guardar()){preencher();mostrar();close();}else alert('Não há espaço para guardar o personagem.');}]]){const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=cb;nav.append(b);}
    document.body.append(wrap);desenha(canvas,p);nav.lastChild.focus();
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
  return {base,clean,ler,atual,selecionar,preencher,entrar,aplicar,atualizar,migrar,montar,mostrar,editor,spritePara};
})();
if(typeof module!=='undefined')module.exports=Herois;
