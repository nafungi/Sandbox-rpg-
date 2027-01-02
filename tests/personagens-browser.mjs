import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import assert from 'node:assert/strict';
const src=await readFile(new URL('../personagens.js', import.meta.url));
const html='<!DOCTYPE html><html lang="pt-BR"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="hub-modes"></div><script src="/personagens.js"></script><script>Herois.montar()</script></body></html>';
const server=createServer((req,res)=>{res.setHeader('content-type',req.url==='/personagens.js'?'text/javascript':'text/html');res.end(req.url==='/personagens.js'?src:html);});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const browser=await chromium.launch({headless:true});
try {
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await page.goto('http://127.0.0.1:'+server.address().port+'/');
 assert.equal(await page.locator('.hero-slot').count(),3);
 await page.locator('.hero-slot').nth(1).click();
 await page.locator('.hero-edit').click();
 assert.equal(await page.locator('#hero-editor canvas').count(),1);
 await page.locator('.hero-fields input[type=text]').fill('Pixel Hero');
 await page.locator('.hero-colors button').nth(2).click();
 await page.locator('#hero-editor canvas').click({position:{x:110,y:50}});
 await page.locator('.hero-editor-nav button').last().click();
 assert.equal(await page.locator('#hero-editor').count(),0);
 assert.match(await page.locator('.hero-slot').nth(1).innerText(),/Pixel Hero/);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('sandbox-herois-v1')).slots[1].aparencia.pixels.length),256);
 await page.reload();
 assert.match(await page.locator('.hero-slot').nth(1).innerText(),/Pixel Hero/);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('sandbox-herois-v1')).ativo),1);
 console.log('OK: 3 slots, editor móvel, desenho, persistência após reload');
} finally {await browser.close();await new Promise(ok=>server.close(ok));}
