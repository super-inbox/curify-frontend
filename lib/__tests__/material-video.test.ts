import {beforeEach,expect,it,vi} from 'vitest';
import {readVideoMaterial} from '../material-video';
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
it('tracks material project results independently of example presets and deduplicates',()=>{
 localStorage.setItem('curifyUser',JSON.stringify({user_id:7}));
 sessionStorage.setItem('material-project:7:p',JSON.stringify({task:'asl',stages:[]}));
 trackTaskProject('p','success');trackTaskProject('p','success');trackTaskProject('p','download');
 expect(trackEvent.mock.calls.map(c=>c[0].contentId)).toEqual(['material-video:success:asl','material-video:download:asl']);
 localStorage.setItem('curifyUser',JSON.stringify({user_id:8}));trackTaskProject('p','success');expect(trackEvent).toHaveBeenCalledTimes(2);
});

it('accepts backend private storage keys without treating them as playable URLs',()=>{
 const d={owner:1,videoId:'v',url:'videos/1/v/source.mp4',seconds:9,task:'asl',createdAt:100};
 expect(readVideoMaterial(JSON.stringify(d),1,101)).toEqual(d);
 for(const url of ['javascript:alert(1)','//evil.test/video','videos/../private']) expect(readVideoMaterial(JSON.stringify({...d,url}),1,101)).toBeNull();
});
