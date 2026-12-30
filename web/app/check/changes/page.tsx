import type { Metadata } from 'next';
import { ChangesView } from './view';
export const metadata: Metadata = { title: '고친 내용' };
export default function Page() { return <main><ChangesView /></main>; }
