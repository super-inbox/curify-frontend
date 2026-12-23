import {it,expect} from 'vitest';
import {ownedExampleReference} from '../ownedExampleReference';
it('accepts owned example rasters only',()=>{
 expect(ownedExampleReference('/images/nano_insp/rose.jpg')).toBe('https://cdn.curify-ai.com/images/nano_insp/rose.jpg');
 for(const url of ['https://example.com/rose.jpg','https://cdn.curify-ai.com.evil.example/images/nano_insp/rose.jpg','https://cdn.curify-ai.com/images/nano_insp/../../secret.jpg','https://cdn.curify-ai.com/images/nano_insp/rose.svg','https://cdn.curify-ai.com/images/nano_insp/rose.jpg?secret=x','https://user:pass@cdn.curify-ai.com/images/nano_insp/rose.jpg'])expect(ownedExampleReference(url)).toBeNull();
});
