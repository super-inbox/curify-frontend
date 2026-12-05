import {cleanup,render,screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {Provider} from 'jotai';
import SearchBar from '../SearchBar';
const m=vi.hoisted(()=>({push:vi.fn(),refresh:vi.fn(),track:vi.fn()}));
vi.mock('next/navigation',()=>({useRouter:()=>({push:m.push,refresh:m.refresh}),usePathname:()=>'/'}));
vi.mock('next-intl',()=>({useTranslations:()=>Object.assign((key:string)=>key,{has:()=>false})}));
vi.mock('@/lib/useClientSearchParams',()=>({useClientSearchParams:()=>null}));
vi.mock('@/lib/searchPlanClient',()=>({prefetchSearchGenerationPlan:vi.fn()}));
vi.mock('@/services/useTracking',()=>({useTracking:()=>({track:m.track})}));
beforeEach(()=>vi.clearAllMocks());afterEach(cleanup);
it('submits typed text with Enter while the real material entry is mounted',async()=>{
 const user=userEvent.setup();render(<Provider><SearchBar locale="en"/></Provider>);
 const input=screen.getByRole('textbox');await user.click(input);await user.clear(input);await user.type(input,'violet comet illustration{Enter}');
 expect(m.push).toHaveBeenCalledWith('/search?q=violet%20comet%20illustration');expect(m.push).toHaveBeenCalledTimes(1);
});
it('submits the visible prefilled suggestion with Enter after the upload window is closed',async()=>{
 const user=userEvent.setup();render(<Provider><SearchBar locale="en"/></Provider>);
 await user.click(screen.getByLabelText('Add video material'));
 await user.click(screen.getByText('YouTube'));
 const url=screen.getByPlaceholderText('https://www.youtube.com/watch?v=…');expect(url.closest('form')).toBeNull();
 await user.click(screen.getByLabelText('Close'));
 const input=screen.getByRole('textbox') as HTMLInputElement;await user.click(input);const query=input.value || input.placeholder.replace(/^✨ /,'');
 expect(query).not.toBe('');await user.keyboard('{Enter}');expect(m.push).toHaveBeenCalledTimes(1);
 expect(m.track).toHaveBeenCalledWith(expect.objectContaining({actionType:'search',contentId:query.toLowerCase()}));
});
