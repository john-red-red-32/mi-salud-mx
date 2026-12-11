// Educational summaries independently paraphrased from the linked MedlinePlus resources.
// checkedAt is the project's source verification date, not a claim of clinician review.
import {canonicalLab} from './lab-names.js';
import type {LabMeasurement} from '../../contracts.js';
import type {Locale} from '../../i18n.js';
type Text=[string,string,string];
export type Education={id:string;name:string;source:string;checkedAt:string;units:string[];definition:Text;low:Text;high:Text};
const entries:Education[]=[
 {
  "id": "hb",
  "name": "Hemoglobina",
  "source": "https://medlineplus.gov/lab-tests/hemoglobin-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "g/dL",
   "g/L"
  ],
  "definition": [
   "Proteína de los glóbulos rojos que lleva oxígeno al cuerpo.",
   "Protein in red blood cells that carries oxygen around the body.",
   "Protéine des globules rouges qui transporte l’oxygène."
  ],
  "low": [
   "Puede relacionarse con anemia, pérdida de sangre o falta de hierro.",
   "May be associated with anaemia, blood loss or iron deficiency.",
   "Peut être liée à une anémie, une perte de sang ou un manque de fer."
  ],
  "high": [
   "Puede aparecer con deshidratación o un aumento de glóbulos rojos.",
   "May occur with dehydration or increased red blood cells.",
   "Peut survenir en cas de déshydratation ou d’augmentation des globules rouges."
  ]
 },
 {
  "id": "hct",
  "name": "Hematocrito",
  "source": "https://medlineplus.gov/lab-tests/hematocrit-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "%",
   "L/L"
  ],
  "definition": [
   "Proporción de la sangre que ocupan los glóbulos rojos; ayuda a valorar su cantidad.",
   "The proportion of blood made up of red cells; helps assess their quantity.",
   "Proportion du sang occupée par les globules rouges ; aide à évaluer leur quantité."
  ],
  "low": [
   "Puede acompañar una anemia o pérdida de sangre.",
   "May accompany anaemia or blood loss.",
   "Peut accompagner une anémie ou une perte de sang."
  ],
  "high": [
   "Puede reflejar deshidratación o más glóbulos rojos.",
   "May reflect dehydration or more red cells.",
   "Peut refléter une déshydratation ou davantage de globules rouges."
  ]
 },
 {
  "id": "wbc",
  "name": "Leucocitos",
  "source": "https://medlineplus.gov/lab-tests/white-blood-count-wbc/",
  "checkedAt": "2026-12-11",
  "units": [
   "10^3/µL",
   "10^9/L",
   "10³/µL",
   "10⁹/L",
   "K/µL",
   "cells/µL",
   "/µL",
   "células/µL"
  ],
  "definition": [
   "Cuenta las células de defensa de la sangre y ayuda a valorar el sistema inmunitario.",
   "Counts white blood cells to help assess immune defences.",
   "Compte les globules blancs pour aider à évaluer les défenses immunitaires."
  ],
  "low": [
   "Puede ocurrir por ciertos medicamentos, infecciones o problemas de producción de células.",
   "May occur with certain medicines, infections or reduced cell production.",
   "Peut survenir avec certains médicaments, des infections ou une production cellulaire réduite."
  ],
  "high": [
   "Puede acompañar una infección, inflamación o reacción a medicamentos.",
   "May accompany infection, inflammation or a reaction to medicines.",
   "Peut accompagner une infection, une inflammation ou une réaction médicamenteuse."
  ]
 },
 {
  "id": "anc",
  "name": "Neutrófilos absolutos",
  "source": "https://medlineplus.gov/lab-tests/blood-differential/",
  "checkedAt": "2026-12-11",
  "units": [
   "10^3/µL",
   "10^9/L",
   "10³/µL",
   "10⁹/L",
   "K/µL",
   "cells/µL",
   "/µL",
   "células/µL"
  ],
  "definition": [
   "Cuenta los neutrófilos, células de defensa que ayudan a combatir infecciones, especialmente bacterianas.",
   "Counts neutrophils, immune cells that help fight infections, particularly bacterial infections.",
   "Compte les neutrophiles, cellules immunitaires qui combattent notamment les infections bactériennes."
  ],
  "low": [
   "Un recuento bajo puede reducir las defensas contra ciertas infecciones. Algunos medicamentos o infecciones recientes pueden influir.",
   "A low count may reduce defences against certain infections. Some medicines or recent infections can contribute.",
   "Un faible nombre peut réduire les défenses contre certaines infections. Certains médicaments ou infections récentes peuvent y contribuer."
  ],
  "high": [
   "Puede aumentar con infecciones, inflamación o ciertos medicamentos.",
   "May rise with infection, inflammation or certain medicines.",
   "Peut augmenter avec une infection, une inflammation ou certains médicaments."
  ]
 },
 {
  "id": "neut-pct",
  "name": "Neutrófilos %",
  "source": "https://medlineplus.gov/lab-tests/blood-differential/",
  "checkedAt": "2026-12-11",
  "units": [
   "%"
  ],
  "definition": [
   "Mide la proporción de neutrófilos entre los glóbulos blancos; no es su número absoluto.",
   "Measures the share of white cells that are neutrophils, not their absolute count.",
   "Mesure la proportion de neutrophiles parmi les globules blancs, et non leur nombre absolu."
  ],
  "low": [
   "Una proporción baja puede deberse a cambios en otros glóbulos blancos; no demuestra un recuento absoluto bajo.",
   "A low percentage may reflect changes in other white cells; it does not establish a low absolute count.",
   "Un faible pourcentage peut refléter une variation des autres globules blancs ; il ne prouve pas un nombre absolu faible."
  ],
  "high": [
   "Una proporción alta puede reflejar cambios relativos durante una infección o inflamación. Requiere revisar el recuento absoluto.",
   "A high share may reflect relative changes during infection or inflammation. The absolute count provides context.",
   "Une proportion élevée peut refléter des variations lors d’une infection ou inflammation. Le nombre absolu apporte le contexte."
  ]
 },
 {
  "id": "lymph-abs",
  "name": "Linfocitos absolutos",
  "source": "https://medlineplus.gov/lab-tests/blood-differential/",
  "checkedAt": "2026-12-11",
  "units": [
   "10^3/µL",
   "10^9/L",
   "10³/µL",
   "10⁹/L",
   "K/µL",
   "cells/µL",
   "/µL",
   "células/µL"
  ],
  "definition": [
   "Cuenta células inmunitarias que reconocen infecciones y ayudan a producir anticuerpos.",
   "Counts immune cells that recognise infections and help produce antibodies.",
   "Compte les cellules immunitaires qui reconnaissent les infections et participent à la production d’anticorps."
  ],
  "low": [
   "Puede ocurrir con algunas infecciones o medicamentos que afectan las defensas.",
   "May occur with certain infections or medicines affecting immune defences.",
   "Peut survenir avec certaines infections ou des médicaments affectant les défenses."
  ],
  "high": [
   "Puede acompañar infecciones, en especial virales, u otros cambios inmunitarios.",
   "May accompany infections, particularly viral infections, or other immune changes.",
   "Peut accompagner des infections, notamment virales, ou d’autres changements immunitaires."
  ]
 },
 {
  "id": "lymph-pct",
  "name": "Linfocitos %",
  "source": "https://medlineplus.gov/lab-tests/blood-differential/",
  "checkedAt": "2026-12-11",
  "units": [
   "%"
  ],
  "definition": [
   "Mide la proporción de linfocitos dentro de los glóbulos blancos, no su cantidad absoluta.",
   "Measures the proportion of lymphocytes among white cells, not their absolute count.",
   "Mesure la proportion de lymphocytes parmi les globules blancs, et non leur nombre absolu."
  ],
  "low": [
   "Puede reflejar un cambio en la distribución de las células; no demuestra que falten linfocitos.",
   "May reflect a shift in cell proportions; it does not establish a shortage of lymphocytes.",
   "Peut refléter une variation de la répartition des cellules sans prouver un manque de lymphocytes."
  ],
  "high": [
   "Puede acompañar infecciones o cambios en otras células; se interpreta junto con el recuento absoluto.",
   "May accompany infections or changes in other cells; interpret with the absolute count.",
   "Peut accompagner des infections ou des variations d’autres cellules ; à interpréter avec le nombre absolu."
  ]
 },
 {
  "id": "plt",
  "name": "Plaquetas",
  "source": "https://medlineplus.gov/lab-tests/platelet-tests/",
  "checkedAt": "2026-12-11",
  "units": [
   "10^3/µL",
   "10^9/L",
   "10³/µL",
   "10⁹/L",
   "K/µL",
   "cells/µL",
   "/µL",
   "células/µL"
  ],
  "definition": [
   "Cuenta las células que ayudan a detener el sangrado formando coágulos.",
   "Counts the cells that help stop bleeding by forming clots.",
   "Compte les cellules qui aident à arrêter les saignements en formant des caillots."
  ],
  "low": [
   "Un recuento bajo puede aumentar la tendencia a sangrar o tener moretones.",
   "A low count may increase the tendency to bleed or bruise.",
   "Un faible nombre peut augmenter la tendance aux saignements ou aux bleus."
  ],
  "high": [
   "Puede acompañar inflamación o trastornos de la médula ósea; a veces aumenta el riesgo de coágulos.",
   "May accompany inflammation or bone marrow disorders; sometimes clot risk increases.",
   "Peut accompagner une inflammation ou un trouble de la moelle osseuse ; le risque de caillots peut parfois augmenter."
  ]
 },
 {
  "id": "ferritin",
  "name": "Ferritina",
  "source": "https://medlineplus.gov/lab-tests/ferritin-blood-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "ng/mL",
   "µg/L",
   "ug/L"
  ],
  "definition": [
   "Proteína que almacena hierro; ayuda a conocer las reservas de hierro del cuerpo.",
   "A protein that stores iron; helps assess the body's iron reserves.",
   "Protéine qui stocke le fer ; aide à évaluer les réserves de fer."
  ],
  "low": [
   "Puede indicar reservas reducidas de hierro, que pueden relacionarse con cansancio y, a veces, anemia.",
   "May indicate reduced iron stores, which can be associated with tiredness and sometimes anaemia.",
   "Peut indiquer des réserves de fer réduites, parfois associées à de la fatigue ou à une anémie."
  ],
  "high": [
   "Puede reflejar inflamación, problemas del hígado o exceso de hierro; no distingue estas causas por sí sola.",
   "May reflect inflammation, liver problems or excess iron; it cannot distinguish these alone.",
   "Peut refléter une inflammation, un trouble hépatique ou un excès de fer ; ne distingue pas ces causes à elle seule."
  ]
 },
 {
  "id": "iron",
  "name": "Hierro sérico",
  "source": "https://medlineplus.gov/lab-tests/iron-tests/",
  "checkedAt": "2026-12-11",
  "units": [
   "µg/dL",
   "ug/dL",
   "µmol/L",
   "umol/L"
  ],
  "definition": [
   "Mide el hierro que circula en la sangre; complementa la valoración de las reservas.",
   "Measures circulating iron; complements assessment of iron stores.",
   "Mesure le fer circulant ; complète l’évaluation des réserves."
  ],
  "low": [
   "Puede acompañar falta de hierro o inflamación; varía con el momento de la toma.",
   "May accompany iron deficiency or inflammation; varies with sampling time.",
   "Peut accompagner un manque de fer ou une inflammation ; varie selon l’heure du prélèvement."
  ],
  "high": [
   "Puede reflejar exceso de hierro u otros cambios; se revisa con las demás pruebas de hierro.",
   "May reflect excess iron or other changes; review alongside other iron tests.",
   "Peut refléter un excès de fer ou d’autres variations ; à examiner avec les autres tests du fer."
  ]
 },
 {
  "id": "d25",
  "name": "25-OH vitamina D",
  "source": "https://medlineplus.gov/lab-tests/vitamin-d-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "ng/mL",
   "nmol/L"
  ],
  "definition": [
   "Mide la forma de vitamina D usada para valorar su disponibilidad; favorece la salud de huesos y músculos.",
   "Measures the form of vitamin D used to assess its supply; vitamin D supports bones and muscles.",
   "Mesure la forme de vitamine D utilisée pour évaluer ses réserves ; elle contribue à la santé osseuse et musculaire."
  ],
  "low": [
   "Puede indicar una disponibilidad insuficiente de vitamina D, relacionada con menor absorción de calcio.",
   "May indicate insufficient vitamin D, associated with reduced calcium absorption.",
   "Peut indiquer un apport insuffisant de vitamine D, associé à une absorption réduite du calcium."
  ],
  "high": [
   "Puede indicar exceso de vitamina D, que en ocasiones eleva el calcio.",
   "May indicate excess vitamin D, which can sometimes raise calcium.",
   "Peut indiquer un excès de vitamine D, susceptible d’augmenter le calcium."
  ]
 },
 {
  "id": "d125",
  "name": "1,25-dihidroxivitamina D",
  "source": "https://medlineplus.gov/lab-tests/vitamin-d-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "pg/mL",
   "pmol/L"
  ],
  "definition": [
   "Mide la vitamina D activa; ayuda a investigar el metabolismo del calcio y la función renal, no las reservas.",
   "Measures active vitamin D; helps investigate calcium metabolism and kidney function, not vitamin D stores.",
   "Mesure la vitamine D active ; aide à étudier le métabolisme du calcium et la fonction rénale, pas les réserves."
  ],
  "low": [
   "Un valor bajo puede relacionarse con cambios en su activación. Se requiere contexto renal y del calcio.",
   "A low value may reflect altered activation; kidney and calcium context is needed.",
   "Une valeur basse peut refléter une activation modifiée ; le contexte rénal et calcique est nécessaire."
  ],
  "high": [
   "Un valor alto puede reflejar cambios en la regulación del calcio; no demuestra exceso de reservas de vitamina D.",
   "A high value may reflect changes in calcium regulation; it does not establish excessive vitamin D stores.",
   "Une valeur élevée peut refléter une régulation modifiée du calcium ; elle ne prouve pas des réserves excessives."
  ]
 },
 {
  "id": "b12",
  "name": "Vitamina B12",
  "source": "https://medlineplus.gov/lab-tests/vitamin-b-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "pg/mL",
   "pmol/L",
   "ng/L"
  ],
  "definition": [
   "Vitamina necesaria para formar células sanguíneas y mantener los nervios; el análisis valora su nivel.",
   "Vitamin needed for blood cell formation and nerve health; the test assesses its level.",
   "Vitamine nécessaire à la formation des cellules sanguines et à la santé des nerfs ; le test mesure son taux."
  ],
  "low": [
   "Puede relacionarse con problemas de absorción o de aporte y, en ocasiones, anemia o síntomas nerviosos.",
   "May reflect absorption or intake problems, sometimes with anaemia or nerve symptoms.",
   "Peut être liée à un défaut d’absorption ou d’apport, parfois à une anémie ou à des symptômes nerveux."
  ],
  "high": [
   "Puede relacionarse con suplementos u otras condiciones; no demuestra toxicidad por sí sola.",
   "May relate to supplements or other conditions; does not establish toxicity by itself.",
   "Peut être liée à des compléments ou d’autres situations ; ne prouve pas à elle seule une toxicité."
  ]
 },
 {
  "id": "folate",
  "name": "Folato",
  "source": "https://medlineplus.gov/lab-tests/vitamin-b-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "ng/mL",
   "nmol/L",
   "µg/L"
  ],
  "definition": [
   "Vitamina B9 que participa en la formación de células; el análisis ayuda a valorar su disponibilidad.",
   "Vitamin B9 supports cell formation; testing helps assess its supply.",
   "La vitamine B9 participe à la formation des cellules ; le test aide à évaluer sa disponibilité."
  ],
  "low": [
   "Puede reflejar aporte o absorción insuficientes y acompañar anemia.",
   "May reflect inadequate intake or absorption and accompany anaemia.",
   "Peut refléter un apport ou une absorption insuffisante et accompagner une anémie."
  ],
  "high": [
   "Puede relacionarse con aportes recientes o suplementos; debe interpretarse con la vitamina B12.",
   "May reflect recent intake or supplements; interpret alongside vitamin B12.",
   "Peut refléter un apport récent ou des compléments ; à interpréter avec la vitamine B12."
  ]
 },
 {
  "id": "glucose",
  "name": "Glucosa",
  "source": "https://medlineplus.gov/lab-tests/blood-glucose-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "mg/dL",
   "mmol/L"
  ],
  "definition": [
   "Mide el azúcar en la sangre en ese momento; ayuda a valorar cómo se regula la energía.",
   "Measures blood sugar at that moment; helps assess energy regulation.",
   "Mesure le sucre sanguin à cet instant ; aide à évaluer sa régulation."
  ],
  "low": [
   "Puede indicar una glucosa reducida; la alimentación, el ayuno y algunos medicamentos pueden influir.",
   "May indicate reduced blood sugar; meals, fasting and some medicines can influence it.",
   "Peut indiquer une glycémie basse ; repas, jeûne et certains médicaments peuvent l’influencer."
  ],
  "high": [
   "Puede reflejar una regulación alterada de la glucosa o una comida reciente; importa si hubo ayuno.",
   "May reflect altered glucose regulation or a recent meal; fasting status matters.",
   "Peut refléter une régulation modifiée ou un repas récent ; le statut à jeun importe."
  ]
 },
 {
  "id": "a1c",
  "name": "Hemoglobina glucosilada",
  "source": "https://medlineplus.gov/lab-tests/hemoglobin-a1c-hba1c-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "%",
   "mmol/mol"
  ],
  "definition": [
   "Estima la glucosa promedio de los últimos dos a tres meses; ayuda a vigilar su regulación.",
   "Estimates average glucose over the past two to three months; helps monitor its regulation.",
   "Estime la glycémie moyenne des deux à trois derniers mois ; aide à suivre sa régulation."
  ],
  "low": [
   "Puede reflejar una glucosa promedio menor o cambios en la duración de los glóbulos rojos.",
   "May reflect lower average glucose or altered red cell lifespan.",
   "Peut refléter une glycémie moyenne plus basse ou une durée de vie modifiée des globules rouges."
  ],
  "high": [
   "Puede reflejar una glucosa promedio elevada; la anemia y otras condiciones también pueden afectar el resultado.",
   "May reflect raised average glucose; anaemia and other conditions can also affect it.",
   "Peut refléter une glycémie moyenne élevée ; l’anémie et d’autres situations peuvent aussi modifier le résultat."
  ]
 },
 {
  "id": "tsh",
  "name": "TSH",
  "source": "https://medlineplus.gov/lab-tests/tsh-thyroid-stimulating-hormone-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "mUI/L",
   "mIU/L",
   "µIU/mL",
   "uIU/mL",
   "µUI/mL"
  ],
  "definition": [
   "Hormona que le indica a la tiroides cuánta hormona producir; ayuda a evaluar su actividad.",
   "Hormone that signals the thyroid to produce hormones; helps assess its activity.",
   "Hormone qui stimule la thyroïde ; aide à évaluer son activité."
  ],
  "low": [
   "Puede acompañar una tiroides demasiado activa; se interpreta con T4 y otros datos.",
   "May accompany an overactive thyroid; interpret with T4 and other findings.",
   "Peut accompagner une thyroïde trop active ; à interpréter avec la T4 et d’autres données."
  ],
  "high": [
   "Puede acompañar una tiroides poco activa; se interpreta con T4 y otros datos.",
   "May accompany an underactive thyroid; interpret with T4 and other findings.",
   "Peut accompagner une thyroïde peu active ; à interpréter avec la T4 et d’autres données."
  ]
 },
 {
  "id": "ft4",
  "name": "T4 libre",
  "source": "https://medlineplus.gov/lab-tests/thyroxine-t4-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "ng/dL",
   "pmol/L"
  ],
  "definition": [
   "Mide la tiroxina no unida a proteínas; ayuda a evaluar la función tiroidea.",
   "Measures thyroxine not bound to proteins; helps assess thyroid function.",
   "Mesure la thyroxine non liée aux protéines ; aide à évaluer la fonction thyroïdienne."
  ],
  "low": [
   "Puede acompañar una actividad tiroidea reducida; importa el resultado de TSH.",
   "May accompany reduced thyroid activity; TSH provides context.",
   "Peut accompagner une activité thyroïdienne réduite ; la TSH apporte le contexte."
  ],
  "high": [
   "Puede acompañar un exceso de hormona tiroidea; importa el resultado de TSH.",
   "May accompany excess thyroid hormone; TSH provides context.",
   "Peut accompagner un excès d’hormone thyroïdienne ; la TSH apporte le contexte."
  ]
 },
 {
  "id": "tt4",
  "name": "T4 total",
  "source": "https://medlineplus.gov/lab-tests/thyroxine-t4-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "µg/dL",
   "ug/dL",
   "nmol/L"
  ],
  "definition": [
   "Mide toda la tiroxina, unida y libre; ayuda a valorar la tiroides.",
   "Measures all thyroxine, bound and free; helps assess the thyroid.",
   "Mesure toute la thyroxine, liée et libre ; aide à évaluer la thyroïde."
  ],
  "low": [
   "Puede reflejar menor hormona o cambios en las proteínas que la transportan.",
   "May reflect less hormone or changes in its carrier proteins.",
   "Peut refléter moins d’hormone ou une variation des protéines de transport."
  ],
  "high": [
   "Puede reflejar más hormona o cambios de proteínas transportadoras; se revisa con TSH y T4 libre.",
   "May reflect more hormone or changes in carrier proteins; review with TSH and free T4.",
   "Peut refléter plus d’hormone ou une variation des protéines de transport ; à examiner avec TSH et T4 libre."
  ]
 },
 {
  "id": "ft3",
  "name": "T3 libre",
  "source": "https://medlineplus.gov/lab-tests/triiodothyronine-t3-tests/",
  "checkedAt": "2026-12-11",
  "units": [
   "pg/mL",
   "pmol/L"
  ],
  "definition": [
   "Mide la hormona T3 no unida a proteínas, que participa en la regulación del metabolismo.",
   "Measures unbound T3, a hormone involved in regulating metabolism.",
   "Mesure la T3 non liée, hormone participant à la régulation du métabolisme."
  ],
  "low": [
   "Puede acompañar una enfermedad general o cambios tiroideos; no es suficiente para valorar una tiroides poco activa.",
   "May accompany general illness or thyroid changes; alone it cannot assess an underactive thyroid.",
   "Peut accompagner une maladie générale ou des changements thyroïdiens ; ne suffit pas à évaluer une thyroïde peu active."
  ],
  "high": [
   "Puede acompañar un exceso de hormona tiroidea; se interpreta con TSH y T4.",
   "May accompany excess thyroid hormone; interpret with TSH and T4.",
   "Peut accompagner un excès d’hormone thyroïdienne ; à interpréter avec TSH et T4."
  ]
 },
 {
  "id": "tt3",
  "name": "T3 total",
  "source": "https://medlineplus.gov/lab-tests/triiodothyronine-t3-tests/",
  "checkedAt": "2026-12-11",
  "units": [
   "ng/dL",
   "nmol/L"
  ],
  "definition": [
   "Mide toda la hormona T3, libre y unida a proteínas, para ayudar a evaluar la tiroides.",
   "Measures all T3, free and protein-bound, to help assess the thyroid.",
   "Mesure toute la T3, libre et liée aux protéines, pour aider à évaluer la thyroïde."
  ],
  "low": [
   "Puede reflejar cambios por enfermedad, hormonas o proteínas transportadoras.",
   "May reflect changes due to illness, hormones or carrier proteins.",
   "Peut refléter des changements liés à une maladie, aux hormones ou aux protéines de transport."
  ],
  "high": [
   "Puede acompañar actividad tiroidea elevada o cambios en proteínas transportadoras.",
   "May accompany increased thyroid activity or changes in carrier proteins.",
   "Peut accompagner une activité thyroïdienne accrue ou une variation des protéines de transport."
  ]
 },
 {
  "id": "creatinine",
  "name": "Creatinina",
  "source": "https://medlineplus.gov/lab-tests/creatinine-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "mg/dL",
   "µmol/L",
   "umol/L"
  ],
  "definition": [
   "Desecho producido por los músculos; ayuda a evaluar cómo filtran los riñones.",
   "A waste product from muscles; helps assess kidney filtration.",
   "Déchet produit par les muscles ; aide à évaluer la filtration rénale."
  ],
  "low": [
   "Puede relacionarse con menor masa muscular; no demuestra mejor función renal.",
   "May reflect lower muscle mass; does not establish better kidney function.",
   "Peut refléter une masse musculaire plus faible ; ne prouve pas une meilleure fonction rénale."
  ],
  "high": [
   "Puede acompañar menor filtración renal, deshidratación u otros factores, incluida la masa muscular.",
   "May accompany reduced kidney filtration, dehydration or other factors including muscle mass.",
   "Peut accompagner une filtration rénale réduite, une déshydratation ou d’autres facteurs dont la masse musculaire."
  ]
 },
 {
  "id": "egfr",
  "name": "Filtrado glomerular estimado",
  "source": "https://medlineplus.gov/lab-tests/estimated-glomerular-filtration-rate-egfr-and-gfr-tests/",
  "checkedAt": "2026-12-11",
  "units": [
   "mL/min/1.73m²",
   "mL/min/1.73m2",
   "mL/min/1.73 m²",
   "mL/min/1.73 m2"
  ],
  "definition": [
   "Estimación de cuánto filtran los riñones; no es una medición directa.",
   "Estimates how well the kidneys filter; not a direct measurement.",
   "Estime la filtration des reins ; ce n’est pas une mesure directe."
  ],
  "low": [
   "Puede reflejar menor filtración; se necesita evaluar su persistencia y otros datos renales.",
   "May reflect reduced filtration; persistence and other kidney findings matter.",
   "Peut refléter une filtration réduite ; sa persistance et les autres données rénales importent."
  ],
  "high": [
   "Una estimación alta no garantiza mejor función; la fórmula y la creatinina pueden influir.",
   "A high estimate does not guarantee better function; the equation and creatinine can influence it.",
   "Une estimation élevée ne garantit pas une meilleure fonction ; la formule et la créatinine peuvent l’influencer."
  ]
 },
 {
  "id": "urea",
  "name": "Urea",
  "source": "https://medlineplus.gov/lab-tests/bun-blood-urea-nitrogen/",
  "checkedAt": "2026-12-11",
  "units": [
   "mg/dL",
   "mmol/L"
  ],
  "definition": [
   "Desecho del metabolismo de proteínas que eliminan los riñones; ayuda a valorar su función.",
   "Protein metabolism waste cleared by the kidneys; helps assess their function.",
   "Déchet du métabolisme des protéines éliminé par les reins ; aide à évaluer leur fonction."
  ],
  "low": [
   "Puede relacionarse con menor aporte de proteínas o alteraciones hepáticas.",
   "May relate to lower protein intake or liver changes.",
   "Peut être liée à un apport protéique réduit ou à des changements hépatiques."
  ],
  "high": [
   "Puede acompañar deshidratación o menor eliminación renal; se revisa con creatinina.",
   "May accompany dehydration or reduced renal clearance; review with creatinine.",
   "Peut accompagner une déshydratation ou une élimination rénale réduite ; à examiner avec la créatinine."
  ]
 },
 {
  "id": "bun",
  "name": "Nitrógeno ureico",
  "source": "https://medlineplus.gov/lab-tests/bun-blood-urea-nitrogen/",
  "checkedAt": "2026-12-11",
  "units": [
   "mg/dL",
   "mmol/L"
  ],
  "definition": [
   "Mide el nitrógeno que contiene la urea; ayuda a evaluar la eliminación de desechos por los riñones.",
   "Measures nitrogen in urea; helps assess renal waste clearance.",
   "Mesure l’azote contenu dans l’urée ; aide à évaluer l’élimination rénale des déchets."
  ],
  "low": [
   "Puede relacionarse con un menor aporte de proteínas o cambios del hígado.",
   "May relate to lower protein intake or liver changes.",
   "Peut être lié à un apport protéique réduit ou à des changements hépatiques."
  ],
  "high": [
   "Puede relacionarse con deshidratación o menor eliminación renal.",
   "May relate to dehydration or reduced renal clearance.",
   "Peut être lié à une déshydratation ou une élimination rénale réduite."
  ]
 },
 {
  "id": "chol",
  "name": "Colesterol total",
  "source": "https://medlineplus.gov/lab-tests/cholesterol-levels/",
  "checkedAt": "2026-12-11",
  "units": [
   "mg/dL",
   "mmol/L"
  ],
  "definition": [
   "Mide el colesterol total de la sangre; ayuda a valorar el riesgo cardiovascular junto con sus fracciones.",
   "Measures total blood cholesterol; helps assess cardiovascular risk alongside its fractions.",
   "Mesure le cholestérol sanguin total ; aide à évaluer le risque cardiovasculaire avec ses fractions."
  ],
  "low": [
   "Un valor menor no implica necesariamente un problema; importa la composición y el contexto.",
   "A lower value is not necessarily a problem; composition and context matter.",
   "Une valeur basse n’est pas nécessairement un problème ; la composition et le contexte importent."
  ],
  "high": [
   "Puede asociarse con mayor riesgo cardiovascular; importa cuánto corresponde a LDL y HDL.",
   "May be associated with higher cardiovascular risk; LDL and HDL proportions matter.",
   "Peut être associé à un risque cardiovasculaire accru ; les proportions de LDL et HDL importent."
  ]
 },
 {
  "id": "hdl",
  "name": "Colesterol HDL",
  "source": "https://medlineplus.gov/lab-tests/cholesterol-levels/",
  "checkedAt": "2026-12-11",
  "units": [
   "mg/dL",
   "mmol/L"
  ],
  "definition": [
   "Mide el colesterol transportado por HDL, que participa en el transporte de colesterol hacia el hígado.",
   "Measures cholesterol carried by HDL, which helps transport cholesterol to the liver.",
   "Mesure le cholestérol transporté par les HDL, qui participent à son transport vers le foie."
  ],
  "low": [
   "Puede asociarse con mayor riesgo cardiovascular; se valora junto con otros factores.",
   "May be associated with higher cardiovascular risk; consider other factors.",
   "Peut être associé à un risque cardiovasculaire accru ; à considérer avec les autres facteurs."
  ],
  "high": [
   "Un HDL mayor suele asociarse con menor riesgo, pero no garantiza protección.",
   "Higher HDL is often associated with lower risk, but does not guarantee protection.",
   "Un HDL élevé est souvent associé à un risque moindre, sans garantir une protection."
  ]
 },
 {
  "id": "ldl",
  "name": "Colesterol LDL",
  "source": "https://medlineplus.gov/lab-tests/cholesterol-levels/",
  "checkedAt": "2026-12-11",
  "units": [
   "mg/dL",
   "mmol/L"
  ],
  "definition": [
   "Mide el colesterol transportado por LDL; ayuda a valorar el riesgo de acumulación en arterias.",
   "Measures cholesterol carried by LDL; helps assess risk of build-up in arteries.",
   "Mesure le cholestérol transporté par les LDL ; aide à évaluer le risque d’accumulation dans les artères."
  ],
  "low": [
   "Un LDL menor suele ser favorable; los objetivos dependen del riesgo individual.",
   "Lower LDL is generally favourable; targets depend on individual risk.",
   "Un LDL plus bas est généralement favorable ; les objectifs dépendent du risque individuel."
  ],
  "high": [
   "Puede asociarse con mayor riesgo de acumulación en las arterias.",
   "May be associated with higher risk of build-up in arteries.",
   "Peut être associé à un risque accru d’accumulation dans les artères."
  ]
 },
 {
  "id": "tg",
  "name": "Triglicéridos",
  "source": "https://medlineplus.gov/lab-tests/triglycerides-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "mg/dL",
   "mmol/L"
  ],
  "definition": [
   "Grasas que circulan en la sangre; ayudan a evaluar el metabolismo y el riesgo cardiovascular.",
   "Fats circulating in blood; help assess metabolism and cardiovascular risk.",
   "Graisses circulant dans le sang ; aident à évaluer le métabolisme et le risque cardiovasculaire."
  ],
  "low": [
   "Un nivel bajo no necesariamente es perjudicial; importa el contexto nutricional.",
   "A low level is not necessarily harmful; nutritional context matters.",
   "Un taux bas n’est pas nécessairement nocif ; le contexte nutritionnel importe."
  ],
  "high": [
   "Puede asociarse con mayor riesgo cardiovascular; el ayuno y comidas recientes pueden influir.",
   "May be associated with higher cardiovascular risk; fasting and recent meals can influence it.",
   "Peut être associé à un risque cardiovasculaire accru ; le jeûne et les repas récents peuvent l’influencer."
  ]
 },
 {
  "id": "alt",
  "name": "ALT",
  "source": "https://medlineplus.gov/lab-tests/alt-blood-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "U/L",
   "IU/L",
   "UI/L"
  ],
  "definition": [
   "Enzima presente principalmente en el hígado; ayuda a detectar cambios en sus células.",
   "An enzyme found mainly in the liver; helps identify changes in liver cells.",
   "Enzyme principalement présente dans le foie ; aide à détecter des changements de ses cellules."
  ],
  "low": [
   "Un valor bajo aislado suele aportar poca información clínica.",
   "An isolated low value usually has limited clinical significance.",
   "Une valeur basse isolée a généralement peu de signification clinique."
  ],
  "high": [
   "Puede reflejar lesión de células hepáticas por distintas causas; requiere otros datos.",
   "May reflect liver cell injury from various causes; other findings are needed.",
   "Peut refléter une atteinte des cellules hépatiques de causes diverses ; d’autres données sont nécessaires."
  ]
 },
 {
  "id": "ast",
  "name": "AST",
  "source": "https://medlineplus.gov/lab-tests/ast-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "U/L",
   "IU/L",
   "UI/L"
  ],
  "definition": [
   "Enzima del hígado y otros tejidos, como músculos; ayuda a investigar daño celular.",
   "Enzyme in the liver and other tissues such as muscle; helps investigate cell injury.",
   "Enzyme du foie et d’autres tissus, notamment musculaires ; aide à rechercher une atteinte cellulaire."
  ],
  "low": [
   "Un valor bajo aislado suele tener poca utilidad diagnóstica.",
   "An isolated low value usually has little diagnostic value.",
   "Une valeur basse isolée a généralement peu de valeur diagnostique."
  ],
  "high": [
   "Puede reflejar cambios del hígado o músculos; no identifica por sí sola el origen.",
   "May reflect liver or muscle changes; does not identify the source alone.",
   "Peut refléter des changements hépatiques ou musculaires ; n’identifie pas seule leur origine."
  ]
 },
 {
  "id": "ggt",
  "name": "GGT",
  "source": "https://medlineplus.gov/lab-tests/gamma-glutamyl-transferase-ggt-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "U/L",
   "IU/L",
   "UI/L"
  ],
  "definition": [
   "Enzima que ayuda a investigar problemas del hígado y de las vías biliares.",
   "Enzyme that helps investigate liver and bile duct problems.",
   "Enzyme qui aide à rechercher des troubles du foie et des voies biliaires."
  ],
  "low": [
   "Un nivel bajo suele aportar poca información clínica por sí solo.",
   "A low level usually has little clinical significance by itself.",
   "Un taux bas a généralement peu de signification clinique à lui seul."
  ],
  "high": [
   "Puede acompañar cambios del hígado o vías biliares; también influyen ciertos medicamentos y el alcohol.",
   "May accompany liver or bile duct changes; certain medicines and alcohol can also influence it.",
   "Peut accompagner des changements hépatiques ou biliaires ; certains médicaments et l’alcool peuvent aussi l’influencer."
  ]
 },
 {
  "id": "alp",
  "name": "Fosfatasa alcalina",
  "source": "https://medlineplus.gov/lab-tests/alkaline-phosphatase/",
  "checkedAt": "2026-12-11",
  "units": [
   "U/L",
   "IU/L",
   "UI/L"
  ],
  "definition": [
   "Enzima presente en huesos y vías biliares; ayuda a investigar cambios en estos tejidos.",
   "Enzyme found in bone and bile ducts; helps investigate changes in these tissues.",
   "Enzyme présente dans les os et les voies biliaires ; aide à étudier leurs changements."
  ],
  "low": [
   "Puede asociarse con algunos problemas nutricionales u otras condiciones poco frecuentes.",
   "May be associated with certain nutritional problems or other uncommon conditions.",
   "Peut être associée à certains troubles nutritionnels ou à d’autres situations rares."
  ],
  "high": [
   "Puede reflejar cambios de los huesos o del hígado; se requieren otras pruebas para distinguirlos.",
   "May reflect bone or liver changes; other tests help distinguish them.",
   "Peut refléter des changements osseux ou hépatiques ; d’autres tests aident à les distinguer."
  ]
 },
 {
  "id": "bili-total",
  "name": "Bilirrubina total",
  "source": "https://medlineplus.gov/lab-tests/bilirubin-blood-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "mg/dL",
   "µmol/L",
   "umol/L"
  ],
  "definition": [
   "Mide el pigmento que se produce al renovar glóbulos rojos; ayuda a valorar su procesamiento por el hígado.",
   "Measures pigment from red cell breakdown; helps assess its processing by the liver.",
   "Mesure le pigment issu de la dégradation des globules rouges ; aide à évaluer son traitement par le foie."
  ],
  "low": [
   "Un nivel bajo aislado suele tener poca relevancia clínica.",
   "An isolated low level usually has limited clinical significance.",
   "Un taux bas isolé a généralement peu de signification clinique."
  ],
  "high": [
   "Puede acompañar mayor degradación de glóbulos rojos o cambios del hígado o vías biliares.",
   "May accompany increased red cell breakdown or liver or bile duct changes.",
   "Peut accompagner une dégradation accrue des globules rouges ou des changements hépatiques ou biliaires."
  ]
 },
 {
  "id": "bili-direct",
  "name": "Bilirrubina directa",
  "source": "https://medlineplus.gov/lab-tests/bilirubin-blood-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "mg/dL",
   "µmol/L",
   "umol/L"
  ],
  "definition": [
   "Mide principalmente la bilirrubina procesada por el hígado; ayuda a valorar su eliminación.",
   "Measures mainly bilirubin processed by the liver; helps assess its clearance.",
   "Mesure principalement la bilirubine traitée par le foie ; aide à évaluer son élimination."
  ],
  "low": [
   "Un nivel bajo aislado suele aportar poca información.",
   "An isolated low level usually provides little information.",
   "Un taux bas isolé apporte généralement peu d’informations."
  ],
  "high": [
   "Puede reflejar dificultades para eliminar bilirrubina por el hígado o vías biliares.",
   "May reflect difficulty clearing bilirubin through the liver or bile ducts.",
   "Peut refléter une difficulté d’élimination par le foie ou les voies biliaires."
  ]
 },
 {
  "id": "albumin",
  "name": "Albúmina",
  "source": "https://medlineplus.gov/lab-tests/albumin-blood-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "g/dL",
   "g/L"
  ],
  "definition": [
   "Proteína producida por el hígado que ayuda a mantener líquidos dentro de los vasos y transportar sustancias.",
   "Protein made by the liver that helps keep fluid in blood vessels and carries substances.",
   "Protéine produite par le foie qui aide à retenir les liquides dans les vaisseaux et à transporter des substances."
  ],
  "low": [
   "Puede relacionarse con inflamación, pérdidas renales o menor producción hepática.",
   "May relate to inflammation, kidney losses or reduced liver production.",
   "Peut être liée à une inflammation, des pertes rénales ou une production hépatique réduite."
  ],
  "high": [
   "Puede acompañar deshidratación; el estado de hidratación importa.",
   "May accompany dehydration; hydration status matters.",
   "Peut accompagner une déshydratation ; l’état d’hydratation importe."
  ]
 },
 {
  "id": "crp",
  "name": "Proteína C reactiva",
  "source": "https://medlineplus.gov/lab-tests/c-reactive-protein-crp-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "mg/L",
   "mg/dL"
  ],
  "definition": [
   "Proteína que aumenta con la inflamación; ayuda a valorar si hay una respuesta inflamatoria.",
   "Protein that rises with inflammation; helps assess inflammatory activity.",
   "Protéine qui augmente avec l’inflammation ; aide à évaluer l’activité inflammatoire."
  ],
  "low": [
   "Un resultado bajo suele reflejar poca inflamación detectable por esta prueba, sin descartarla por completo.",
   "A low result usually reflects little inflammation detectable by this test, without ruling it out.",
   "Un résultat bas reflète généralement peu d’inflammation détectable par ce test, sans l’exclure."
  ],
  "high": [
   "Puede acompañar infección u otras causas de inflamación; no identifica la causa.",
   "May accompany infection or other causes of inflammation; does not identify the cause.",
   "Peut accompagner une infection ou d’autres causes d’inflammation ; n’identifie pas la cause."
  ]
 },
 {
  "id": "na",
  "name": "Sodio",
  "source": "https://medlineplus.gov/lab-tests/sodium-blood-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "mmol/L",
   "mEq/L"
  ],
  "definition": [
   "Mineral que participa en el equilibrio de líquidos y la función de nervios y músculos.",
   "Mineral involved in fluid balance and nerve and muscle function.",
   "Minéral participant à l’équilibre des liquides et au fonctionnement nerveux et musculaire."
  ],
  "low": [
   "Puede reflejar cambios del equilibrio entre agua y sodio, por distintas causas.",
   "May reflect altered water and sodium balance from various causes.",
   "Peut refléter un déséquilibre entre eau et sodium, de causes diverses."
  ],
  "high": [
   "Puede acompañar pérdida de agua u otros cambios del equilibrio de líquidos.",
   "May accompany water loss or other fluid balance changes.",
   "Peut accompagner une perte d’eau ou d’autres changements de l’équilibre hydrique."
  ]
 },
 {
  "id": "k",
  "name": "Potasio",
  "source": "https://medlineplus.gov/lab-tests/potassium-blood-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "mmol/L",
   "mEq/L"
  ],
  "definition": [
   "Mineral necesario para el funcionamiento de músculos, nervios y corazón.",
   "Mineral needed for muscle, nerve and heart function.",
   "Minéral nécessaire au fonctionnement des muscles, des nerfs et du cœur."
  ],
  "low": [
   "Puede relacionarse con pérdidas de líquidos o ciertos medicamentos y afectar la función muscular o cardíaca.",
   "May relate to fluid losses or certain medicines and affect muscle or heart function.",
   "Peut être lié à des pertes de liquides ou certains médicaments et affecter les muscles ou le cœur."
  ],
  "high": [
   "Puede relacionarse con cambios renales, medicamentos o problemas de la muestra; puede afectar el ritmo cardíaco.",
   "May relate to kidney changes, medicines or sample problems; may affect heart rhythm.",
   "Peut être lié à des changements rénaux, des médicaments ou un problème de prélèvement ; peut affecter le rythme cardiaque."
  ]
 },
 {
  "id": "mg",
  "name": "Magnesio",
  "source": "https://medlineplus.gov/lab-tests/magnesium-blood-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "mg/dL",
   "mmol/L",
   "mEq/L"
  ],
  "definition": [
   "Mineral necesario para músculos, nervios y otras funciones; el análisis mide su concentración en sangre.",
   "Mineral needed by muscles, nerves and other functions; the test measures its blood level.",
   "Minéral nécessaire aux muscles, aux nerfs et à d’autres fonctions ; le test mesure son taux sanguin."
  ],
  "low": [
   "Puede relacionarse con pérdidas digestivas, medicamentos o menor aporte.",
   "May relate to digestive losses, medicines or reduced intake.",
   "Peut être lié à des pertes digestives, des médicaments ou un apport réduit."
  ],
  "high": [
   "Puede acompañar menor eliminación renal o exceso de aporte.",
   "May accompany reduced kidney clearance or excessive intake.",
   "Peut accompagner une élimination rénale réduite ou un apport excessif."
  ]
 },
 {
  "id": "ca",
  "name": "Calcio",
  "source": "https://medlineplus.gov/lab-tests/calcium-blood-test/",
  "checkedAt": "2026-12-11",
  "units": [
   "mg/dL",
   "mmol/L"
  ],
  "definition": [
   "Mineral importante para huesos, músculos y nervios; el análisis mide el calcio en sangre.",
   "Mineral important for bones, muscles and nerves; the test measures blood calcium.",
   "Minéral important pour les os, les muscles et les nerfs ; le test mesure le calcium sanguin."
  ],
  "low": [
   "Puede reflejar cambios de vitamina D, paratiroides o albúmina; importa si se midió calcio total o libre.",
   "May reflect vitamin D, parathyroid or albumin changes; total versus free calcium matters.",
   "Peut refléter des changements de vitamine D, des parathyroïdes ou de l’albumine ; calcium total ou libre importe."
  ],
  "high": [
   "Puede relacionarse con cambios hormonales u otras condiciones; requiere conocer el tipo de medición.",
   "May relate to hormonal changes or other conditions; the measurement type matters.",
   "Peut être lié à des changements hormonaux ou d’autres situations ; le type de mesure importe."
  ]
 }
];
export const educationEntries=entries;
const index=new Map(entries.map(e=>[e.name,e]));
export const pick=(l:Locale,es:string,en:string,fr:string)=>l==='fr-FR'?fr:l==='en-GB'?en:es;
const text=(l:Locale,v:Text)=>pick(l,...v);
export function educationFor(name:string){return index.get(canonicalLab(name)||name);}
const unitKey=(s:string)=>s.normalize('NFKC').replace(/μ/g,'µ').replace(/\s/g,'').replace(/10([39])\//g,'10^$1/').toLowerCase();
export type EducationStatus='low'|'high'|'within'|'unknown';
export function educationStatus(row:LabMeasurement,e=educationFor(row.analyte)):EducationStatus{
 const r=row.referenceRange;if(!e||!e.units.some(u=>unitKey(u)===unitKey(row.unit))||!r||!Number.isFinite(row.value)||!Number.isFinite(r.low)||!Number.isFinite(r.high)||r.low>r.high||row.value<0||r.low<0)return 'unknown';
 if(unitKey(row.unit)==='%'&&(row.value>100||r.high>100))return 'unknown';
 return row.value<r.low?'low':row.value>r.high?'high':'within';
}
export function educationContent(row:LabMeasurement,l:Locale){
 const e=educationFor(row.analyte),status=educationStatus(row,e);
 const definition=e?text(l,e.definition):pick(l,'Todavía no tenemos una explicación verificada para esta medición.','We do not yet have a verified explanation for this measurement.','Nous n’avons pas encore d’explication vérifiée pour cette mesure.');
 const within=pick(l,'Este resultado está dentro del intervalo de este informe. Es un dato útil, pero no descarta otros problemas de salud.','This result is within this report’s reference interval. It is useful information, but does not rule out other health problems.','Ce résultat se situe dans l’intervalle de ce compte rendu. C’est une information utile, mais elle n’exclut pas d’autres problèmes de santé.');
 const extra=e&&['ldl','hdl','chol','tg','a1c','egfr'].includes(e.id)?pick(l,' Los objetivos personales pueden ser distintos.',' Individual targets may differ.',' Les objectifs individuels peuvent être différents.'):'';
 const heading=status==='low'?pick(l,'¿Qué significa un resultado bajo?','What might a low result mean?','Que peut signifier un résultat bas ?'):status==='high'?pick(l,'¿Qué significa un resultado alto?','What might a high result mean?','Que peut signifier un résultat élevé ?'):status==='within'?pick(l,'Dentro del intervalo','Within the reference interval','Dans l’intervalle de référence'):pick(l,'No podemos interpretar este resultado todavía','We cannot interpret this result yet','Nous ne pouvons pas encore interpréter ce résultat');
 const meaning=status==='low'&&e?text(l,e.low):status==='high'&&e?text(l,e.high):status==='within'?within+extra:!e?pick(l,'No hay contenido educativo verificado para esta prueba. Revisa el informe original con tu profesional de salud.','No verified educational content is available for this test. Review the original report with your healthcare professional.','Aucun contenu éducatif vérifié n’est disponible pour ce test. Consultez le compte rendu avec votre professionnel de santé.'):pick(l,'Falta un intervalo válido o una unidad compatible con esta prueba. No podemos afirmar que el resultado esté bajo, alto o dentro del intervalo.','A valid reference interval or compatible unit is missing. We cannot say whether the result is low, high or within range.','Un intervalle valide ou une unité compatible manque. Nous ne pouvons pas dire si le résultat est bas, élevé ou dans l’intervalle.');
 return {id:e?.id,status,definition,heading,meaning,source:e?.source,checkedAt:e?.checkedAt};
}
export const generalReference='https://medlineplus.gov/lab-tests/how-to-understand-your-lab-results/';
