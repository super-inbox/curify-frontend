import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import Cards from '../../(public)/HomeCreationTasks';
const track = vi.hoisted(() => vi.fn());
vi.mock('next-intl', () => ({ useLocale: () => 'en' }));
vi.mock('@/services/useTracking', () => ({ useTracking: () => ({ trackAction: track }) }));
vi.mock('@/i18n/navigation', () => ({ Link: ({ href, locale, ...rest }: any) => <a href={typeof href === 'string' ? href : href.pathname + '?' + new URLSearchParams(href.query).toString()} {...rest} /> }));
vi.mock('@/app/[locale]/_components/CdnImage', () => ({ default: () => null }));
afterEach(() => { cleanup(); track.mockClear(); });
it('reuses six self-serve destinations and adds separate contextual lead links on Business', () => {
  render(<Cards surface="business" />); const links = screen.getAllByRole('link');
  expect(links).toHaveLength(12); expect(links.filter(a => a.getAttribute('href')?.startsWith('/tools/'))).toHaveLength(6);
  const inquiry = screen.getAllByText('Bulk production / discuss a project →')[0];
  expect(inquiry.getAttribute('href')).toContain('task_id=asl'); fireEvent.click(inquiry);
  expect(track).toHaveBeenCalledWith({ contentId: 'business-task:asl:inquiry', contentType: 'menu_link' }, 'click');
});
it('preserves home click IDs and does not add consultation links to home', () => {
  render(<Cards />); expect(screen.getAllByRole('link')).toHaveLength(6);
  expect(screen.getAllByRole('link')[0].getAttribute('href')).toContain('/tools/asl-video-translator');
  fireEvent.click(screen.getByText('Translate an ASL video'));
  expect(track).toHaveBeenCalledWith({ contentId: 'home-task:asl:asl-captioned', contentType: 'tool_card' }, 'click');
});

it('plays the ASL demo independently from the task link without cropping the signer',()=>{
 render(<Cards />);
 const video=screen.getByLabelText('Sign in Motion ASL translation demo');
 expect(video.tagName).toBe('VIDEO');expect(video.closest('a')).toBeNull();
 expect(video.getAttribute('preload')).toBe('none');expect(video.hasAttribute('autoplay')).toBe(false);
 expect(video.className).toContain('object-contain');expect(video.querySelector('source')?.getAttribute('src')).toBe('/task-examples/sign-in-motion.mp4');
 fireEvent.play(video);expect(track).toHaveBeenCalledWith({contentId:'home-task:asl:demo-play',contentType:'tool_card'},'click');
});
