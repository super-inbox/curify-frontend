import { notFound } from "next/navigation";
import type {Metadata} from 'next';
import CdnImage from '@/app/[locale]/_components/CdnImage';
import drop from '@/lib/asl_quiz_content_drop.json';
import {getCanonicalUrl} from '@/lib/canonical';

export const metadata:Metadata={title:'ASL Quiz Content Review | Curify',description:'Review three reusable quiz layouts and 45 illustrated drafts before fluent-ASL approval.',robots:{index:false,follow:false},alternates:{canonical:getCanonicalUrl('en','/asl-quiz-review')}};
export default async function AslQuizReview({params}:{params:Promise<{locale:string}>}){
  if (process.env.VERCEL_ENV === "production") notFound();
 const {locale}=await params;const zh=locale==='zh';
 return <main className="mx-auto max-w-7xl px-4 py-10 text-slate-900" lang={zh?'zh':'en'}>
  <p className="text-sm text-slate-500">Curify · Content drop · 2026-12-20 · English artwork</p>
  <h1 className="mt-3 text-3xl font-bold">{zh?'ASL 图卡评审':'ASL quiz content review'}</h1>
  <p className="mt-4 max-w-3xl">{zh?'3 套可复用模板 · 45 张现有评审稿。拟定答案是编辑创作意图，尚未通过 ASL 复核。':'3 reusable templates · 45 existing review drafts. The proposed answers reflect editorial intent and have not passed fluent-ASL review.'}</p>
  <p className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-4">{zh?'请逐题核对手型、掌向、位置与接触点、运动、表情和地区变体。需要动态才能辨别的题应换题。评审稿尚未进入公开内容库、搜索、自动生成或发布队列。':'Check handshape, palm orientation, location/contact, movement, expression and regional variants. Replace questions that require video to distinguish. These drafts are excluded from the public catalog, search, generation and publishing queues.'}</p>
  <nav aria-label={zh?'图卡系列':'Quiz series'} className="my-6 flex flex-wrap gap-3">{drop.templates.map(t=><a key={t.id} href={'#'+t.series} className="rounded-full border px-4 py-2">{t.series} · {t.name} · 15</a>)}</nav>
  {drop.templates.map(t=><section key={t.id} id={t.series} className="scroll-mt-24 py-6">
   <h2 className="text-2xl font-bold">{t.series} · {t.name}</h2>
   <details className="my-4 rounded-xl bg-slate-50 p-4"><summary className="cursor-pointer font-semibold">{zh?'模板替换字段与复核清单':'Reusable fields and review checklist'}</summary><p className="mt-3">1080 × 1350 · {t.background}</p><ul className="mt-2 flex flex-wrap gap-2">{t.fields.map(f=><li key={f} className="rounded border bg-white px-2 py-1 text-sm">{f}</li>)}</ul><p className="mt-3">{t.layout_instruction}</p><p className="mt-3">{t.review_checklist.join(' · ')}</p></details>
   <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{drop.examples.filter(e=>e.template_id===t.id).map(e=><article key={e.id} className="overflow-hidden rounded-2xl border bg-white shadow-sm">
    <a href={'https://cdn.curify-ai.com'+e.asset.image_url} target="_blank" rel="noopener noreferrer"><CdnImage src={e.asset.image_url} alt={`${e.quiz_id} — ${e.title}; unreviewed ASL illustration`} width={1080} height={1350} className="aspect-[4/5] h-auto w-full object-contain"/></a>
    <div className="space-y-3 p-4"><h3 className="text-lg font-bold">{e.quiz_id} · {e.title}</h3><p className="text-sm font-semibold text-amber-800">{zh?'待 ASL 复核':'Pending ASL review'}</p>
     {e.review_notes.map(note=><p key={note} className="text-sm text-slate-700">{note}</p>)}
     <details><summary className="cursor-pointer font-medium">{zh?'拟定答案与配文（未经核实）':'Editorial answer & caption — unverified'}</summary><p className="mt-2">{e.intended_answer.label} — {e.intended_answer.target}</p>{e.observation_point&&<p>{zh?'观察点：':'Compare: '}{e.observation_point}</p>}<pre className="mt-3 whitespace-pre-wrap break-words font-sans text-sm leading-6">{e.caption_draft}</pre></details>
    </div>
   </article>)}</div>
  </section>)}
  <a href={`${locale==='en'?'':'/'+locale}/tools/asl-video-translator`} className="mt-8 inline-block rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white">Try Curify’s ASL Video Translator →</a>
 </main>;
}
