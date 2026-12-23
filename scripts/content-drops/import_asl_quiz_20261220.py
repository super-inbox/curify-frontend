"""Import the user's existing ASL quiz draft as a review-only frontend content drop."""
import argparse,json,hashlib,shutil,re
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--source',required=True);p.add_argument('--output-root',default=str(Path(__file__).resolve().parents[2]));a=p.parse_args()
src=Path(a.source);root=Path(a.output_root);asset=root/'public/images/asl-quiz/20261220';asset.mkdir(parents=True,exist_ok=True)
rows=[l.split('|')for l in (src/'roadmap.md').read_text().splitlines()if re.match(r'^\d\d\|',l)]
if len(rows)!=15:raise SystemExit('Expected 15 numbered topic rows')
wrong=['Milk Coffee','Cat Dog','Flower Grass','Car Bus','Juice Tea','Bird Frog','Bee Ladybug','Pen Paper','House Library','Team Friends','Tea Juice','Lion Tiger','Mind Hand','Music Radio','Wake Read']
other='Sorry Pen Window Snow Tea Jump Warm Cold Small Big Yesterday Night Wait Start Leave'.split()
checks=['handshape','palm orientation','location/contact point','movement/repetition','facial expression','regional variants','static-image suitability']
titles=['Guess the ASL sign!','What does it mean?','Which one is']
names=['Single-word quiz','Movement-arrow quiz','A/B contrast quiz']
fields=[['approved_signer_art','target_word','distractor_1','distractor_2','answer_position','context_sentence'],['approved_motion_art','start_position','end_position','direction','meaning_a','meaning_b','answer_position','context_sentence'],['approved_comparison_art_a','approved_comparison_art_b','target_word','contrast_word','observation_point','answer_position']]
notes={'A01':'Verify W handshape and chin contact.','A04':'Verify airplane handshape.','A09':'Verify both palm orientations.','A13':'Verify the chest handshape.','B01':'Verify movement away from the chin.','C02':'Verify finger-joint contact and motion.','C03':'Verify finger-joint contact and motion.','C05':'Verify W handshape.','C09':'Verify repetition count; a still may be insufficient.','C10':'Verify hand contact and palm orientation.','C12':'Verify P handshape.','C13':'Verify W handshape.','C15':'Draft only shows the ending; teacher requires the complete sequence.'}
cta='Try Curify’s ASL Video Translator → https://www.curify-ai.com/tools/asl-video-translator'
templates=[];examples=[];assets=[]
for k,series in enumerate('ABC'):
 tid=['template-asl-quiz-word','template-asl-quiz-motion','template-asl-quiz-contrast'][k]
 templates.append({'id':tid,'series':series,'name':names[k],'size':[1080,1350],'background':['#FFD348','#68E3BB','#FF927B'][k],'review_status':'pending_asl_review','allow_generation':False,'fields':fields[k],'layout_instruction':'Reuse the supplied, fluent-signer-reviewed artwork and this layout. Do not invent or alter fingers, handshape, contact points or movement. Keep the answer below the fold in the caption.','review_checklist':checks})
 for i,row in enumerate(rows):
  text,context=row[k+1].split(' · ',1);target,*contrast=text.split(' / ');qid=series+row[0];pos=(i+1)%3 if k==0 else (i+k-1)%2
  choices=wrong[i].split() if k==0 else [other[i]] if k==1 else [contrast[0]];choices.insert(pos,target)
  title=titles[k]+' '+target.upper()+'?' if k==2 else titles[k]
  caption=title+' Pick '+('A, B or C.'if k==0 else'A or B.')+'\n\nAnswer: '+'ABC'[pos]+' — '+target+'. '+('The other option is '+contrast[0]+'.'if k==2 else'“'+context+'”')+'\n\n'+cta
  original=src/'quiz'/series/(qid+'.jpg')
  if not original.is_file():raise SystemExit(f'Missing {qid}')
  dest=asset/(qid+'.jpg');shutil.copyfile(original,dest);sha=hashlib.sha256(original.read_bytes()).hexdigest()
  ex={'id':tid+'-'+qid.lower(),'template_id':tid,'quiz_id':qid,'series':series,'title':text,'prompt_title':title,'choices':[{'label':'ABC'[j],'text':v}for j,v in enumerate(choices)],'intended_answer':{'label':'ABC'[pos],'target':target},'context_sentence':context if k<2 else None,'observation_point':context if k==2 else None,'caption_draft':caption,'review_status':'pending_asl_review','review_notes':[notes[qid]]if qid in notes else[],'asset':{'image_url':'/images/asl-quiz/20261220/'+qid+'.jpg','sha256':sha,'width':1080,'height':1350},'source':{'roadmap_row':row[0],'source_file':'quiz/'+series+'/'+qid+'.jpg'}}
  examples.append(ex);assets.append({'quiz_id':qid,'sha256':sha,'bytes':original.stat().st_size,'local_path':str(dest.relative_to(root)),'cdn_url':'https://cdn.curify-ai.com'+ex['asset']['image_url']})
manifest={'id':'asl-quiz-20261220','source_roadmap_date':'2026-12-19','review_status':'pending_asl_review','artwork_language':'en','publication':{'public_catalog':False,'search':False,'generation':False,'pinterest':False},'source_notes':['45 existing illustrated drafts, not expert-reviewed sign demonstrations.','LOVE and COW are historical samples and are not part of these 45.','Abandoned layout-review.png is not imported.','water-preview.png is a separate earlier visual reference, not an additional approved example.','Editorial answer intent is preserved; importing is not linguistic validation.'],'templates':templates,'examples':examples}
(root/'public/data/asl_quiz_content_drop.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
out=root/'docs/content-drops/asl-quiz-2026-12-20';out.mkdir(parents=True,exist_ok=True);(out/'assets.json').write_text(json.dumps({'assets':assets},indent=2)+'\n');print(json.dumps({'templates':len(templates),'examples':len(examples),'asset_bytes':sum(x['bytes']for x in assets),'status':manifest['review_status']}))
