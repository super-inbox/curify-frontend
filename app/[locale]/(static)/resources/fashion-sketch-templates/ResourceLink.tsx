'use client';

import type { ReactNode } from 'react';
import { useClickTracking } from '@/services/useTracking';

/** Records a link click, not a completed download or a successful generation. */
export default function ResourceLink({ href, id, download, children, className }: { href: string; id: string; download?: boolean; children: ReactNode; className?: string }) {
  const track = useClickTracking(`fashion-sketch-resource:${id}`, 'menu_link', 'list');
  return <a href={href} download={download} onClick={track} className={className}>{children}</a>;
}
