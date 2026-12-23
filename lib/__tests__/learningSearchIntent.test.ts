import {describe,it,expect} from 'vitest';
import {learningExampleGate,learningRetrievalQuery} from '../learningSearchIntent';
import {makeExampleSubjectGate} from '../exampleSubjectEvidence';
describe('explicit learning output and subject',()=>{
 it('requires a real learning artifact, not matching animal tags or aliases',()=>{
  const gate=makeExampleSubjectGate('kids english animals vocabulary cards');
  expect(gate({params:{topic_name:'Animal Actions'}},'Bilingual Vocabulary Cards')).toBe(true);
  expect(gate({params:{scene:'Cafe'},search_aliases:['kids english animal flashcards'],tags:['animal','vocabulary']},'MBTI Animal Personification')).toBe(false);
  expect(gate({params:{species_name:'Siberian Tiger'},search_aliases:['animal']},'Species Conservation Poster')).toBe(false);
  expect(gate({params:{topic_name:'Sports'},search_aliases:['animal vocabulary']},'Vocabulary Cards')).toBe(false);
  expect(gate({params:{topic_name:'Fruits'},search_aliases:['kids english fruit vocabulary']},'Vocabulary Cards')).toBe(false);
 });
 it('recovers an instructional typo without rewriting names or levels',()=>{
  expect(learningRetrievalQuery('reading leasons hsk 5')).toBe('reading lessons hsk 5');
  expect(learningRetrievalQuery('leasons portrait')).toBe('leasons portrait');
  expect(learningRetrievalQuery('lesion vocabulary')).toBe('lesion vocabulary');
  expect(learningRetrievalQuery('Wesson reading poster')).toBe('Wesson reading poster');
  const gate=makeExampleSubjectGate('reading leasons hsk');
  expect(gate({params:{title:'HSK1 A day at school'},search_aliases:['HSK 1 reading']},'HSK Reading Lesson Poster')).toBe(true);
  expect(makeExampleSubjectGate('reading leasons hsk9')({params:{title:'HSK1 A day at school'}},'HSK Reading Lesson Poster')).toBe(false);
  expect(makeExampleSubjectGate('reading leasons hsk 9')({params:{title:'HSK1 A day at school'}},'HSK Reading Lesson Poster')).toBe(false);
 });
 it('preserves explicitly requested languages when a sample declares a pair',()=>{
  const gate=learningExampleGate('English Spanish animal vocabulary cards');
  expect(gate('en-zh Animal Actions','Bilingual Vocabulary Cards')).toBe(false);
  expect(gate('en-es Animal Actions','Bilingual Vocabulary Cards')).toBe(true);
  expect(learningExampleGate('Japanese animal flashcards')('en-ja Animal Cards','Vocabulary Cards')).toBe(true);
 });
 it('keeps separate subjects in multi-output requests',()=>{
  const gate=makeExampleSubjectGate('cat flashcards and dog portraits');
  expect(gate({params:{subject:'cat'}},'Vocabulary Flashcards')).toBe(true);
  expect(gate({params:{subject:'dog'}},'Portrait Photography')).toBe(true);
  expect(gate({params:{subject:'bird'}},'Vocabulary Flashcards')).toBe(false);
 });
 it('does not impose learning intent on a bare subject',()=>{
  expect(learningExampleGate('vocabulary infographic')('Food','Vocabulary Infographic')).toBe(true);
  expect(learningExampleGate('animals')('Tiger','Species Conservation')).toBe(true);
  expect(learningRetrievalQuery('Warren Buffett portrait')).toBe('Warren Buffett portrait');
 });
});
