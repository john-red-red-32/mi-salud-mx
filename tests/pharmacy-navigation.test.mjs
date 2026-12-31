import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalogue} from '../dist/src/features/referrals/catalogue.js';
const app=readFileSync(new URL('../src/app.ts',import.meta.url),'utf8');
const dashboard=readFileSync(new URL('../src/dashboard.ts',import.meta.url),'utf8');
test('appointments immediately follow medications in route order',()=>{
 const routes=app.match(/export const routes=\[(.*?)\] as const;/s)[1];
 const ids=[...routes.matchAll(/\['([^']+)'/g)].map(m=>m[1]);
 assert.equal(ids[ids.indexOf('medications')+1],'appointments');
 assert.ok(ids.includes('research'),'retain research route for future use');
});
test('research is hidden from navigation, search and dashboard notices',()=>{
 assert.ok(app.includes("if(id==='partnerDemo'||id==='research')continue;"));
 assert.ok(app.includes("if(key==='partnerDemo'||key==='research')continue;"));
 assert.ok(!dashboard.includes("ctx.go('research')"));
});

const pharmacy=readFileSync(new URL('../src/features/referrals/index.ts',import.meta.url),'utf8');
test('pharmacy immediately follows home and research stays hidden',()=>{
 assert.ok(app.includes("['home','Inicio','⌂'],['commercial','Mi farmacia','◇']"));
});
test('fictional mini-store shows cross-branch availability without real reservation',()=>{
 assert.ok(catalogue.some(p=>p.local===0&&p.nearby===5&&!p.referenceOnly));
 assert.ok(pharmacy.includes('No se ha enviado ni reservado ningún producto.'));
 assert.ok(!pharmacy.includes("root.append(info('Mi Salud Plus'"));
});
test('homepage prioritises safety, refills and daily health with direct pharmacy actions',()=>{
 const safety=dashboard.indexOf('if(notices.safety)root.append(notices.safety);');
 const main=dashboard.indexOf("root.append(el('div','home-columns'");
 const labs=dashboard.indexOf("if(notices.labs)root.append(el('div','home-attention-footer',notices.labs))");
 assert.ok(safety>=0&&main>safety&&labs>main,'verified safety stays prominent; lab notices follow the main cards');
 assert.ok(dashboard.includes('safetyRows.append(b)'));
 assert.ok(dashboard.includes("'home-notice home-lab-notice'"));
 assert.ok(dashboard.includes('refillCard(ctx),dailyCard(ctx),appointmentCard(ctx)'));
 assert.ok(dashboard.includes('pharmacyCard(ctx),assistantCard(ctx),shortcuts(ctx)'));
 assert.ok(dashboard.includes("ctx.go('commercial','pharmacy-refills')"));
 assert.ok(dashboard.includes("ctx.go('commercial','repeat-'+p.id)"));
 assert.ok(dashboard.includes('refillGate(d,m.id)'));
 assert.ok(dashboard.includes('openConsultation(ctx,true)'));
 assert.ok(pharmacy.includes("action.dataset.action='repeat-'+p.id"));
});

test('preferred branch selector stays within the configured chain and separates chain switching',()=>{
 assert.ok(pharmacy.includes("t('Cambiar sucursal','Change branch','Changer de succursale')"));
 assert.ok(pharmacy.includes('chainBranches(context,s.preference).filter'));
 assert.ok(pharmacy.includes("shop-branch-list"));
 assert.ok(pharmacy.includes("shop-chain-footer"));
 assert.ok(pharmacy.includes("window.location.assign('/demo/?switch=1')"));
 assert.ok(pharmacy.includes("shop-branch-label"));
});
