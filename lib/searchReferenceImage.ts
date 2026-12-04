import sharp from 'sharp';
import {fetchPublicReference} from './publicReferenceFetch';
// Bounded per-worker preview cache avoids fetching the same source once for
// validation, again for each browser preview, and again for generation import.
const cache=new Map<string,{bytes:Uint8Array;expires:number}>();
export async function referenceJpeg(url:string, verifiedBytes?:Buffer):Promise<Uint8Array> {
 const hit=cache.get(url);if(hit && hit.expires>Date.now()) return hit.bytes;
 let bytes=verifiedBytes;
 if(!bytes){const image=await fetchPublicReference(url,8_000_000);if(!/^image\/(jpeg|png|webp)/i.test(image.type)) throw Error('invalid_image');bytes=image.bytes;}
 const result=await sharp(bytes,{limitInputPixels:40_000_000}).rotate().resize({width:1600,height:1600,fit:'inside',withoutEnlargement:true}).jpeg({quality:85}).toBuffer();
 if(result.length<=1_500_000){if(cache.size>=24) cache.delete(cache.keys().next().value!);cache.set(url,{bytes:new Uint8Array(result),expires:Date.now()+20*60_000});}
 return new Uint8Array(result);
}
