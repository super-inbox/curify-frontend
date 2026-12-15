/** Only our generated raster assets; never an arbitrary URL fetch proxy. */
export function generatedImageUrl(value:string):URL|null {
 try {
  const url=new URL(value);
  if(value.length>4096 || url.protocol!=="https:" || url.hostname!=="storage.googleapis.com" || url.port || url.username || url.password || url.hash)return null;
  if(!/^\/curify-static\/images\/nano_insp\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)$/.test(url.pathname))return null;
  return url;
 }catch{return null;}
}
