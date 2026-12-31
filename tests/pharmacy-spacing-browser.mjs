import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.DESKATHON_URL||'http://127.0.0.1:4173/';await mkdir('pharmacy-screenshots',{recursive:true});
const browser=await chromium.launch();
try{for(const width of [320,390,768,1024,1280]){
 const page=await browser.newPage({viewport:{width,height:900}});
 for(const locale of ['es-MX','en-GB','fr-FR']){
  await page.goto(base+'#/commercial');await page.locator('.pharmacy-redesign').waitFor();
  await page.evaluate(l=>localStorage.setItem('mi-salud-locale-v1',l),locale);await page.reload();await page.locator('.pharmacy-redesign').waitFor();await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.locator('#shop-refills').isVisible(),false);
  const storefront=await page.evaluate(()=>{const out=[],r=n=>n.getBoundingClientRect();if(document.documentElement.scrollWidth>innerWidth+2)out.push('page overflow');for(const card of document.querySelectorAll('.shop-product')){const a=r(card);for(const c of card.querySelectorAll('.shop-product-art,.shop-product-copy,.shop-product-action')){const b=r(c);if(b.left<a.left-1||b.right>a.right+1)out.push('store card overflow '+c.className);}}for(const card of document.querySelectorAll('.shop-product')){const art=card.querySelector('.shop-product-art'),copy=card.querySelector('.shop-product-copy'),img=art.querySelector('img');const a=r(art),b=r(copy);if(a.bottom>b.top+1)out.push('art overlaps title');if(img){const i=r(img);if(i.top<a.top-1||i.bottom>a.bottom+1||i.left<a.left-1||i.right>a.right+1)out.push('packshot escaped art');}}if(getComputedStyle(document.body).backgroundColor!=='rgb(255, 255, 255)')out.push('nonwhite page canvas');const search=r(document.querySelector('.shop-search'));if(search.height<48)out.push('search too small');const category=r(document.querySelector('.shop-categories'));if(category.right>innerWidth)out.push('category strip overflow');return out;});assert.deepEqual(storefront,[],width+' '+locale+' shop');
  await page.screenshot({path:'pharmacy-screenshots/storefront-'+width+'-'+locale+'.png',fullPage:true});
  await page.locator('[data-action=pharmacy-refills]').click();await page.locator('#shop-refills').waitFor();
  const errors=await page.evaluate(()=>{
   const out=[],r=n=>n.getBoundingClientRect(),style=n=>getComputedStyle(n);const check=(ok,label)=>{if(!ok)out.push(label)};
   check(document.documentElement.scrollWidth<=innerWidth+2,'page overflow');
   for(const row of document.querySelectorAll('.pharmacy-identity,.pharmacy-med-header,.pharmacy-service')){
    const icon=row.querySelector(':scope > .mi-icon-chip'),text=row.querySelector(':scope > .pharmacy-identity-copy,:scope > .pharmacy-med-name,:scope > .pharmacy-service-title');if(!icon||!text)continue;
    if(!row.getClientRects().length)continue;const a=r(icon),b=r(text),s=r(icon.querySelector('svg'));check(a.right+5<=b.left,'icon/title overlap '+row.className);check(a.width<=36&&s.width<=20,'icon size '+row.className);check(s.left>=a.left&&s.right<=a.right&&s.top>=a.top&&s.bottom<=a.bottom,'svg escaped chip');
   }
   for(const card of document.querySelectorAll('.pharmacy-preferred,.pharmacy-refill,.pharmacy-service')){if(!card.getClientRects().length)continue;const a=r(card);for(const c of card.children){const b=r(c);check(b.left>=a.left-1&&b.right<=a.right+1,'card overflow '+c.className)}}
   for(const row of document.querySelectorAll('.pharmacy-actions')){if(!row.getClientRects().length)continue;const bs=[...row.children];for(const b of bs){const s=style(b);check(parseFloat(s.paddingLeft)>=14&&parseFloat(s.paddingRight)>=14&&r(b).height>=44,'button padding/height');}for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++){const a=r(bs[i]),b=r(bs[j]);check(a.right+9<=b.left||b.right+9<=a.left||a.bottom+9<=b.top||b.bottom+9<=a.top,'button gap');}}
   return out;
  });assert.deepEqual(errors,[],width+' '+locale);await page.screenshot({path:'pharmacy-screenshots/spacing-'+width+'-'+locale+'.png',fullPage:true});
 }await page.close();
}console.log('PASS: pharmacy icon geometry, card bounds and button spacing at 5 widths × 3 locales.');}finally{await browser.close();}
