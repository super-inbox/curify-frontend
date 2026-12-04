import {beforeEach,expect,it,vi} from 'vitest';
import {readVideoMaterial,suggestVideoTask} from '../material-video';
import {trackTaskProject} from '@/services/taskTracking';
const {trackEvent}=vi.hoisted(()=>({trackEvent:vi.fn()}));
vi.mock('@/services/useTracking',()=>({trackEvent}));
beforeEach(()=>{sessionStorage.clear();localStorage.clear();trackEvent.mockClear();});
it('scopes drafts to owner and expiry and rejects malformed input',()=>{
 const d={owner:1,videoId:'v',url:'https://test.invalid/v',seconds:9,task:'asl',createdAt:100};
 expect(readVideoMaterial(JSON.stringify(d),1,101)).toEqual(d);
 expect(readVideoMaterial(JSON.stringify(d),2,101)).toBeNull();
 expect(readVideoMaterial(JSON.stringify(d),1,3600101)).toBeNull();
 expect(readVideoMaterial('{',1)).toBeNull();
 expect(readVideoMaterial(JSON.stringify({...d,seconds:0}),1,101)).toBeNull();
});
it('suggests signing before generic subtitle translation and leaves unknown tasks unselected',()=>{
 expect(suggestVideoTask('ASL to English subtitles')).toBe('asl');
 expect(suggestVideoTask('手语字幕')).toBe('asl');
 expect(suggestVideoTask('add subtitles')).toBe('subtitles');
 expect(suggestVideoTask('配音')).toBe('dubbing');
 expect(suggestVideoTask('make a movie')).toBeNull();
});
it('tracks material project results independently of example presets and deduplicates',()=>{
 localStorage.setItem('curifyUser',JSON.stringify({user_id:7}));
 sessionStorage.setItem('material-project:7:p',JSON.stringify({task:'asl',stages:[]}));
 trackTaskProject('p','success');trackTaskProject('p','success');trackTaskProject('p','download');
 expect(trackEvent.mock.calls.map(c=>c[0].contentId)).toEqual(['material-video:success:asl','material-video:download:asl']);
 localStorage.setItem('curifyUser',JSON.stringify({user_id:8}));trackTaskProject('p','success');expect(trackEvent).toHaveBeenCalledTimes(2);
});
