import {writeFileSync} from 'node:fs';
import {CURATED_QUERIES,getCuratedExampleTags,recommendCuratedQueries} from '../lib/curatedSearchQueries';
import data from '../public/data/nano_inspiration.json';
import type {RawNanoImageRecord} from '../lib/nano_pure';
const examples=data as unknown as RawNanoImageRecord[];
const prior=CURATED_QUERIES.filter(q=>q.status==='active' && q.source!=='2026-12-04-capability-grounded-expansion');
const coverage=examples.map(e=>{
 const tags=getCuratedExampleTags(e);
 return {id:e.id,before:prior.some(q=>q.requiredTags.every(t=>tags.has(t))),after:recommendCuratedQueries([e],'en').map(q=>q.query)};
});
const summary={catalogExamples:examples.length,activeQueries:CURATED_QUERIES.filter(q=>q.status==='active').length,
 beforeCovered:coverage.filter(e=>e.before).length,afterCovered:coverage.filter(e=>e.after.length).length,
 newlyCovered:coverage.filter(e=>!e.before && e.after.length).length,
 note:'Offline catalog capability matching, not live traffic or quality certification.',
 sampleNewlyCovered:coverage.filter(e=>!e.before && e.after.length).slice(0,30)};
const path=process.argv[2]; if(path) writeFileSync(path,JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify(summary,null,2));
