import {expect,it} from 'vitest';
import {readVideoUploadResponse,videoUploadErrorCode} from '@/services/video';
it('rejects an HTTP-200 error envelope and distinguishes validation from network failure',()=>{
 try {readVideoUploadResponse({status_code:400,data:null});throw Error('missing rejection');} catch(e){expect(videoUploadErrorCode(e)).toBe('format');}
 expect(()=>readVideoUploadResponse({data:null})).toThrow('invalid-response');
 expect(videoUploadErrorCode(new TypeError('Failed to fetch'))).toBe('network');
 expect(readVideoUploadResponse({status_code:200,data:{video_id:'v',blob_url:'v/file.mp4',stored_filename:'file.mp4'}}).video_id).toBe('v');
});
