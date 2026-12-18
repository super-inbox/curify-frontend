import {describe,it,expect} from 'vitest';
import {assignVideoTask,videoTaskPercent} from '../video-task-experiment';
describe('account-only video task UI experiment',()=>{
 it('ships public entry changes without anonymous randomization',()=>{
  expect(assignVideoTask(null)).toMatchObject({variant:'treatment',eligible:false,bucket:null,forced:false});
  expect(assignVideoTask(undefined)).toEqual(assignVideoTask(null));
 });
 it('forces account 155 and uses the same assignment for string/numeric IDs',()=>{
  expect(assignVideoTask(155)).toMatchObject({variant:'treatment',eligible:true,forced:true,percent:75});
  expect(assignVideoTask('155')).toEqual(assignVideoTask(155));
 });
 it('is stable and assigns approximately 75 percent of ordinary accounts',()=>{
  let treatment=0;
  for(let id=1000;id<21000;id++){
   const a=assignVideoTask(id);expect(a).toEqual(assignVideoTask(String(id)));
   if(a.variant==='treatment')treatment++;
   if(assignVideoTask(id,10).variant==='treatment')expect(a.variant).toBe('treatment');
  }
  expect(treatment/20000).toBeGreaterThan(.73);expect(treatment/20000).toBeLessThan(.77);
 });
 it('supports turning the logged-in experiment off, including the forced account',()=>{
  expect(assignVideoTask(155,0).variant).toBe('control');
  expect(assignVideoTask(999,0).variant).toBe('control');
  expect(assignVideoTask(null,0).variant).toBe('treatment');
  expect(videoTaskPercent('invalid')).toBe(75);expect(videoTaskPercent('-5')).toBe(75);
  expect(videoTaskPercent('0')).toBe(0);expect(videoTaskPercent('100')).toBe(100);
 });
});
