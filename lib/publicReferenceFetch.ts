// Server-side, DNS-pinned public HTTPS fetch. Never forward cookies or credentials.
import https from 'node:https';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
export function isPublicIPv4(ip: string): boolean {
  if (isIP(ip) !== 4) return false;
  const [a,b] = ip.split('.').map(Number);
  return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && [0,168].includes(b)) ||
    (a === 100 && b >= 64 && b <= 127) || (a === 198 && [18,19,51].includes(b)) || (a === 203 && b === 0));
}
export function publicHttpsUrl(value: string): URL {
  const u = new URL(value);
  if (u.protocol !== 'https:' || u.username || u.password || (u.port && u.port !== '443') ||
    u.hostname === 'localhost' || u.hostname.endsWith('.local') || u.hostname.includes(':') ||
    (isIP(u.hostname) && !isPublicIPv4(u.hostname))) throw Error('invalid_reference_url');
  u.hash = ''; return u;
}
export function withReferenceAbort<T>(promise:Promise<T>,signal:AbortSignal):Promise<T> {
  return new Promise((resolve,reject)=>{
    const abort=()=>{signal.removeEventListener('abort',abort);reject(Error('reference_timeout'));};
    // Always consume the underlying rejection, even when already cancelled.
    promise.then(value=>{signal.removeEventListener('abort',abort);resolve(value);},error=>{signal.removeEventListener('abort',abort);reject(error);});
    if(signal.aborted){abort();return;}
    signal.addEventListener('abort',abort,{once:true});
  });
}
export type ReferenceDnsCache=Map<string,Promise<Array<{address:string;family:number}>>>;
export async function fetchPublicReference(value: string, maxBytes: number, redirects = 2, signal:AbortSignal = AbortSignal.timeout(8000), dnsCache?:ReferenceDnsCache): Promise<{bytes: Buffer; type: string; url: string}> {
  const url = publicHttpsUrl(value);
  const resolve=async()=>{
  let addresses = await withReferenceAbort(lookup(url.hostname, {family: 4, all: true}),signal);
  // Optional workstation-only resolver for VPN fake-IP DNS. Still pin and
  // validate the public answer; never permit private destinations.
  if (process.env.SEARCH_REFERENCE_PUBLIC_DNS === 'true' && addresses.some(a => /^198\.(18|19)\./.test(a.address))) {
    const response = await fetch('https://dns.google/resolve?type=A&name='+encodeURIComponent(url.hostname), {signal:AbortSignal.any([signal,AbortSignal.timeout(4000)])});
    if (!response.ok) throw Error('reference_dns_unavailable');
    const dns = await response.json() as {Answer?: Array<{type:number;data:string}>};
    addresses = (dns.Answer??[]).filter(a=>a.type===1).map(a=>({address:a.data,family:4}));
  }
  if (!addresses.length || addresses.some(a => !isPublicIPv4(a.address))) throw Error('private_reference_host');
  return addresses;
  };
  let resolving=dnsCache?.get(url.hostname);
  if(!resolving){resolving=resolve();dnsCache?.set(url.hostname,resolving);resolving.catch(()=>dnsCache?.delete(url.hostname));}
  const addresses=await withReferenceAbort(resolving,signal);
  if(!addresses.length||addresses.some(a=>!isPublicIPv4(a.address)))throw Error('private_reference_host');
  // Pin the validated address for the actual connection, including every redirect.
  const result = await new Promise<{bytes: Buffer; type: string; location?: string}>((resolve,reject) => {
    const req = https.get(url, {signal,family: 4, lookup: (_host, _options, callback) => callback(null, addresses[0].address, 4),
      headers: {'User-Agent':'CurifyReferencePreview/1.0', Accept:'text/html,image/jpeg,image/png,image/webp'}}, res => {
      if ([301,302,303,307,308].includes(res.statusCode ?? 0)) { res.resume(); resolve({bytes:Buffer.alloc(0),type:'',location:res.headers.location}); return; }
      if (res.statusCode !== 200) {res.resume(); reject(Error('reference_http_error')); return;}
      let size=0; const chunks: Buffer[]=[];
      res.on('data', (chunk: Buffer) => {size+=chunk.length; if(size>maxBytes) req.destroy(Error('reference_too_large')); else chunks.push(chunk);});
      res.on('error',reject); res.on('end',()=>resolve({bytes:Buffer.concat(chunks),type:String(res.headers['content-type']??'')}));
    });
    const timer=setTimeout(()=>req.destroy(Error('reference_timeout')),6000);
    req.on('close',()=>clearTimeout(timer)); req.on('error',reject);
  });
  if(result.location) {if(redirects<=0) throw Error('reference_redirect_limit'); return fetchPublicReference(new URL(result.location,url).href,maxBytes,redirects-1,signal,dnsCache);}
  return {...result,url:url.href};
}
