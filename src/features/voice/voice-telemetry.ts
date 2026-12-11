type EventValue=string|number|boolean|object|null;
const log:{at:string;stage:string;value:EventValue}[]=[];
export function diagEvent(stage:string,value:EventValue){log.push({at:new Date().toISOString(),stage,value});if(log.length>100)log.shift();}
export function diagnosticEvents(){return structuredClone(log);}
export function safeError(e:unknown){if(e instanceof DOMException)return ['NotAllowedError','NotSupportedError','NotReadableError','AbortError','InvalidStateError','SecurityError'].includes(e.name)?e.name:'browser_error';if(e instanceof Error&&/^(provider_[a-z0-9_]+|empty_transcript|empty_audio|invalid_audio|invalid_capabilities|sample_unavailable|no_recording|consent_required|network_error)$/.test(e.message))return e.message;return 'network_or_runtime_error';}
