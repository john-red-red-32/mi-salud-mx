import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
try{
 const ctx=await browser.newContext({viewport:{width:1440,height:900}});
 const page=await ctx.newPage();
 await page.route('**/api/voice/capabilities*',r=>r.fulfill({json:{transcribe:true,speak:true,plan:false}}));
 await page.route('**/api/voice/speak',r=>r.fulfill({status:503,body:'stub; no provider call'}));
 await page.addInitScript(()=>{window.__micRequests=0;Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:()=>{window.__micRequests++;return new Promise(()=>{});}});});
 const old='https://e1bb057a.mi-salud-mx.pages.dev';
 await page.goto(old+'/#/voice');await page.getByRole('button',{name:'Comenzar',exact:true}).click();
 await page.waitForFunction(()=>window.__micRequests===1);
 await page.getByRole('textbox',{name:'Tu mensaje'}).fill('¿Qué medicamentos tengo registrados?');
 const send=page.getByRole('button',{name:'Enviar',exact:true});
 assert.equal(await send.isDisabled(),true,'deployed baseline blocks typed input while permission pending');
 console.log('HOSTED_BASELINE '+JSON.stringify({host:old,viewport:'1440x900',microphoneRequests:await page.evaluate(()=>window.__micRequests),sendDisabled:await send.isDisabled(),status:await page.locator('.msv-record-time').textContent(),mode:'deliberately unresolved synthetic permission'}));
 await ctx.close();
}finally{await browser.close();}
