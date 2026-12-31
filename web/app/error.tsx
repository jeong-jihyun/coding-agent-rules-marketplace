'use client';
import Link from 'next/link';
import { download, Pic, Top } from '@/components/ui';
import { pack } from '@/lib/backup';
import { useStore } from '@/lib/store';
/* 화면을 그리다 멈췄을 때. 저장한 규칙은 이 기기에 남아 있으므로 먼저 받아 둘 수 있게 한다 */
export default function Failed({ reset }: { error: Error; reset: () => void }) {
  const { docs } = useStore(), mine = docs.some(d => !d.sample);
  return <main><Top title="Rule Keeper" /><div className="card empty"><Pic k="empty" eager /><h2>화면을 보여 주지 못했어요</h2><p>저장한 규칙은 이 기기에 그대로 있습니다.</p><button className="btn pri" onClick={reset}>다시 열기</button>{mine && <button className="btn" onClick={() => download(pack(docs), 'rule-keeper-backup.json', 'application/json')}>백업 파일 내려받기</button>}<Link className="btn" href="/">첫 화면으로</Link></div></main>;
}
