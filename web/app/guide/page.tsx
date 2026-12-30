import type { Metadata } from 'next';
import { GuideView } from './view';
export const metadata: Metadata = { title: '사용 방법' };
export default function Page() { return <main><GuideView /></main>; }
