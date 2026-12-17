export function onRequestGet({env,request}) {
  // Existing Access gate remains in force. Password-based selection is not enabled here.
  const fallback={name:'Farmacia Demo',logoUrl:'',compactLogoUrl:'',address:'',phone:'',email:'',label:'Demostración · datos ficticios'};
  return Response.json(fallback,{headers:{'Cache-Control':'private, no-store'}});
}
