import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import assert from 'node:assert/strict';
const root=process.cwd();
const types={'.js':'text/javascript','.css':'text/css','.json':'application/json','.html':'text/html','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.ogg':'audio/ogg'};
const server=createServer(async(req,res)=>{try{const path=normalize(decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(path.includes('..'))throw Error('path');const file=join(root,path==='/'?'index.html':path);const bytes=await readFile(file);res.writeHead(200,{'content-type':types[extname(file)]||'application/octet-stream','cache-control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end('not found');}});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
 await page.locator('#s-solo').click();
 await page.locator('#hero-game-select .hero-selector').waitFor();
 assert.equal(await page.locator('#prace').isVisible(),false,'forja antiga deve estar oculta');
 assert.equal(await page.locator('#hero-game-select .hero-figure').count(),3);
 await page.locator('#go').click();
 await page.locator('#hero-editor').waitFor();
 await page.locator('.hero-nome input').fill('Aventureiro');
 await page.locator('.hero-classe [data-v="mago"]').click();
 assert.equal(await page.locator('.hero-especial').count(),0,'sem escolha de habilidade');
 await page.locator('.hero-salvar').click();
 assert.ok(await page.evaluate(()=>SKILLS[Herois.atual().especial]?.[1]===1),'habilidade sorteada');
 assert.equal(await page.locator('#hero-editor').count(),0);
 assert.match(await page.locator('#hero-game-select .hero-figure.principal').innerText(),/Aventureiro/);
 assert.equal(await page.locator('#prace').isVisible(),false);
 assert.equal(await page.locator('#go').isVisible(),true);
 // entra no mundo: o herói usa quadros do mesmo tamanho dos outros bonecos
 await page.locator('#go').click();
 await page.waitForFunction(()=>typeof PL!=='undefined'&&PL.get('eu')?.ap&&meUnit());
 const t=await page.evaluate(()=>{const u=meUnit(),q=Herois.quadros(u);return {n:q.length,w:q[0].width,h:q[0].height,wn:S.unit[u.k][0].width};});
 assert.equal(t.n,4);assert.equal(t.w,12);assert.ok(t.h<=13);
 assert.equal(errors.length,0,'erros JS: '+errors.join('; '));
 console.log('OK: jogo completo, Nova aventura sem forja antiga, seleção e criação de personagem em viewport móvel');
}finally{await browser.close();await new Promise(ok=>server.close(ok));}
