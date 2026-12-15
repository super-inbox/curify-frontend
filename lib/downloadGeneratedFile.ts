/** Cross-origin signed URLs ignore <a download>; save a local blob instead. */
export async function downloadGeneratedFile(url:string, filename?:string):Promise<void> {
  const response=await fetch(url,{mode:"cors"});
  if(!response.ok)throw new Error("download_failed");
  const blob=await response.blob();
  if(!blob.size)throw new Error("download_empty");
  const objectUrl=URL.createObjectURL(blob);
  const anchor=document.createElement("a");
  anchor.href=objectUrl;
  anchor.download=filename || new URL(url,window.location.href).pathname.split("/").pop() || "curify-download";
  document.body.appendChild(anchor);
  try {anchor.click();} finally {anchor.remove();setTimeout(()=>URL.revokeObjectURL(objectUrl),60000);}
}
