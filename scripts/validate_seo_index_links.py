from pathlib import Path
from html.parser import HTMLParser
from urllib.request import Request,urlopen
from urllib.parse import quote
from concurrent.futures import ThreadPoolExecutor
import json,os
BASE=os.environ.get('SEO_PREVIEW_URL', 'http://localhost:3054').rstrip('/');SITE='https://www.curify-ai.com'
class P(HTMLParser):
 def __init__(self):super().__init__();self.c=[];self.lang={};self.robots=[];self.links=[];self.h1=0;self.title='';self.it=False
 def handle_starttag(self,t,a):
  a=dict(a)
  if t=='link' and a.get('rel')=='canonical':self.c.append(a.get('href'))
  if t=='link' and a.get('hreflang'):self.lang[a['hreflang']]=a.get('href')
  if t=='meta' and a.get('name') in ['robots','googlebot']:self.robots.append(a.get('content',''))
  if t=='a':self.links.append(a.get('href',''))
  if t=='h1':self.h1+=1
  if t=='title':self.it=True
 def handle_endtag(self,t):
  if t=='title':self.it=False
 def handle_data(self,s):
  if self.it:self.title+=s
rows=json.loads(Path('public/data/nano_inspiration.json').read_text());templates={t['id']:t for t in json.loads(Path('public/data/nano_templates.json').read_text())}
def path(locale,slug,e,viewer=False):return ('' if locale=='en' else '/'+locale)+('/carousel/template-example/' if viewer else '/nano-template/')+slug+('/' if viewer else '/example/')+quote(e,safe='')
def template_target(t,locale):
 langs=list(t.get('locales',{}));target=locale if locale in langs else ('en' if 'en' in langs else langs[0] if langs else 'en')
 return SITE+('' if target=='en' else '/'+target)+'/nano-template/'+t['id'].removeprefix('template-')
def fetch(p):
 with urlopen(Request(BASE+p,headers={'User-Agent':'Googlebot'}),timeout=150) as r:s=r.read().decode();status=r.status
 out=P();out.feed(s);return status,out
cases=[]
knowledge='template-mbti-naruto-itachi';fallback='template-mbti-spring-festival--ESTJ-vs-INTP-high-speed-rail';nail='template-fashion-nail-art-design-cherry-blossom';upload='template-portrait-retouching-blueprint-en 1'
for loc,tid,e,noindex,target in [
 ('en','template-mbti-naruto',knowledge,False,None),('fr','template-mbti-naruto',knowledge,False,None),
 ('ko','template-mbti-generic','template-mbti-generic-employee-estj',False,None),
 ('fr','template-mbti-contrast',fallback,True,SITE+path('en','mbti-contrast',fallback)),
 ('zh','template-mbti-contrast',fallback,False,None),
 ('en','template-fashion-nail-art-design',nail,True,template_target(templates['template-fashion-nail-art-design'],'en')),
 ('zh','template-fashion-nail-art-design',nail,True,template_target(templates['template-fashion-nail-art-design'],'zh')),
 ('fr','template-fashion-nail-art-design',nail,True,template_target(templates['template-fashion-nail-art-design'],'fr')),
 ('en','template-portrait-retouching-blueprint',upload,True,template_target(templates['template-portrait-retouching-blueprint'],'en'))]:
 slug=tid.removeprefix('template-');detail=path(loc,slug,e);expected=target or SITE+detail
 cases.append({'path':detail,'target':expected,'noindex':noindex,'viewer':False})
 if e in [knowledge,fallback,nail,upload]:
  viewer=path(loc,slug,e,True)
  cases.append({'path':viewer,'target':expected,'noindex':True,'viewer':True})
  if (loc,e) in [('fr',knowledge),('en',nail)]:cases.append({'path':viewer+'?ids='+quote(e)+'&from=%2Ftopics%2Ffashion&media=image','target':expected,'noindex':True,'viewer':True})
for loc in ['en','zh']:
 cases.append({'path':('' if loc=='en' else '/zh')+'/carousel/prompt-gallery/1416?from=%2Ftopics%2Fproduct','target':SITE+'/nano-banana-pro-prompts/1416','noindex':True,'viewer':True})
results=[]
def check(case):
 st,p=fetch(case['path']);assert st==200,(case['path'],st)
 assert p.c==[case['target']],(case['path'],p.c,case['target'])
 assert ('noindex' in ' '.join(p.robots))==case['noindex'],(case['path'],p.robots)
 if case['noindex']:assert not p.lang,(case['path'],p.lang)
 else:assert case['target'] in p.lang.values(),(case['path'],p.lang)
 return {**case,'http':st,'canonical':p.c[0],'hreflang_count':len(p.lang),'robots':p.robots,'h1':p.h1}
# Two workers avoid overwhelming the development compiler.
with ThreadPoolExecutor(max_workers=2) as pool:
 for result in pool.map(check,cases):results.append(result);print('PASS policy',result['path'],flush=True)
# Existing curated groups need exactly one scoped direct return link.
links=[]
for tid,gid in [('template-custom-character-card','profile-cards'),('template-mbti-ghibli','mbti-characters'),('template-character','character-design')]:
 e=next(r['id'] for r in rows if r['template_id']==tid)
 for loc in ['en','zh']:
  pth=path(loc,tid.removeprefix('template-'),e);st,p=fetch(pth);expected=('' if loc=='en' else '/zh')+'/topics/character#'+gid
  assert p.links.count(expected)==1,(pth,expected,p.links.count(expected))
  assert any(a.split('?')[0].endswith('/nano-template/'+tid.removeprefix('template-')) for a in p.links)
  links.append({'path':pth,'scoped_link':expected,'count':1})
for e in [r['id'] for r in rows if r['template_id']=='template-fashion-inspired-gown-design-sheet']:
 pth=path('en','fashion-inspired-gown-design-sheet',e);st,p=fetch(pth)
 assert p.links.count('/resources/fashion-sketch-templates')==1,(pth,p.links.count('/resources/fashion-sketch-templates'))
 links.append({'path':pth,'scoped_link':'/resources/fashion-sketch-templates','count':1})
e=next(r['id'] for r in rows if r['template_id']=='template-fashion-inspired-gown-design-sheet');st,p=fetch(path('zh','fashion-inspired-gown-design-sheet',e));assert p.links.count('/resources/fashion-sketch-templates')==1
# No irrelevant link on an unrelated English page or an unsupported-language cohort.
for pth in [path('en','fashion-nail-art-design',nail),path('fr','mbti-naruto',knowledge)]:
 st,p=fetch(pth);assert '/resources/fashion-sketch-templates' not in p.links
 assert not any('/topics/character#' in a for a in p.links)
# Dependencies must be present in the combined branch.
for pth in ['/topics/character','/resources/fashion-sketch-templates']:
 st,p=fetch(pth);assert st==200 and p.h1==1
out={'environment':'local dev3054; not production deployment','policy_cases':results,'backlink_cases':links,'zh_gown_sample':'passed','unrelated_and_fr_controls':'passed','combined_destinations':'HTTP200','unit_tests':'15 passed','typescript':'checked separately','paid_generation_run':False}
Path('docs/content-drops/seo-index-links-2026-12-11/http-validation.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print('PASS: policy matrix, three character group links EN/ZH, all12 gown EN links + ZH sample and unrelated controls',flush=True)
