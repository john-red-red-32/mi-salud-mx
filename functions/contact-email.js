export function onRequestGet({request}) {
  const url = new URL(request.url);
  const en = url.searchParams.get('lang') === 'en';
  const demo = url.searchParams.get('kind') === 'demo';
  const subject = demo ? (en ? 'Request demo access' : 'Solicitud de acceso a la demostración') : (en ? 'Contact Cercavía' : 'Contacto Cercavía');
  const body = en ? 'Hello, I would like to learn more about Cercavía.' : 'Hola, me gustaría conocer más sobre Cercavía.';
  const address = 'hola@cercavia.mx';
  return new Response(null, {status: 302, headers: {Location: 'mailto:' + address + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body), 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow'}});
}
