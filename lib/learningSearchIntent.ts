/** Explicit learning requests constrain examples, not arbitrary subject searches. */
const taskWords = new Set(['reading','lesson','lessons','vocabulary','vocab','flashcard','flashcards','card','cards','learning','learn','english','chinese','mandarin','kids','kid','children','child','for','and','the','a','an','hsk','graded','bilingual','text','poster','posters','worksheet','worksheets']);
const languageNames:Record<string,string>={english:'en',chinese:'zh',mandarin:'zh',spanish:'es',japanese:'ja',korean:'ko',french:'fr',german:'de',hindi:'hi',russian:'ru',turkish:'tr',arabic:'ar',portuguese:'pt'};
const words = (s:string) => s.toLowerCase().normalize('NFKC').match(/[a-z]+/g) ?? [];
const stem = (s:string) => s.length > 4 && s.endsWith('s') ? s.slice(0,-1) : s;
const explicitLearning = /\b(?:vocab(?:ulary)?\s+cards?|flash\s*cards?|hsk(?:\s*[1-9])?)\b|词卡|闪卡/i;
export const isLearningArtifactQuery = (query:string) => explicitLearning.test(query);
const learningArtifact = /vocabulary|vocab|flash.?card|word.?card|learning.?card|reading.?lesson|hsk|词汇|词卡|闪卡|阅读课文/i;

/** Recover evidenced instructional misspellings only inside a learning request.
 * No nearest-neighbor rewriting of unknown subjects (e.g. medical "lesion"). */
export function learningRetrievalQuery(query:string):string {
 if(!explicitLearning.test(query) && !/\breading\b/i.test(query)) return query;
 const instructionTypos:Record<string,string>={leason:'lesson',leasons:'lessons'};
 return query.replace(/\b(?:leason|leasons)\b/gi, word=>instructionTypos[word.toLowerCase()]??word);
}

export function learningExampleGate(query:string):(own:string,templateTitle:string)=>boolean {
 const q=learningRetrievalQuery(query);
 if(!explicitLearning.test(q)) return ()=>true;
 const subjects=words(q).filter(w=>!taskWords.has(w)&&!languageNames[w]);
 const requestedLanguages=words(q).map(w=>languageNames[w]).filter(Boolean);
 const level=q.match(/\bhsk\s*([1-9])\b/i)?.[1];
 return(own,templateTitle)=>{
  // Category/subject tags cannot make a species or personality poster a word card.
  if(!learningArtifact.test(templateTitle+' '+own))return false;
  if(level&&!new RegExp('\\bhsk\\s*'+level+'\\b','i').test(own))return false;
  if(/\bhsk(?:\s*[1-9])?\b/i.test(q)&&!/\bhsk\s*[1-9]\b/i.test(own))return false;
  if(/\breading\b/i.test(q)&&!/reading|阅读/i.test(templateTitle+' '+own))return false;
  const declaredPairs=Array.from(own.matchAll(/\b(en|zh|es|ja|ko|fr|de|hi|ru|tr|ar|pt)[-_](en|zh|es|ja|ko|fr|de|hi|ru|tr|ar|pt)\b/gi));
  if(declaredPairs.length&&requestedLanguages.some(code=>!declaredPairs.some(p=>p[1].toLowerCase()===code||p[2].toLowerCase()===code)))return false;
  const actual=words(own).map(stem);
  return subjects.every(s=>actual.includes(stem(s)));
 };
}
