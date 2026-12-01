import {it,expect,vi} from 'vitest';
import {createAsyncResultCache} from '../asyncResultCache';
it('coalesces requests, isolates returned values, and reuses successful results',async()=>{
 const cached=createAsyncResultCache<{n:number}>(1000,2);
 const load=vi.fn(async()=>({n:1}));
 const [a,b]=await Promise.all([cached('a',load),cached('a',load)]);
 a.n=9;expect(b.n).toBe(1);expect((await cached('a',load)).n).toBe(1);expect(load).toHaveBeenCalledTimes(1);
});
it('does not retain failures or unavailable results',async()=>{
 const cached=createAsyncResultCache<string>(1000,2);
 await expect(cached('a',async()=>{throw Error('offline')})).rejects.toThrow('offline');
 const load=vi.fn(async()=> 'unavailable');
 await cached('a',load,v=>v!=='unavailable');await cached('a',load,v=>v!=='unavailable');expect(load).toHaveBeenCalledTimes(2);
});
it('expires and bounds stored entries',async()=>{
 vi.useFakeTimers();try{
 const cached=createAsyncResultCache<number>(100,1), load=vi.fn(async()=>1);
 await cached('a',load);await cached('b',load);await cached('a',load);expect(load).toHaveBeenCalledTimes(3);
 vi.advanceTimersByTime(101);await cached('a',load);expect(load).toHaveBeenCalledTimes(4);
 }finally{vi.useRealTimers()}
});
