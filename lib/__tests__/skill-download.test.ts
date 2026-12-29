// @vitest-environment node
import {afterEach, expect, it, vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {POST} from '../../app/api/skill-download/route';

const request = (asset:string, token = 'Bearer test') => POST(new Request(
  'http://localhost/api/skill-download?asset='+encodeURIComponent(asset),
  {method:'POST', headers:{Authorization:token}}
));
afterEach(()=>{vi.unstubAllGlobals()});

it('rejects anonymous requests and arbitrary filenames before calling the profile service',async()=>{
  const profile=vi.fn();
  vi.stubGlobal('fetch',profile);
  expect((await request('travel-project','')).status).toBe(401);
  for(const key of ['../travel-route.zip','constructor','__proto__']) expect((await request(key)).status).toBe(404);
  expect(profile).not.toHaveBeenCalled();
});

it.each([[401,401],[403,401],[200,401],[500,503]])('fails closed for profile status %i without a user',async(status,expected)=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue(Response.json({data:{}},{status})));
  const res=await request('travel-project');
  expect(res.status).toBe(expected);
  expect(res.headers.has('content-disposition')).toBe(false);
});

it.each([['travel-project','travel-route.zip'],['travel-skill','travel-route/SKILL.md'],['publishing-skill','social-publishing/SKILL.md']])('returns only the requested file for %s',async(asset,file)=>{
  const profile=vi.fn().mockResolvedValue(Response.json({data:{user_id:'test'}}));
  vi.stubGlobal('fetch',profile);
  const res=await request(asset);
  expect(profile).toHaveBeenCalledWith(expect.stringMatching(/\/user\/profile$/),expect.objectContaining({headers:{Authorization:'Bearer test'},cache:'no-store',redirect:'error'}));
  expect(res.status).toBe(200);
  expect(res.headers.get('cache-control')).toBe('private, no-store');
  expect(res.headers.get('content-disposition')).toBe('attachment; filename="'+file.split('/').pop()+'"');
  expect(Buffer.from(await res.arrayBuffer()).equals(readFileSync('private/skills/'+file))).toBe(true);
});
