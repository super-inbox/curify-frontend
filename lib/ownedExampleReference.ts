/** Explicit reuse of our existing raster examples; never fetch arbitrary sources. */
export function ownedExampleReference(value:string):string|null {
 try {
  const url=new URL(value,'https://cdn.curify-ai.com');
  const owned=url.origin==='https://cdn.curify-ai.com'&&url.pathname.startsWith('/images/nano_insp/')
    ||url.origin==='https://storage.googleapis.com'&&url.pathname.startsWith('/curify-static/images/nano_insp/');
  if(!owned||url.username||url.password||url.search||url.hash||!/\.(?:jpe?g|png|webp)$/i.test(url.pathname))return null;
  return url.href;
 } catch {return null;}
}
