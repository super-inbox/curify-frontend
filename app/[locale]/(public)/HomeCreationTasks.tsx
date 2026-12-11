'use client';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import CdnImage from '@/app/[locale]/_components/CdnImage';
import { CREATION_TASKS, taskHref, taskLang } from '@/lib/creation-tasks';
import { useTracking } from '@/services/useTracking';
export default function HomeCreationTasks({ surface = 'home' }: { surface?: 'home' | 'business' }) {
  const lang = taskLang(useLocale()); const zh = lang === 'zh'; const ix = zh ? 1 : 0;
  const { trackAction } = useTracking();
  return <section id="create-tasks" className="my-10 scroll-mt-24" aria-labelledby="create-tasks-title">
    <h2 id="create-tasks-title" className="text-3xl font-bold tracking-tight">{zh ? '用你的素材创作' : 'Make it your own'}</h2>
    <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">{CREATION_TASKS.map((task, index) => <article key={task.id} data-creation-task={task.id} className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm transition-[transform,box-shadow,border-color] duration-200 hover:border-purple-300 hover:shadow-lg focus-within:border-purple-500 focus-within:ring-2 focus-within:ring-purple-200 motion-safe:hover:-translate-y-1 motion-reduce:transition-none">
      {task.id === 'asl' && <div className="relative aspect-[3/4] overflow-hidden bg-black">
        <video controls playsInline preload="none" poster="/task-examples/sign-in-motion.jpg" aria-label={zh ? 'Sign in Motion 手语翻译演示' : 'Sign in Motion ASL translation demo'} className="h-full w-full object-contain" onPlay={() => trackAction({ contentId: `${surface}-task:asl:demo-play`, contentType: 'tool_card' }, 'click')}>
          <source src="/task-examples/sign-in-motion.mp4" type="video/mp4" />
        </video>
      </div>}
      <Link locale={lang} href={taskHref(task.id)} onClick={() => trackAction({ contentId: `${surface}-task:${task.id}:${task.example}`, contentType: 'tool_card' }, 'click')} className="group block flex-1 cursor-pointer focus-visible:outline-none">
        {task.id !== 'asl' && <div className="relative aspect-[3/4] overflow-hidden bg-neutral-100">
          <CdnImage unoptimized={false} src={task.image} alt={task.caption[ix]} priority={index === 0} fetchPriority={index === 0 ? "high" : undefined} fill sizes="(min-width: 1280px) 17vw, (min-width: 640px) 33vw, 50vw" className="object-cover object-center" />
        </div>}
        <div className="p-3"><h3 className="text-base font-bold leading-snug group-hover:text-purple-700">{task.title[ix]}</h3><p className="mt-2 text-sm leading-5 text-neutral-600">{task.description[ix]}</p></div>
      </Link>
      {task.id === 'asl' && <p className="px-3 pb-3 text-xs leading-4 text-neutral-500">{zh ? 'Sign in Motion · 关键点为演示叠加，非导出效果。' : 'Sign in Motion · Tracking overlay is for demonstration, not the exported result.'}</p>}
      {surface === 'business' && <div className="border-t border-neutral-100 px-3 py-3"><Link locale={lang} href={{ pathname: '/contact', query: { subject: `${zh ? '批量制作' : 'Bulk production'}: ${task.title[ix]}`, source: `business:${lang}:task:${task.id}`, task_id: task.id } }} onClick={() => trackAction({ contentId: `business-task:${task.id}:inquiry`, contentType: 'menu_link' }, 'click')} className="text-sm font-semibold text-purple-700 hover:underline">{zh ? '批量制作 / 咨询合作 →' : 'Bulk production / discuss a project →'}</Link></div>}
    </article>)}</div>

  </section>;
}
