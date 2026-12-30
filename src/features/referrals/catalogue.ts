// Public category bestseller listings, captured 2026-12-29. No retailer-wide rank is available.
// Names and displayed MXN prices are factual reference data, not pharmacy offers.
// No clinical claims, stock feed, or retailer partnership.
export const catalogueSources={
 sun:'https://www.farmaciasguadalajara.com/bloqueadores.html',
 skin:'https://www.farmaciasguadalajara.com/dermo.html',
 home:'https://www.farmaciasguadalajara.com/limpieza.html',
 baby:'https://www.farmaciasguadalajara.com/bebes.html',
 medicine:'https://www.farmaciasguadalajara.com/farmacia.html',
 vitamins:'https://www.farmaciasguadalajara.com/vitaminas-y-suplementos.html'
} as const;
export type CatalogueCategory=keyof typeof catalogueSources;
export interface CatalogueProduct {id:string;name:string;brand:string;price:number;category:CatalogueCategory;local:number;nearby:number;referenceOnly:boolean;photo?:string;photoSource?:string}
const records:readonly (readonly [string,string,number,CatalogueCategory])[]=[
 ["Protector Solar Facial Nivea Sun FPS50+ Control Manchas Luminous 630, 40 ml.","NIVEA",347.5,"sun"],
 ["Nivea Sun Protect & Refresh Sport Protector Solar FPS 50, 200 ml.","NIVEA",390,"sun"],
 ["Gel Humectante Banana Boat de Aloe Vera, 230 gr.","BANANA BOAT",159.5,"sun"],
 ["Protector Solar Nuvel Sun Care Ultra Protección 50 FPS, 120 ml.","NUVEL",95,"sun"],
 ["Nivea Sun Protección & Hidratación Protector Solar FPS 50+, 200 ml.","NIVEA",390,"sun"],
 ["Protector Solar Hawaiian Tropic Island Sport en Spray FPS 50, 220 ml.","HAWAIIAN TROPIC",391,"sun"],
 ["Loción Protectora Solar Hawaiian Tropic Island Sport FPS50, 60 ml.","HAWAIIAN TROPIC",111,"sun"],
 ["Protector Solar Hawaiian Tropic Ozono en Loción FPS50+, 240 ml.","HAWAIIAN TROPIC",368,"sun"],
 ["Nivea Sun Kids Swim & Play Protector Solar Hidratante FPS 50+, 150 ml.","NIVEA",382,"sun"],
 ["Protector Solar Sport Pharmalife Crema Facial y Corporal FPS 50, 125 gr.","PHARMALIFE",98.9,"sun"],
 ["Protector Solar Banana Boat Aqua Protect Sport en Loción FPS50+, 236 ml.","BANANA BOAT",345,"sun"],
 ["Bloqueador Protección Muy Alta FPS50+ 125gr Pharmalife","PHARMALIFE",98.9,"sun"],
 ["Nivea Sun Protección & Piel Sensible Protector Solar FPS 50+, 200 ml.","NIVEA",390,"sun"],
 ["Protector Solar Banana Boat Loción Dry Balance Sport FPS50+, 60 ml.","BANANA BOAT",111,"sun"],
 ["Bloqueador Solar Kids Crema 125gr FPS50+ Pharmalife","PHARMALIFE",98.9,"sun"],
 ["Protector Solar Sunbeat Procare en Loción FPS50+, 35 gr.","SUNBEAT",50,"sun"],
 ["Protector Solar Facial Nivea Sun FPS 50+ Fluido Diario Invisible + Anti-Oxidantes para Todo Tipo de Piel, 40 ml.","NIVEA",352.5,"sun"],
 ["Protector Solar Playa Sunbeat Procare FPS50+, 200 gr.","SUNBEAT",217.5,"sun"],
 ["Mounjaro 5mg/0.5ml Solución Inyectable, Frasco ámpula de dosis única.","MOUNJARO",1350,"medicine"],
 ["Ozempic 1.34mg/ml Solución Inyectable Pluma Precargada, 1.5 ml.","OZEMPIC",3149,"medicine"],
 ["Fosamax Plus 70mg/5600UI, 4 Comprimidos.","FOSAMAX",2126.11,"medicine"],
 ["Indaflex 2.5% Crema, 40 gr.","INDAFLEX",389.47,"medicine"],
 ["Diclofenaco 100 mg, 50 Tabletas Pharmalife.","PHARMALIFE",43,"medicine"],
 ["Voltaren Emulgel 2.32% Gel, 50 gr.","VOLTAREN",149,"medicine"],
 ["Cetaphil Crema Hidratante, 453 gr.","CETAPHIL",363.99,"skin"],
 ["Cetaphil Barra Dermolimpiadora de Limpieza Suave, 127 gr.","CETAPHIL",215.78,"skin"],
 ["Heliocare 360°, 30 Cápsulas de 490 mg c/u.","HELIOCARE",756,"skin"],
 ["Avène Agua Termal Pieles Sensibles, 300 ml.","AVÉNE",430.99,"skin"],
 ["Dexeryl Crema Emoliente Piel Seca a Muy Seca, 500 gr.","DEXERYL",313.99,"skin"],
 ["La Roche Posay Bálsamo Calmante Reparador Cicaplast Baume B5+, 40 ml.","LA ROCHE POSAY",336.5,"skin"],
 ["Serum Facial Sesderma Azelac Ru Clarificante, 30 ml.","SESDERMA",701.45,"skin"],
 ["Avène Cicalfate+ Crema Reparadora Protectora, 100 ml.","AVÉNE",609,"skin"],
 ["La Roche Posay Protector Solar Anthelios UVMune 400 FPS 50+ Gel Crema con Color, 50 ml.","LA ROCHE POSAY",587.6,"skin"],
 ["Cetaphil Barra Antibacterial Dermolimpiadora, 127 gr.","CETAPHIL",215.78,"skin"],
 ["La Roche Posay Protector Solar Anthelios UVMune 400 FPS 50+ Gel Crema, 50 ml.","LA ROCHE POSAY",587.6,"skin"],
 ["Toallitas Limpiadoras Blephaclean para Párpados y Pieles Sensibles, 30 pzas.","BLEPHACLEAN",370.99,"skin"],
 ["Ducray Kelual DS Original Shampoo de Tratamiento, 100 ml.","DUCRAY",539.67,"skin"],
 ["Mustela Hydra Bebé Loción Corporal, 300 ml.","MUSTELA",164.01,"skin"],
 ["Pomada Eucerin Aquaphor Reparadora, 49 gr.","EUCERIN",217,"skin"],
 ["Isdin Fusion Water Magic SPF 50 Oil Control, 50 ml.","ISDIN",585.47,"skin"],
 ["Isdin Woman Gel Crema Hidratante Vaginal, 12 Aplicadores.","ISDIN",601,"skin"],
 ["Dexeryl Crema Emoliente, 250 gr.","DEXERYL",215.99,"skin"],
 ["Cetaphil Barra de Limpieza Profunda, 127 gr.","CETAPHIL",215.78,"skin"],
 ["La Roche Posay Limpiador Facial Effaclar Gel Purificante Para Piel Mixta a Grasa, 400 ml.","LA ROCHE POSAY",406.98,"skin"],
 ["Pañales para Bebé KleenBebé Comodisec Etapa 6 XJ, 46 pzas.","KLEENBEBÉ",149,"baby"],
 ["Pañales para Bebé KleenBebé Comodisec Etapa 6 XJ, 40 pzas.","KLEENBEBÉ",149,"baby"],
 ["Pañales para Bebé KleenBebé Comodisec Etapa 5 J, 46 pzas.","KLEENBEBÉ",212.5,"baby"],
 ["Toallitas Húmedas Huggies Cuidado Hidratante, 80 pzas.","HUGGIES",34.5,"baby"],
 ["Pañales para Bebé Huggies UltraConfort Etapa 6 Niña, 40 pzas.","HUGGIES",461.5,"baby"],
 ["Pañal Bbtips Sensitive Talla 7 XXL Grande, 40 Pañales.","BBTIPS",199,"baby"],
 ["Pañales para Bebé Huggies UltraConfort Etapa 6 Niño, 40 pzas.","HUGGIES",461.5,"baby"],
 ["Pañales para Bebé Huggies UltraConfort Etapa 5 Niña, 40 pzas.","HUGGIES",422,"baby"],
 ["Pañal Bbtips Sensitive Talla 6 XL Grande, 40 Pañales.","BBTIPS",199,"baby"],
 ["Pañales para Bebé Huggies All Around Unisex Etapa 7, 40 pzas.","HUGGIES",348.5,"baby"],
 ["Toallitas Húmedas Smudy's Premium con Extractos de Miel y Avena, 120 pzas.","SMUDY'S",43.5,"baby"],
 ["Pañales para Bebé Dody's Premium Unisex con Avena Etapa 6 Extra Jumbo, 38 pzas.","DODY'S",182.9,"baby"],
 ["Pañales para Bebé Huggies UltraConfort Etapa 5 Niño, 40 pzas.","HUGGIES",422,"baby"],
 ["Pañales para Bebés Huggies Supreme Protección Delicada Unisex Etapa RN, 40 pzas.","HUGGIES",237.5,"baby"],
 ["Toallitas para Bebé KleenBebé Absorsec, 120 pzas.","KLEENBEBÉ",19.5,"baby"],
 ["Pañal Bbtips Baby-Up Etapa 8 Autoajustable, 40 pzas.","BBTIPS",199,"baby"],
 ["Pack Toallitas Húmedas Huggies Supreme Protección Delicada, 2 pzas con 80 Toallitas C/U.","HUGGIES",82,"baby"],
 ["C-Tech 1495mg/2mg, 60 Tabletas.","C-TECH",437.26,"vitamins"],
 ["Neuroflax 20mg/4mg Solución Inyectable, 3 Ámpulas 3 Ampolletas.","NEUROFLAX",1186.2,"vitamins"],
 ["Milda 25000UI, 4 Cápsulas.","MILDA",435.57,"vitamins"],
 ["Demus 100000UI, 2 Cápsulas.","DEMUS",750.03,"vitamins"],
 ["MacuHealt 600 mg, 90 Cápsulas.","MACUHEALT",1655.59,"vitamins"],
 ["Histofil 4000UI, 60 Tabletas.","HISTOFIL",349.91,"vitamins"],
 ["Opti-Myo Nestlé, 160.8 gr.","NESTLÉ",965.62,"vitamins"],
 ["Hidroferol 0.266 mg, 3 Cápsulas.","HIDROFEROL",928.9,"vitamins"],
 ["Fisiofer 40mg/15ml Solución, 10 Frascos.","FISIOFER",282.96,"vitamins"],
 ["Probióticos 30 Billones 450 mg, 30 Cápsulas.","SOLANUM",269.25,"vitamins"],
 ["Proteflor Simbióticos Solución Oral en Gotas, 8 ml.","PROTEFLOR",524.61,"vitamins"],
 ["BioGaia 450 mg, 30 Tabletas Masticables.","BIOGAIA",494.5,"vitamins"],
 ["BeneI-G Suplemento Alimenticio, 30 Cápsulas.","BENEl-G",556.46,"vitamins"],
 ["Nestlé Opti-Lac Probióticos, 30 Cápsulas.","NESTLÉ",372.5,"vitamins"],
 ["Probióticos NTX 3 Billones, 60 Cápsulas.","NTX",321.67,"vitamins"],
 ["Probiolog IBS i3.1 2 g, 14 Sobres.","PROBIOLOG",490.5,"vitamins"],
 ["Bioflavonoides/Lactobacilos/Vitamina C, 90 Tabletas Masticables Pharmalife.","PHARMALIFE",100.01,"vitamins"],
 ["Probióticos NAN Care Protect Gotas, 5 ml.","NAN",279,"vitamins"],
 ["BioGaia 450 mg, 10 Tabletas.","BIOGAIA",351.5,"vitamins"],
 ["Omacor 1000 mg, 28 Cápsulas.","OMACOR",631.79,"vitamins"],
 ["Inofolic Hp, 60 Cápsulas.","INOFOLIC",1038,"vitamins"],
 ["Demus 100000UI, 1 Cápsula.","DEMUS",493.1,"vitamins"],
 ["Detergente Líquido Ariel Concentrado Revitacolor, 2.8 l.","ARIEL",117.5,"home"],
 ["Detergente en Polvo Roma Multiusos, 1 kg.","ROMA",43.5,"home"],
 ["Detergente Líquido Foca para Ropa, 1 l.","FOCA",37,"home"],
 ["Detergente Líquido Ace 1 para Todo, 2.8 l.","ACE",98,"home"],
 ["Limpiador Pinol El Original con Triple Aceite de Pino, 1 l.","PINOL",38,"home"],
 ["Detergente Líquido Ariel Expert Concentrado, 2.8 l.","ARIEL",117.5,"home"],
 ["Blanqueador Cloralex El Rendidor Elimina Virus y Bacterias, 3.75 l.","CLORALEX",63,"home"],
 ["Detergente Líquido MAS Color Colores Intensos, 3 l.","MAS COLOR",141,"home"],
 ["Limpiador Líquido Fabuloso Ultra Frescura Antibacterial y Antiviral Fresca Lavanda, 2 l.","FABULOSO",55,"home"],
 ["Detergente Líquido Roma Multiusos, 1 l.","ROMA",34.5,"home"],
 ["Limpiador Pinol El Original con Aceite de Pino, 2 l.","PINOL",50,"home"],
 ["Detergente Líquido Ariel Revitacolor, 800 ml.","ARIEL",29.5,"home"],
 ["Blanqueador Cloralex El Rendidor Elimina Virus y Bacterias, 950 ml.","CLORALEX",18.5,"home"],
 ["Detergente en Polvo Ariel Poder y Cuidado, 4.5 kg.","ARIEL",164,"home"],
 ["Lysol Toallitas Desinfectantes para Superficies Citrus Scent, 35 pzas.","LYSOL",75,"home"],
 ["Detergente Líquido MAS Color Cuidado y Renovación, 4.65 l.","MAS COLOR",207,"home"],
 ["Detergente Líquido MAS Color Colores Intensos, 830 ml.","MAS COLOR",42,"home"],
 ["Paracetamol 500 mg, 20 Tabletas Pharmalife.","PHARMALIFE",13.50,"medicine"]
];
const photoSources:Readonly<Record<string,string>>={"fg-reference-001":"https://farmaciacoyoacan.com/products/protector-solar-facial-nivea-sun-spf-50-control-manchas-40-ml","fg-reference-002":"https://www.farmaciasguadalajara.com/higiene-y-belleza/bloqueadores-y-bronceadores/nivea-sun-protect-%26-refresh-sport-protector-solar-fps-50--200-ml.-1074474.html","fg-reference-003":"https://costofarma.mx/products/banana-boat-humect-aloe-vera-gel-230g","fg-reference-004":"https://openfarma.mx/products/protector-nuvel-ultra-50fps-120-ml","fg-reference-005":"https://www.chedraui.com.mx/protector-solar-corporal-nivea-sun-protect--moisture-fps50-200ml-3377533/p","fg-reference-025":"https://dermamedic.com.mx/producto/cetaphil-crema-hidratante-tarro-453g/","fg-reference-026":"https://www.sanborns.com.mx/producto/189905/cetaphil-barra-dermolimpiadora-de-limpieza-suave-127g","fg-reference-028":"https://www.farmacialeloir.com.ar/7-avene-agua-termal-spray-hidratante-calmante","fg-reference-029":"https://sanapiel.com.mx/products/dexeryl-crema-para-pieles-secas-500-g-1","fg-reference-030":"https://www.heb.com.mx/la-roche-posay-la-roche-posay-cicaplast-baume-b5--la-roche-posa-30-ml-901054/p","fg-reference-038":"https://www.dermaexpress.com.mx/products/mustela-hydrabebe-locion-corporal-300ml","fg-reference-046":"https://www.chedraui.com.mx/panales-kleenbebe-comodisec-unisex-etapa-6-talla-extra-jumbo-40-panales-3706600/p","fg-reference-048":"https://www.chedraui.com.mx/toallitas-humedas-para-bebe-huggies-cuidado-hidratante-80-toallitas-3078920/p","fg-reference-049":"https://www.klyns.mx/huggies-u-conf-et-6-nina-c-40/p","fg-reference-084":"https://despensa.bodegaaurrera.com.mx/ip/detergente-liquido-ariel-revitacolor-limpieza-profunda-en-colores-con-tecnologia-inteligente-2-8-l/00750043513994","fg-reference-085":"https://despensa.bodegaaurrera.com.mx/ip/detergente-en-polvo-roma-multiusos-biodegradable-1-kg/00750102600460","fg-reference-086":"https://www.chedraui.com.mx/detergente-liquido-foca-biodegradable-1l-3063878/p","fg-reference-088":"https://www.walmart.com.mx/ip/limpiador-multiusos-pinol-el-original-1-l/00750102540303","fg-reference-089":"https://www.chedraui.com.mx/detergente-liquido-ariel-expert-45-lavadas-28l-3803137/p"};
export const catalogue:readonly CatalogueProduct[]=records.map(([name,brand,price,category],i)=>({
 id:'fg-reference-'+String(i+1).padStart(3,'0'),name,brand,price,category,
 // Deterministic fictional branch quantities. The first item illustrates a recovered sale.
 local:i===0||i%5===0?0:1+(i*7)%12,nearby:i===0?5:2+(i*11)%19,
 referenceOnly:category==='medicine'||category==='vitamins'||name.startsWith('Heliocare 360°,'),
 photo:photoSources['fg-reference-'+String(i+1).padStart(3,'0')]?'./assets/shop/fg-reference-'+String(i+1).padStart(3,'0')+'.webp':undefined,
 photoSource:photoSources['fg-reference-'+String(i+1).padStart(3,'0')]
}));
const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export function filterCatalogue(query:string,category:CatalogueCategory|'all'='all'){
 const terms=normalize(query).split(/\s+/).filter(Boolean);
 return catalogue.filter(p=>(category==='all'||p.category===category)&&terms.every(term=>normalize(p.name+' '+p.brand).includes(term)));
}

/** Split a verified package suffix from its listing title; never infer a size. */
export function productPresentation(name:string):{title:string;size:string}{
 const match=name.match(/,\s*((?:\d[\d.,]*\s*(?:ml|gr?\.?|kg|l|pzas?\.?|piezas?|tabletas?|cápsulas?|comprimidos?|ampoll?etas?|ámpulas?|pañales?|aplicadores?|sobres?|frascos?)(?:\b|\.)[^,]*))\s*$/iu);
 return match?{title:name.slice(0,match.index).trim(),size:match[1].replace(/\.$/,'') }:{title:name.replace(/\.$/,''),size:''};
}

// Explicit fictional purchase examples, not medication recommendations or inferred health data.
export const repeatPurchaseExamples=['fg-reference-025','fg-reference-048','fg-reference-001','fg-reference-003','fg-reference-026'] as const;
export function repeatPurchaseProducts(){return repeatPurchaseExamples.flatMap(id=>{const p=catalogue.find(item=>item.id===id&&!item.referenceOnly);return p?[p]:[];});}
export const extraProductSource='https://www.farmaciasguadalajara.com/medicina/analgesicos/paracetamol-500-mg--20-tabletas-pharmalife.-871664.html';
