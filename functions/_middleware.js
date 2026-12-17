const enc=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
async function sign(secret,value){const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',key,enc.encode(value)));}
function equal(a,b){if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
const headers={'Cache-Control':'no-store','Content-Type':'text/html; charset=utf-8','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"};
function page(error=false){return new Response('<!doctype html><html lang="es-MX"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mi Salud · Demo privada</title><style>body{background:#f7f7f0;color:#244638;font:18px system-ui;display:grid;place-items:center;min-height:95vh;margin:0}main{width:min(340px,85vw)}input,button{box-sizing:border-box;width:100%;padding:14px;margin:8px 0;border-radius:12px;border:1px solid #789387;font:inherit}button{background:#244638;color:white}</style><main><h1>✳ mi salud.</h1><h2>Demo privada</h2><p>Ingresa la contraseña para continuar.</p><form method="post" action="/demo/"><label for="password">Contraseña</label><input id="password" name="password" type="password" required maxlength="128" autofocus><button>Entrar</button></form>'+(error?'<p role="alert">Contraseña incorrecta.</p>':'')+'<a href="/">Volver al inicio</a></main></html>',{status:error?401:200,headers});}
export async function onRequest(ctx){
 const {request,env}=ctx;const url=new URL(request.url);const path=url.pathname;
 if(!(/^\/(demo|api)(\/|$)/i.test(path)))return ctx.next();
 const password=env.DEMO_PASSWORD,secret=env.DEMO_SESSION_SECRET;
 if(!password||!secret)return new Response('Demo temporalmente no disponible',{status:503,headers});
 if(request.method==='POST'&&path==='/demo/'){
 if(request.headers.get('Origin')!==url.origin)return new Response('Forbidden',{status:403,headers});
 let supplied;try{supplied=(await request.formData()).get('password');}catch{return page(true);}
 if(typeof supplied!=='string'||!equal(await sign(secret,supplied),await sign(secret,password)))return page(true);
 const expiry=String(Math.floor(Date.now()/1000)+86400);const token=expiry+'.'+await sign(secret,expiry+':'+password);
 return new Response(null,{status:303,headers:{Location:'/demo/','Cache-Control':'no-store','Set-Cookie':'mi_demo='+token+'; Path=/; Max-Age=86400; Secure; HttpOnly; SameSite=Lax'}});
 }
 const token=(request.headers.get('Cookie')||'').match(/(?:^|;\s*)mi_demo=([^;]+)/)?.[1]||'';const [expiry,sig]=token.split('.');
 if(/^\d{10}$/.test(expiry)&&Number(expiry)>Date.now()/1000&&sig&&equal(sig,await sign(secret,expiry+':'+password))){
 const response=await ctx.next();const out=new Response(response.body,response);out.headers.set('Cache-Control','private, no-store');return out;
 }
 return /^\/api(?:\/|$)/i.test(path)?new Response('Unauthorized',{status:401,headers}):page();
}
