import {createHmac, timingSafeEqual} from 'node:crypto';
export function signReference(url: string, key: string, now=Date.now()): string {
  const data=Buffer.from(JSON.stringify({url,expires:now+60*60*1000})).toString('base64url');
  return `${data}.${createHmac('sha256',key).update('search-reference:'+data).digest('base64url')}`;
}
export function readReference(token: string, key: string, now=Date.now()): string {
  if(token.length>8000) throw Error('invalid_reference');
  const [data,signature,...extra]=token.split('.');
  const expected=createHmac('sha256',key).update('search-reference:'+data).digest();
  const actual=Buffer.from(signature??'','base64url');
  if(extra.length || actual.length!==expected.length || !timingSafeEqual(actual,expected)) throw Error('invalid_reference');
  const payload=JSON.parse(Buffer.from(data,'base64url').toString());
  if(typeof payload.url!=='string' || typeof payload.expires!=='number' || payload.expires<now) throw Error('expired_reference');
  return payload.url;
}
