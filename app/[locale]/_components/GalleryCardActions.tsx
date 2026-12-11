"use client";
import { useState } from "react";
import { Bookmark } from "lucide-react";
import { useAtom, useSetAtom } from "jotai";
import { userAtom, drawerAtom } from "@/app/atoms/atoms";
import { apiClient } from "@/services/api";
import { getSessionId, useTracking } from "@/services/useTracking";
import { SITE_URL } from "@/lib/constants";
import ShareButton from "./ShareButton";

export default function GalleryCardActions({id,title,locale}:{id:number;title:string;locale:string}) {
  const [user,setUser]=useAtom(userAtom);
  const setDrawer=useSetAtom(drawerAtom);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState(false);
  const {trackAction}=useTracking();
  const contentId=`nano_banana_prompts:${id}`;
  const saved=((user as any)?.saved_content_ids ?? []).includes(contentId);
  const zh=locale.startsWith('zh');
  const save=async()=>{
    if(!user){setDrawer('signin');return;}
    if(saved||busy)return;
    setBusy(true);setError(false);
    try {
      await apiClient.request('/interactions/track',{method:'POST',body:JSON.stringify({user_id:user.user_id,session_id:getSessionId(),content_id:contentId,content_type:'nano_gallery',action_type:'favorite',view_mode:'cards',current_page_url:window.location.href})});
      setUser(current=>current?.user_id===user.user_id ? {...current,saved_content_ids:[...new Set([...((current as any).saved_content_ids??[]),contentId])]} : current);
    } catch {setError(true);} finally {setBusy(false);}
  };
  return <div data-browse-direct onClick={event=>event.stopPropagation()} className="flex items-center justify-between gap-2">
    <button type="button" onClick={save} disabled={busy||saved} aria-pressed={saved} aria-label={saved?(zh?'已收藏':'Saved'):(zh?'收藏':'Save')} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-neutral-100 px-3 py-1.5 text-xs font-medium text-neutral-600 hover:bg-purple-50 hover:text-purple-700 disabled:cursor-default disabled:opacity-70"><Bookmark className={`h-3.5 w-3.5 ${saved?'fill-purple-200 text-purple-700':''}`}/>{busy?(zh?'保存中…':'Saving…'):saved?(zh?'已收藏':'Saved'):(zh?'收藏':'Save')}</button>
    {error&&<span role="alert" className="text-xs text-red-600">{zh?'保存失败，请重试':'Could not save. Retry.'}</span>}
    <ShareButton compact iconOnly url={`${SITE_URL}/${locale}/nano-banana-pro-prompts/${id}`} title={title} onShared={()=>trackAction({contentId,contentType:'nano_gallery',viewMode:'cards'},'share')}/>
  </div>;
}
