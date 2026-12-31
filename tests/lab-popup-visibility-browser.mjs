import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

const base=process.env.DESKATHON_URL||'http://127.0.0.1:4173/';
const source=base.includes('.pages.dev')?'production':'local';
const screenshotDir='artifacts/lab-popup-visibility';
await mkdir(screenshotDir,{recursive:true});
const browser=await chromium.launch({headless:true});
const widths=[1280,1440,390];
const labs=['Hemoglobina','Neutrófilos','Ferritina'];
function contrast(one,two){
 const parse=s=>{const values=s.match(/[0-9.]+/g)?.map(Number)||[];assert(values.length>=3,'invalid CSS colour '+s);
  const rgb=values.slice(0,3).map(n=>{const c=n/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;});return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;};
 const a=parse(one),b=parse(two);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
}
try{
 for(const width of widths){
  const page=await browser.newPage({viewport:{width,height:800},isMobile:width===390,hasTouch:width===390});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const version=await page.request.get(base+'build-info.json');assert(version.ok(),'build-info unavailable');
  const info=await version.json();
  if(source==='production'&&process.env.GITHUB_SHA)assert.equal(info.commit,process.env.GITHUB_SHA,'wrong deployed version');
  for(const name of labs){
   await page.goto(base+'#/labs',{waitUntil:'domcontentloaded'});
   const tile=page.locator('.lab-row').filter({hasText:name}).first();await tile.click();
   const dialog=page.locator('dialog.dialog[open]').last();
   await dialog.waitFor({state:'visible'});
   // Allow the 160ms dialog entrance animation to settle before measuring a stable position.
   await page.waitForTimeout(230);
   assert.equal(await dialog.locator(':scope > .lab-detail').count(),1,'wrong dialog component');
   const close=dialog.locator(':scope > .mi-popup-header > button.mi-popup-close');
   assert.equal(await close.count(),1,'close control missing from DOM');
   assert(await close.isVisible(),'close control is not visibly rendered');
   assert.match(await close.getAttribute('aria-label')||'',/^(Cerrar|Close|Fermer)$/,'close has no accessible name');
   assert(await dialog.locator('.lab-chart svg').count()>0,'historical graph lost');
   assert(await dialog.locator('.lab-history-row').count()>0,'lab history lost');
   assert(await dialog.locator('.lab-edu-classification').count()>0,'educational explanation lost');
   const measure=()=>dialog.evaluate(d=>{
    const b=d.querySelector(':scope > .mi-popup-header > .mi-popup-close');
    const sc=d.querySelector(':scope > .lab-detail');
    const x=b.getBoundingClientRect(),box=d.getBoundingClientRect(),style=getComputedStyle(b),scrollStyle=getComputedStyle(sc);
    const at=document.elementFromPoint(x.left+x.width/2,x.top+x.height/2);
    return {button:{x:x.x,y:x.y,width:x.width,height:x.height,right:x.right,bottom:x.bottom},dialog:{x:box.x,y:box.y,right:box.right,bottom:box.bottom},viewport:{width:innerWidth,height:innerHeight},paint:{background:style.backgroundColor,color:style.color,opacity:style.opacity,visibility:style.visibility,display:style.display},scroll:{top:sc.scrollTop,height:sc.scrollHeight,client:sc.clientHeight,overflow:scrollStyle.overflowY},hit:at===b||b.contains(at)};
   });
   const inspect=(m,when)=>{
    const {button:b,dialog:d,viewport:v,paint:p}=m;
    assert(b.width>=44&&b.height>=44,when+' touch target '+JSON.stringify(m));
    assert(b.x>=d.x-1&&b.right<=d.right+1&&b.y>=d.y-1&&b.bottom<=d.bottom+1,when+' outside dialog '+JSON.stringify(m));
    assert(b.x>=0&&b.right<=v.width&&b.y>=0&&b.bottom<=v.height,when+' outside viewport '+JSON.stringify(m));
    assert(d.right-b.right>=0&&d.right-b.right<30,when+' not top-right '+JSON.stringify(m));
    assert(b.y-d.y>=0&&b.y-d.y<35,when+' not at top '+JSON.stringify(m));
    assert(m.hit,when+' close obscured '+JSON.stringify(m));
    assert(p.opacity==='1'&&p.visibility==='visible'&&p.display!=='none',when+' close hidden '+JSON.stringify(m));
    assert(contrast(p.background,p.color)>=4.5,when+' close symbol lacks contrast '+JSON.stringify(m));
    assert(contrast(p.background,'rgb(255,254,250)')>=3,when+' close button blends into popup '+JSON.stringify(m));
   };
   const before=await measure();inspect(before,'before scrolling');
   if(name==='Hemoglobina')await page.screenshot({path:`${screenshotDir}/${source}-${width}-before.png`,animations:'disabled'});
   await dialog.locator(':scope > .lab-detail').evaluate(n=>{n.scrollTop=n.scrollHeight});
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const after=await measure();inspect(after,'after scrolling');
   assert(after.scroll.top>30,'long blood-test detail did not scroll internally: '+JSON.stringify(after));
   assert(Math.abs(after.button.y-before.button.y)<2,'close button moved during scrolling: '+JSON.stringify({before,after}));
   if(name==='Hemoglobina')await page.screenshot({path:`${screenshotDir}/${source}-${width}-scrolled.png`,animations:'disabled'});
   await close.click();await dialog.waitFor({state:'detached'});
   assert.deepEqual(errors,[],'page errors encountered');
   console.log('PASS '+source+' '+width+' '+name+' '+JSON.stringify({build:info.commit,before,after}));
  }
  await page.close();
 }
}finally{await browser.close()}
