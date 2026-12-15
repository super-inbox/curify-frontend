import {describe,it,expect,vi} from 'vitest';
import {searchProviderFailure} from '../searchProviderFailure';
describe('provider error classification',()=>{
  it.each([
    [{code:'credit_balance_exhausted'},'provider_quota_exhausted'],
    [{type:'insufficient_quota'},'provider_quota_exhausted'],
    [{status:429},'provider_rate_limited'],
    [{status:401},'provider_auth_failed'],
    [{name:'APIConnectionTimeoutError'},'provider_timeout'],
    [new Error('reference_capacity'),'reference_capacity'],
    [new Error('private payload'),'retrieval_failed'],
  ])('returns a bounded reason', (error,expected)=>{
    expect(searchProviderFailure(error,'retrieval_failed')).toBe(expected);
  });
  it('does not swallow permanent intent API failure or proceed to query embeddings',async()=>{
    vi.resetModules();
    vi.stubEnv('OPENAI_API_KEY','test-only');
    const quota={status:429,code:'credit_balance_exhausted'};
    const create=vi.fn().mockRejectedValue(quota);
    const embeddings=vi.fn();
    vi.doMock('openai',()=>({default:class {chat={completions:{create}};embeddings={create:embeddings};}}));
    try {
      const {retrieveTemplateCandidatesForQuery}=await import('../searchTemplateRetrieval');
      await expect(retrieveTemplateCandidatesForQuery('哑铃',{strict:true})).rejects.toBe(quota);
      expect(create).toHaveBeenCalledTimes(1);
      expect(embeddings).not.toHaveBeenCalled();
    } finally {vi.doUnmock('openai');vi.unstubAllEnvs();}
  });
});
