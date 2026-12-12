// Shared measurement identities; aliases do not combine distinct tests or units.
export const normalizeLab=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[‐‑–—]/g,'-').replace(/\s+/g,' ').trim();
type Entry={name:string;en:string;fr:string;aliases:string[]};
export const labNames:Entry[]=[
{name:'Hemoglobina',en:'Haemoglobin',fr:'Hémoglobine',aliases:['hb','hgb','hemoglobin','haemoglobin']},
{name:'Hematocrito',en:'Haematocrit',fr:'Hématocrite',aliases:['hematocrit','haematocrit','hct']},
{name:'Leucocitos',en:'White blood cells',fr:'Leucocytes',aliases:['white blood cell count','white blood cells','wbc','globulos blancos','globules blancs','leucocytes']},
{name:'Neutrófilos absolutos',en:'Absolute neutrophil count',fr:'Neutrophiles absolus',aliases:['absolute neutrophils','absolute neutrophil count','anc','neutrofilos absolutos','neutrophiles absolus']},
{name:'Neutrófilos %',en:'Neutrophils %',fr:'Neutrophiles %',aliases:['neutrophil percentage','porcentaje de neutrofilos','neutrophiles %']},
{name:'Linfocitos absolutos',en:'Absolute lymphocyte count',fr:'Lymphocytes absolus',aliases:['absolute lymphocytes','alc','linfocitos absolutos','lymphocytes absolus']},
{name:'Linfocitos %',en:'Lymphocytes %',fr:'Lymphocytes %',aliases:['lymphocyte percentage','porcentaje de linfocitos','pourcentage de lymphocytes']},
{name:'Ferritina',en:'Ferritin',fr:'Ferritine',aliases:['ferritin','ferritine']},
{name:'Hierro sérico',en:'Serum iron',fr:'Fer sérique',aliases:['serum iron','fer serique','hierro serico']},
{name:'25-OH vitamina D',en:'25-OH vitamin D',fr:'25-OH vitamine D',aliases:['25-oh vitamin d','25 oh vitamin d','25 oh vitamina d','25-hydroxyvitamin d','25 hydroxy vitamin d','25-hidroxivitamina d','25-oh vitamine d','vitamina d','vitamin d','vitamine d','25(oh)d','calcidiol']},
{name:'1,25-dihidroxivitamina D',en:'1,25-dihydroxyvitamin D',fr:'1,25-dihydroxyvitamine D',aliases:['1,25 dihydroxyvitamin d','1,25-dihydroxyvitamin d','1,25-dihydroxyvitamine d','1,25(oh)2d','calcitriol']},
{name:'Vitamina B12',en:'Vitamin B12',fr:'Vitamine B12',aliases:['vitamin b12','vitamine b12','vitamina b 12','vitamin b 12','b12','cobalamina','cobalamin','cobalamine']},
{name:'Folato',en:'Folate',fr:'Folates',aliases:['folate','folates','acido folico','folic acid','acide folique','vitamina b9','vitamin b9','vitamine b9']},
{name:'Glucosa',en:'Glucose',fr:'Glucose',aliases:['glucose','glucemia','glycemie','blood sugar']},
{name:'Hemoglobina glucosilada',en:'HbA1c',fr:'Hémoglobine glyquée',aliases:['hemoglobina glicada','hba1c','a1c','glycated haemoglobin','glycated hemoglobin','hemoglobine glyquee']},
{name:'TSH',en:'TSH',fr:'TSH',aliases:['thyroid stimulating hormone','hormona estimulante de la tiroides','thyreostimuline']},
{name:'T4 libre',en:'Free T4',fr:'T4 libre',aliases:['free t4','ft4','thyroxine libre']},
{name:'T4 total',en:'Total T4',fr:'T4 totale',aliases:['total t4','t4 totale']},
{name:'T3 libre',en:'Free T3',fr:'T3 libre',aliases:['free t3','ft3']},
{name:'T3 total',en:'Total T3',fr:'T3 totale',aliases:['total t3','t3 totale']},
{name:'Creatinina',en:'Creatinine',fr:'Créatinine',aliases:['creatinine']},
{name:'Filtrado glomerular estimado',en:'Estimated GFR',fr:'DFG estimé',aliases:['egfr','estimated gfr','dfge','tfg estimada']},
{name:'Urea',en:'Urea',fr:'Urée',aliases:['uree']},
{name:'Nitrógeno ureico',en:'Blood urea nitrogen',fr:'Azote uréique sanguin',aliases:['bun','blood urea nitrogen']},
{name:'Colesterol total',en:'Total cholesterol',fr:'Cholestérol total',aliases:['total cholesterol','cholesterol total','colesterol','cholesterol']},
{name:'Colesterol HDL',en:'HDL cholesterol',fr:'Cholestérol HDL',aliases:['hdl','hdl cholesterol','cholesterol hdl']},
{name:'Colesterol LDL',en:'LDL cholesterol',fr:'Cholestérol LDL',aliases:['ldl','ldl cholesterol','cholesterol ldl']},
{name:'Triglicéridos',en:'Triglycerides',fr:'Triglycérides',aliases:['triglycerides']},
{name:'ALT',en:'ALT',fr:'ALAT',aliases:['alat','tgp','sgpt','alanina aminotransferasa','alanine aminotransferase']},
{name:'AST',en:'AST',fr:'ASAT',aliases:['asat','tgo','sgot','aspartato aminotransferasa','aspartate aminotransferase']},
{name:'GGT',en:'GGT',fr:'GGT',aliases:['gamma glutamil transferasa','gamma glutamyl transferase']},
{name:'Fosfatasa alcalina',en:'Alkaline phosphatase',fr:'Phosphatases alcalines',aliases:['alkaline phosphatase','alp','phosphatases alcalines']},
{name:'Bilirrubina total',en:'Total bilirubin',fr:'Bilirubine totale',aliases:['total bilirubin','bilirubine totale']},
{name:'Bilirrubina directa',en:'Direct bilirubin',fr:'Bilirubine directe',aliases:['direct bilirubin','bilirubine directe']},
{name:'Albúmina',en:'Albumin',fr:'Albumine',aliases:['albumin','albumine']},
{name:'Proteína C reactiva',en:'C-reactive protein',fr:'Protéine C réactive',aliases:['crp','c reactive protein','c-reactive protein']},
{name:'Plaquetas',en:'Platelets',fr:'Plaquettes',aliases:['platelets','plaquettes','plt']},
{name:'Sodio',en:'Sodium',fr:'Sodium',aliases:['sodium']},{name:'Potasio',en:'Potassium',fr:'Potassium',aliases:['potassium']},
{name:'Magnesio',en:'Magnesium',fr:'Magnésium',aliases:['magnesium']},{name:'Calcio',en:'Calcium',fr:'Calcium',aliases:['calcium']}
];
export function aliasesFor(e:Entry){return [...new Set([e.name,e.en,e.fr,...e.aliases].map(normalizeLab))];}
export function canonicalLab(name:string){const key=normalizeLab(name);return labNames.find(e=>aliasesFor(e).includes(key))?.name;}
export function localizedLab(name:string,l:string){const e=labNames.find(x=>x.name===name);return l.startsWith('en')?e?.en||name:l.startsWith('fr')?e?.fr||name:name;}
// Opaque, stable identifier for a canonical measurement + compatible unit, not a patient value.
export function labLinkId(key:string){let a=2166136261,b=0x9e3779b9;for(const c of key){const n=c.codePointAt(0)!;a=Math.imul(a^n,16777619);b=Math.imul(b^n,2246822519);}return 'm-'+(a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0');}
export function labHref(key:string){return '/#/labs?result='+labLinkId(key);}
