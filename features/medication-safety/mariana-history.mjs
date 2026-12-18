// Fictional fixture only; these are two separate clinician-confirmed historical episodes, not inferred from labs.
export const marianaHistory=Object.freeze({
  patientId:"mariana-demo",fictional:true,conditionsReviewed:true,allergiesReviewed:true,medicationsReviewed:true,
  reviewedAt:"2026-12-01",reviewSource:"Consulta ficticia de seguimiento del 1 de diciembre de 2026",
  allergies:[],allergyStatement:"No se reportan alergias medicamentosas conocidas en la revisión del 1 de diciembre de 2026.",
  conditions:[{code:"recurrent-peptic-ulcer",source:"clinician",confirmed:true,present:true,confirmedAt:"2026-12-01",documentId:"mariana-review-2026-12"}],
  episodes:[
    {episodeId:"mariana-ulcer-1",documentId:"mariana-gastro-2024-03",code:"peptic-ulcer",source:"clinician",confirmed:true,status:"resolved",occurredAt:"2024-03-18",confirmedAt:"2024-03-18"},
    {episodeId:"mariana-ulcer-2",documentId:"mariana-gastro-2025-08",code:"peptic-ulcer",source:"clinician",confirmed:true,status:"resolved",occurredAt:"2025-08-12",confirmedAt:"2025-08-12"}
  ],
  medicationReview:{medicationId:"warfarin",ingredient:"warfarina",strength:5,unit:"mg",route:"oral",confirmedAt:"2026-12-01",sourceDocumentId:"mariana-review-2026-12"},
  documents:[
    {id:"mariana-gastro-2024-03",date:"2024-03-18",title:"Consulta de gastroenterología · primer episodio de úlcera péptica",specialty:"gastroenterologia",provider:"Gastroenterología ficticia Mi Salud",conditions:"Úlcera péptica confirmada por profesional; episodio 1.",notes:"Primer episodio confirmado por endoscopia. Registrado como resuelto en la revisión del 1 de diciembre de 2026."},
    {id:"mariana-gastro-2025-08",date:"2025-08-12",title:"Consulta de gastroenterología · segundo episodio de úlcera péptica",specialty:"gastroenterologia",provider:"Gastroenterología ficticia Mi Salud",conditions:"Úlcera péptica confirmada por profesional; episodio 2, distinto del anterior.",notes:"Segundo episodio confirmado por endoscopia. Registrado como resuelto en la revisión del 1 de diciembre de 2026."},
    {id:"mariana-review-2026-12",date:"2026-12-01",title:"Revisión de antecedentes, alergias y medicamentos",specialty:"general",provider:"Consulta ficticia Mi Salud",conditions:"Antecedentes de úlcera péptica recurrente; dos episodios documentados.",notes:"Sin alergias medicamentosas conocidas reportadas. Warfarina 5 mg oral registrada como tratamiento actual. Revisión limitada a la información disponible."}
  ]
});
export function historyForPatient(patientId,fictional){return patientId===marianaHistory.patientId&&fictional===true?structuredClone(marianaHistory):undefined;}
