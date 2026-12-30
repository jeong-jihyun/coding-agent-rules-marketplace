import Link from 'next/link';
import { Pic, Top } from '@/components/ui';
export default function NotFound() { return <main><Top title="Rule Keeper" /><div className="card empty"><Pic k="empty" eager /><h2>없는 화면이에요</h2><p>주소를 다시 확인해 주세요.</p><Link className="btn pri" href="/">첫 화면으로</Link></div></main>; }
