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
  openGraph: { title: 'Rule Keeper', description, images: ['/img/rk-cover.webp'], locale: 'ko_KR', type: 'website' },
};
export const viewport: Viewport = { themeColor: '#ffffff', viewportFit: 'cover' };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="ko"><body><Shell>{children}</Shell></body></html>;
}
