import type { Metadata } from 'next';
import { VersionView } from './view';
export const metadata: Metadata = { title: '저장 기록' };
export default async function Page({ params }: { params: Promise<{ id: string; at: string }> }) { const p = await params; return <main><VersionView id={p.id} at={p.at} /></main>; }
