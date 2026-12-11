import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({headless:true});
await mkdir('treatment-previews',{recursive:true});
try{
 for(const width of [390,1280]){
 const page=await browser.newPage({viewport:{width,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4173/#/medications');
 await page.getByRole('heading',{name:'Mis medicamentos actuales'}).waitFor();
 const edit=page.getByRole('button',{name:'Editar medicamento',exact:true});await edit.first().click();
 const sheet=page.getByRole('dialog',{name:'Editar medicamento'});await sheet.waitFor();
 await sheet.getByLabel('Dosis registrada',{exact:true}).fill('Dosis ficticia');
 await sheet.getByLabel('Frecuencia',{exact:true}).fill('Frecuencia ficticia');
 await sheet.getByLabel('Inicio del tratamiento').fill('2026-11-01');
 await sheet.getByLabel('Estado del tratamiento').selectOption('completed');
 await sheet.getByLabel('Fecha del cambio').fill('2026-10-01');
 await sheet.getByRole('button',{name:'Guardar medicamento'}).click();
 await sheet.getByRole('alert').getByText(/fechas/).waitFor();
 await sheet.getByLabel('Fecha del cambio').fill('2026-12-01');
 await sheet.getByLabel('Quién indicó el cambio').selectOption('professional');
 await page.screenshot({path:'treatment-previews/'+width+'-edit.png',fullPage:true});
 await sheet.getByRole('button',{name:'Guardar medicamento'}).click();
 await page.getByRole('button',{name:'Ver tratamiento'}).waitFor();
 await page.reload();await page.getByRole('button',{name:'Ver tratamiento'}).click();
 const history=page.getByRole('dialog',{name:'Ver tratamiento'});await history.getByText('Dosis ficticia',{exact:true}).waitFor();await history.getByText('Tratamiento finalizado',{exact:true}).waitFor();
 await page.screenshot({path:'treatment-previews/'+width+'-history.png',fullPage:true});
 await history.getByRole('button',{name:'Editar historial'}).click();const correction=page.getByRole('dialog',{name:'Editar historial'});await correction.getByLabel('Fecha del cambio').fill('2026-12-02');await correction.getByRole('button',{name:'Guardar medicamento'}).click();
 await page.getByRole('button',{name:'Ver tratamiento'}).click();await page.getByRole('button',{name:'Registrar nuevo tratamiento'}).click();
 await page.getByRole('heading',{name:'Confirma tu medicamento'}).waitFor();
 assert.equal(await page.getByLabel('Dosis registrada',{exact:true}).inputValue(),'');assert.equal(await page.getByLabel('Frecuencia',{exact:true}).inputValue(),'');assert.equal(await page.locator('#ms-confirm').isChecked(),false);
 await page.getByRole('button',{name:'Cancelar',exact:true}).click();
 assert.deepEqual(errors,[]);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 console.log('PASS '+width+'px: edit, invalid dates, completion, history reload, correction and new episode confirmation.');
 await page.close();
 }
}finally{await browser.close();}
