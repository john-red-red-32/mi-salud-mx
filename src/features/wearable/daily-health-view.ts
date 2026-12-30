import type {FeatureContext} from '../shared.js';
import type {DailyCheckIn,DailyMeasurement} from '../../contracts.js';
import {el,button,modal,trend} from '../../ui.js';
import {currentLocale,formatDay} from '../../i18n.js';
import {mexicoToday} from '../profile/model.js';
import {measurements,measurementSummary,addMeasurement,removeMeasurement,checkIns,addCheckIn} from './daily-health.js';
const t=(es:string,en:string,fr:string)=>currentLocale()==='fr-FR'?fr:currentLocale()==='en-GB'?en:es;
const fmt=(n:number,dec=1)=>new Intl.NumberFormat(currentLocale(),{maximumFractionDigits:dec}).format(n);
const missing=()=>t('Sin registrar','Not recorded','Non renseigné');
function popup(title:string,body:HTMLElement){modal(title,body,'wearable');const dialog=Array.from(document.querySelectorAll<HTMLDialogElement>('dialog[open]')).at(-1)!;dialog.classList.add('wd-dialog','daily-dialog');dialog.dataset.i18nOriginal='true';return dialog;}
function field(label:string,type:string,value='',min?:number,max?:number){const input=el('input');input.type=type;input.value=value;if(min!==undefined)input.min=String(min);if(max!==undefined)input.max=String(max);if(type==='number'){input.step='0.1';input.inputMode='decimal';}return {input,node:el('label','field',label,input)};}
function select(label:string,options:ReadonlyArray<[string,string]>){const input=el('select');for(const [v,caption] of options){const o=el('option','',caption);o.value=v;input.append(o);}return {input,node:el('label','field',label,input)};}
const numeric=(input:HTMLInputElement)=>input.value.trim()===''?undefined:input.valueAsNumber;
function submit(form:HTMLFormElement,dialog:HTMLDialogElement,action:()=>Promise<void>,error:HTMLElement){const save=el('button','button',t('Guardar','Save','Enregistrer'));save.type='submit';form.append(error,el('div','daily-actions',button(t('Cancelar','Cancel','Annuler'),()=>dialog.close(),'button secondary'),save));form.addEventListener('submit',e=>{e.preventDefault();if(!form.reportValidity())return;save.disabled=true;error.textContent='';void action().then(()=>dialog.close()).catch(()=>{error.textContent=t('Revisa los datos. Completa al menos un campo de registro.','Check the details. Enter at least one measurement or check-in field.','Vérifiez les données. Renseignez au moins un champ.');save.disabled=false;});});}
function entry(ctx:FeatureContext){
 const savedHeight=measurementSummary(ctx.data).height?.heightCm;
 const date=field(t('Fecha','Date','Date'),'date',mexicoToday());date.input.max=mexicoToday();date.input.required=true;
 const weight=field(t('Peso (kg)','Weight (kg)','Poids (kg)'),'number','',1,700);weight.input.required=true;weight.input.placeholder='0.0';
 const height=field(savedHeight===undefined?t('Estatura (cm)','Height (cm)','Taille (cm)'):t('Estatura (cm, opcional)','Height (cm, optional)','Taille (cm, facultative)'),'number','',30,280);height.input.required=savedHeight===undefined;
 const time=field(t('Hora (opcional)','Time (optional)','Heure (facultative)'),'time'),waist=field(t('Cintura (cm, opcional)','Waist (cm, optional)','Tour de taille (cm, facultatif)'),'number','',20,350);
 const fasted=el('fieldset','daily-fasted',el('legend','',t('¿Fue en ayunas?','Was this fasted?','Étiez-vous à jeun ?')));
 const options=el('div','daily-fasted-options');
 for(const [value,label] of [['yes',t('Sí','Yes','Oui')],['no',t('No','No','Non')],['',t('No especificado','Not specified','Non précisé')]]){const radio=el('input');radio.type='radio';radio.name='fasted';radio.value=value;radio.checked=value==='';options.append(el('label','daily-fasted-option',radio,el('span','',label)));}
 fasted.append(options,el('p','daily-fasted-help',t('Por ejemplo, después de ir al baño por la mañana y antes de comer. No necesitas estar en ayunas para registrar tu peso.','For example, after using the toilet in the morning and before eating. You do not need to fast to record your weight.','Par exemple, après être allé aux toilettes le matin et avant de manger. Il n’est pas nécessaire d’être à jeun pour noter votre poids.')));
 const details=el('details','daily-extra',el('summary','',t('Más detalles (opcional)','More details (optional)','Plus de détails (facultatif)')),el('div','daily-fields',time.node,...(savedHeight===undefined?[]:[height.node,el('p','wd-small',t('Estatura guardada: ','Saved height: ','Taille enregistrée : ')+fmt(savedHeight)+' cm')]),waist.node));
 const form=el('form','daily-form daily-weigh-in',date.node,weight.node,...(savedHeight===undefined?[height.node]:[]),fasted,details,el('p','wd-small',t('Usa solo datos ficticios.','Use fictional data only.','Utilisez uniquement des données fictives.')));
 details.addEventListener('invalid',()=>{details.open=true;},true);
 const error=el('p','daily-error');error.setAttribute('role','alert');
 const dialog=popup(t('Registrar medición','Record measurement','Enregistrer une mesure'),form);
 submit(form,dialog,()=>ctx.update(d=>{const status=fasted.querySelector<HTMLInputElement>('input:checked')?.value;addMeasurement(d,{date:date.input.value,time:time.input.value||undefined,weightKg:numeric(weight.input),heightCm:numeric(height.input),waistCm:numeric(waist.input),fasted:status===undefined||status===''?undefined:status==='yes'},crypto.randomUUID());}),error);
}

