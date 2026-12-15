// @vitest-environment jsdom
import {it,expect,vi,afterEach} from 'vitest';
import {downloadGeneratedFile} from '../downloadGeneratedFile';
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();vi.useRealTimers()});
it('saves a signed cross-origin image using a local blob with no navigation',async()=>{
 vi.useFakeTimers();let saved!:HTMLAnchorElement;const click=vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(function(this:HTMLAnchorElement){saved=this;});
 const create=vi.fn(()=>"blob:local-file"),revoke=vi.fn();URL.createObjectURL=create;URL.revokeObjectURL=revoke;
 vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,blob:async()=>new Blob(['image'],{type:'image/jpeg'})})));
 await downloadGeneratedFile('https://storage.googleapis.com/curify-static/images/nano_insp/card.jpg?signature=secret');
 expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/api/generated-image-download?url='),{mode:'cors'});expect(click).toHaveBeenCalledOnce();const a=saved;expect(a.href).toBe('blob:local-file');expect(a.download).toBe('card.jpg');expect(document.body.contains(a)).toBe(false);
 expect(revoke).not.toHaveBeenCalled();await vi.runAllTimersAsync();expect(revoke).toHaveBeenCalledWith('blob:local-file');
});
it('does not trigger a download when fetching the file fails',async()=>{
 const click=vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{});
 vi.stubGlobal('fetch',vi.fn(async()=>({ok:false})));
 await expect(downloadGeneratedFile('https://storage.googleapis.com/curify-static/images/nano_insp/card.jpg')).rejects.toThrow('download_failed');expect(click).not.toHaveBeenCalled();
});
