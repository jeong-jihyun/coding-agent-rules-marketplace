'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { startAccount, watch } from '@/lib/account';
import { undo, useToast } from '@/lib/store';
import { Line, type LineIcon } from './icons';

const TABS: [string, LineIcon, string][] = [['/', 'drawer', '내 규칙'], ['/check', 'check', '점검'], ['/convert', 'convert', '변환'], ['/settings', 'setup', '설정']];

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname(), toast = useToast();
  useEffect(() => { void startAccount(); return watch(); }, []);
  const on = (h: string) => h === '/' ? path === '/' || path.startsWith('/rules') : path.startsWith(h) || (h === '/check' && path === '/edit') || (h === '/settings' && (path === '/login' || path === '/privacy' || path === '/guide'));
  return <>
    <header className="site" data-home={path === '/'}><Link className="brand" href="/"><span className="mark"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7.500 2.800v5.400c0 4.600-3 8-7.500 9.800-4.500-1.800-7.500-5.200-7.500-9.800V5.800z" /><path d="M8.500 11.800l2.500 2.500 4.500-4.800" /></svg></span>Rule Keeper</Link></header>
    <nav id="nav" aria-label="주 메뉴">{TABS.map(([h, i, t]) => <Link key={h} href={h} aria-current={on(h) ? 'page' : undefined}><Line i={i} />{t}</Link>)}</nav>
    {children}
    <div id="toast" className={toast ? 'on' : ''} role="status">{toast && <><span style={toast.back ? undefined : { paddingRight: 10 }}>{toast.msg}</span>{toast.back && <button onClick={undo}>되돌리기</button>}</>}</div>
  </>;
}