const fasting=(v:DailyMeasurement)=>v.fasted===undefined?t('Ayuno no especificado','Fasting not specified','Jeûne non précisé'):v.fasted?t('En ayunas','Fasted','À jeun'):t('Sin ayuno','Not fasted','Non à jeun');
const reading=(v:DailyMeasurement)=>[v.weightKg!==undefined?fmt(v.weightKg)+' kg':'',v.heightCm!==undefined?t('Estatura','Height','Taille')+' '+fmt(v.heightCm)+' cm':'',v.waistCm!==undefined?t('Cintura','Waist','Tour de taille')+' '+fmt(v.waistCm)+' cm':''].filter(Boolean).join(' · ');
function history(ctx:FeatureContext){
 const rows=measurements(ctx.data),weights=rows.filter(x=>x.weightKg!==undefined).reverse();
 const body=el('div','wd-detail daily-history',el('p','wd-small',t('Los registros fueron anotados manualmente o son ejemplos ficticios.','Entries were recorded manually or are fictional examples.','Les entrées sont saisies manuellement ou sont des exemples fictifs.')));
 if(weights.length>1){body.append(el('h3','',t('Historial de peso','Weight history','Historique du poids')),trend(weights.map(x=>x.weightKg!), 'kg'),el('div','daily-chart-dates',el('span','',formatDay(weights[0].date)),el('span','',formatDay(weights[weights.length-1].date))));}
 if(!rows.length)body.append(el('p','',missing()));
 for(const r of rows){const remove=button(t('Eliminar','Remove','Supprimer'),()=>{const confirm=button(t('Confirmar eliminación','Confirm removal','Confirmer la suppression'),()=>{void ctx.update(d=>removeMeasurement(d,r.id)).then(()=>dialog.close()).catch(()=>{confirm.disabled=false;});},'button secondary');confirm.disabled=false;remove.replaceWith(confirm);},'wd-link');
  body.append(el('div','daily-history-row',el('div','',el('strong','',reading(r)),el('p','wd-small',formatDay(r.date)+(r.time?' · '+r.time:'')+' · '+fasting(r))),remove));}
 const dialog=popup(t('Historial de mediciones','Measurement history','Historique des mesures'),body);
}
const moodLabel=(value:DailyCheckIn['mood'])=>value==='good'?t('Bien','Good','Bien'):value==='okay'?t('Regular','Okay','Passable'):value==='low'?t('Bajo','Low','Faible'):missing();
function checkIn(ctx:FeatureContext){
 const date=field(t('Fecha','Date','Date'),'date',mexicoToday());date.input.max=mexicoToday();date.input.required=true;
 const options:ReadonlyArray<[string,string]>=[['',t('No especificado','Not specified','Non précisé')],['good',moodLabel('good')],['okay',moodLabel('okay')],['low',moodLabel('low')]];
 const mood=select(t('Estado de ánimo','Mood','Humeur'),options),energy=select(t('Energía','Energy','Énergie'),options);
 const note=el('textarea');note.maxLength=500;note.rows=3;note.placeholder=t('Por ejemplo, síntomas o cómo te sentiste (opcional)','For example, symptoms or how you felt (optional)','Par exemple, symptômes ou ressenti (facultatif)');
 const form=el('form','daily-form',el('p','wd-small',t('Usa solo datos ficticios.','Use fictional data only.','Utilisez uniquement des données fictives.')),date.node,mood.node,energy.node,el('label','field',t('Observaciones (opcional)','Notes (optional)','Notes (facultatives)'),note));
 const error=el('p','daily-error');error.setAttribute('role','alert');const dialog=popup(t('Mi registro diario','Daily check-in','Mon suivi quotidien'),form);
 submit(form,dialog,()=>ctx.update(d=>addCheckIn(d,{date:date.input.value,mood:(mood.input.value||undefined) as DailyCheckIn['mood'],energy:(energy.input.value||undefined) as DailyCheckIn['energy'],note:note.value||undefined},crypto.randomUUID())),error);
}
export function dailyMeasurementCard(ctx:FeatureContext){
 const m=measurementSummary(ctx.data),weight=m.weight?.weightKg,height=m.height?.heightCm,waist=m.waist?.waistCm;
 return el('section','daily-card daily-measurement',el('h2','',t('Peso y medidas','Weight & measurements','Poids et mesures')),el('div','wd-value',weight===undefined?'—':fmt(weight),weight===undefined?null:el('small','','kg')),el('p','wd-small',m.weight?formatDay(m.weight.date)+(m.weight.time?' · '+m.weight.time:'')+' · '+fasting(m.weight):missing()),el('div','daily-measures',el('div','',el('span','wd-small',t('Estatura','Height','Taille')),el('strong','',height===undefined?'—':fmt(height)+' cm')),el('div','',el('span','wd-small',t('IMC','BMI','IMC')),el('strong','daily-bmi',m.bmi===null?'—':fmt(m.bmi))),waist===undefined?null:el('div','',el('span','wd-small',t('Cintura','Waist','Tour de taille')),el('strong','',fmt(waist)+' cm'))),el('p','wd-small',t('IMC orientativo para adultos, no diagnóstico.','BMI is a contextual adult measure, not a diagnosis.','IMC indicatif chez l’adulte, non diagnostique.')),el('div','daily-actions',button(t('+ Registrar medición','+ Record measurement','+ Enregistrer une mesure'),()=>entry(ctx),'button daily-primary'),button(t('Ver historial','View history','Voir l’historique'),()=>history(ctx),'wd-link')));
}
export function dailyCheckInCard(ctx:FeatureContext){
 const entries=checkIns(ctx.data),last=entries[0];
 return el('section','daily-card daily-check-in',el('h2','',t('Registro diario','Daily check-in','Suivi quotidien')),el('h3','',t('¿Cómo te sientes?','How are you feeling?','Comment vous sentez-vous ?')),last?el('div','daily-last-check',el('p','wd-small',formatDay(last.date)),el('p','',t('Ánimo','Mood','Humeur')+': '+moodLabel(last.mood)+' · '+t('Energía','Energy','Énergie')+': '+moodLabel(last.energy)),last.note?el('p','',last.note):null):el('p','wd-small',t('Energía, estado de ánimo y síntomas','Energy, mood and symptoms','Énergie, humeur et symptômes')),button(t('+ Añadir registro','+ Add check-in','+ Ajouter un suivi'),()=>checkIn(ctx),'button daily-primary'),entries.length?button(t('Ver registros','View check-ins','Voir les suivis'),()=>{popup(t('Mis registros diarios','My daily check-ins','Mes suivis quotidiens'),el('div','wd-detail',...entries.map(x=>el('div','daily-history-row',el('div','',el('strong','',formatDay(x.date)),el('p','',t('Ánimo','Mood','Humeur')+': '+moodLabel(x.mood)+' · '+t('Energía','Energy','Énergie')+': '+moodLabel(x.energy)),x.note?el('p','wd-small',x.note):null)))));},'wd-link'):null);
}
