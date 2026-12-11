import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
try {
 for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
  const page=await browser.newPage({viewport});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4173/#/appointments');
  await page.getByRole('heading',{name:'Mi agenda de salud'}).waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true,'page horizontally overflows '+viewport.width);
  await page.getByRole('button',{name:'Semana',exact:true}).click();
  await page.getByRole('button',{name:'Mes',exact:true}).click();
  await page.getByRole('button',{name:'Preparar mi consulta',exact:true}).first().click();
  const dialog=page.getByRole('dialog');
  await dialog.getByText('11.2 g/dL',{exact:false}).first().waitFor();
  await dialog.getByText('Warfarina',{exact:false}).first().waitFor();
  await dialog.getByText('Ronquidos:',{exact:false}).first().waitFor();
  await dialog.getByRole('button',{name:'Guardar resumen'}).click();
  await dialog.waitFor({state:'detached'});
  await page.getByText('6 días',{exact:true}).waitFor();
  await page.getByLabel('Avisar días antes (vacío: desactivar)').fill('3');
  await page.getByRole('button',{name:'Guardar aviso de reposición'}).click();
  await page.getByRole('heading',{name:'Reposiciones',exact:true}).waitFor();
  await page.getByLabel('Cantidad registrada').fill('30');
  await page.getByRole('button',{name:'Registrar reposición'}).click();
  await page.getByText('30 días',{exact:true}).waitFor();
  await page.reload();
  await page.getByText('30 días',{exact:true}).waitFor();
  await page.locator('.agenda-intro').getByText('Más opciones',{exact:true}).click();await page.getByRole('button',{name:'Reiniciar agenda demo'}).click();
  await page.getByRole('dialog').getByRole('button',{name:'Confirmar',exact:true}).click();
  await page.getByText('6 días',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('Browser workflows passed at '+viewport.width+'×'+viewport.height);
  await page.close();
 }
}finally{await browser.close();}
