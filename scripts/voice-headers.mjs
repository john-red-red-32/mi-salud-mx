// Public preview stays microphone-disabled. Only an Access-protected build may enable it.
export function voiceHeaders(privateVoice=false){return `/*
  X-Robots-Tag: noindex, nofollow
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=${privateVoice?'(self)':'()'}, microphone=${privateVoice?'(self)':'()'}, geolocation=()
  Content-Security-Policy: default-src 'self'; script-src 'self'${privateVoice?" 'wasm-unsafe-eval'":""}; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'none'
/
  Cache-Control: no-cache, must-revalidate
/index.html
  Cache-Control: no-cache, must-revalidate
/src/*
  Cache-Control: no-cache, must-revalidate
/assets/voice/*
  Cache-Control: no-cache, must-revalidate
/features/*
  Cache-Control: no-cache, must-revalidate
/preview-privacy.js
  Cache-Control: no-cache, must-revalidate
/build-info.json
  Cache-Control: no-store
`;}
