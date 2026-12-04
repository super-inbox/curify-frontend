import {it,expect} from 'vitest';
import {renderHook,act} from '@testing-library/react';
import {useTemplateParameterForm} from '../useTemplateParameterForm';
const defaults={topic:'Organic Rolled Oats'};
it('applies query params arriving after the default first render',()=>{
 const {result,rerender}=renderHook(({seed})=>useTemplateParameterForm('packaging',defaults,seed),{initialProps:{seed:{} as Record<string,string>}});
 expect(result.current.form.topic).toBe(defaults.topic);
 rerender({seed:{topic:'food packaging design'}});
 expect(result.current.form.topic).toBe('food packaging design');
});
it('does not overwrite edits or cleared fields when hydration or rerenders arrive',()=>{
 const {result,rerender}=renderHook(({seed})=>useTemplateParameterForm('packaging',defaults,seed),{initialProps:{seed:{} as Record<string,string>}});
 act(()=>result.current.changeField('topic',''));
 rerender({seed:{topic:'food packaging design'}});
 expect(result.current.form.topic).toBe('');
});
it('resets seeds across templates and preserves explicit override precedence',()=>{
 const {result,rerender}=renderHook(({id,seed,overrides})=>useTemplateParameterForm(id,defaults,seed,overrides),{initialProps:{id:'a',seed:{topic:'nuts'},overrides:{topic:'explicit brief'}}});
 expect(result.current.form.topic).toBe('explicit brief');
 act(()=>result.current.changeField('topic','edited'));
 rerender({id:'b',seed:{topic:'bikes'},overrides:{topic:'second brief'}});
 expect(result.current.form.topic).toBe('second brief');
});

it('does not replay an unchanged recovery override over a subsequent user edit',()=>{const overrides={topic:'recovered'};const {result,rerender}=renderHook(({seed})=>useTemplateParameterForm('a',defaults,seed,overrides),{initialProps:{seed:{} as Record<string,string>}});act(()=>result.current.changeField('topic','user edit'));rerender({seed:{topic:'late URL'}});expect(result.current.form.topic).toBe('user edit');});
