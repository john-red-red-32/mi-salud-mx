function recordsBridge(api,state,patient="MARIANA-DEMO"){
 if(!api||!state)return {labs:[],events:[]};
 const context=api.context(state,patient),trend=api.trend(state,patient,"hb","g/dL");
 return {labs:trend.measurements.map(m=>({id:m.id,date:m.collectionDate,analyte:"hemoglobin",confirmed:m.confirmationStatus==="patient-confirmed",value:m.normalized.value,unit:m.normalized.unit,source:`${m.lab} · ${m.sourceDocumentId}`,referenceInterval:m.normalized.reference?{low:m.normalized.reference.lower,high:m.normalized.reference.upper,unit:m.normalized.unit}:null})),events:context.documents.map(d=>({id:d.id,date:d.date,source:"Laboratorio / expediente",title:d.title,recordId:d.id}))};
}
export {recordsBridge};
