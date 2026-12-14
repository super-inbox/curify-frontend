import type {SearchResultsProps} from '@/app/[locale]/(public)/search/SearchResultsClient';
export type SearchResultsEvent =
 | {type:'progress';stage:'expanding'|'gallery'}
 | {type:'results';props:SearchResultsProps}
 | {type:'done'} | {type:'error'};
/** Publish complete records immediately, retaining earlier results if the stream fails. */
export async function consumeSearchResults(response:Response,onEvent:(event:SearchResultsEvent)=>void){
 if(!response.ok||!response.body)throw Error('search_results_unavailable');
 const reader=response.body.getReader();const decoder=new TextDecoder();let buffer='';let done=false;
 const line=(value:string)=>{if(!value.trim())return;const event=JSON.parse(value) as SearchResultsEvent;if(event.type==='error')throw Error('search_results_unavailable');if(event.type==='done')done=true;onEvent(event);};
 try{while(true){const chunk=await reader.read();if(chunk.done)break;buffer+=decoder.decode(chunk.value,{stream:true});let end;while((end=buffer.indexOf('\n'))>=0){line(buffer.slice(0,end));buffer=buffer.slice(end+1);}}buffer+=decoder.decode();line(buffer);if(!done)throw Error('incomplete_search_results');}
 finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
}
