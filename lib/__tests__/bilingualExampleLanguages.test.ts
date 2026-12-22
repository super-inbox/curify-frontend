import {it,expect} from 'vitest';
import examples from '@/public/data/nano_inspiration.json';
it('language-specific vocabulary samples reproduce the language they advertise',()=>{
 const pairs:Record<string,string>={'english-spanish':'en-es','english-korean':'en-ko'};
 for(const rec of examples.filter(r=>r.template_id==='template-vocabulary')){
  for(const [topic,pair]of Object.entries(pairs))if(rec.topics?.includes(topic))expect((rec.params as Record<string,string>).language_pair,rec.id).toBe(pair);
 }
});
