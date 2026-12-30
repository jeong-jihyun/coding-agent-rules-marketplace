import type { Metadata } from 'next';
import { RuleView } from './view';
export const metadata: Metadata = { title: '저장한 규칙' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <main><RuleView id={(await params).id} /></main>; }
