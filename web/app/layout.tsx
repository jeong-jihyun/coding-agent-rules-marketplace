import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import '@fontsource-variable/dm-sans';
import './globals.css';
import { Shell } from '@/components/shell';

const description = 'CLAUDE.md, AGENTS.md 같은 AI 코딩 규칙에서 겹치거나 어긋난 지시를 찾아 고치고, 도구에 맞는 파일로 바꿉니다.';
export const metadata: Metadata = {
  metadataBase: new URL('https://rule-keeper.vercel.app'),
  title: { default: 'Rule Keeper', template: '%s | Rule Keeper' }, description,
  openGraph: { title: 'Rule Keeper', description, images: [{ url: '/img/og.jpg', width: 1200, height: 630, alt: '밝은 책상 위 노트북과 규칙 문서' }], siteName: 'Rule Keeper', locale: 'ko_KR', type: 'website' }, twitter: { card: 'summary_large_image' },
  appleWebApp: { title: 'Rule Keeper', statusBarStyle: 'default' },
};
export const viewport: Viewport = { themeColor: '#ffffff', viewportFit: 'cover' };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="ko"><body><Shell>{children}</Shell></body></html>;
}
