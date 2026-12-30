import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Metadata } from 'next';
import { IconLink, Top } from '@/components/ui';
import { SAMPLE_DOCS } from '@/lib/sample';
export const metadata: Metadata = { title: '가져온 규칙의 허가' };
export default function Page() {
  const mit = readFileSync(join(process.cwd(), 'content/public/LICENSE'), 'utf8');
  return <main><Top title="가져온 규칙의 허가" left={<IconLink i="back" label="내 규칙으로" href="/" />} /><div className="nar stack"><section className="card stack"><h2>GitHub awesome-copilot</h2><p>기본 규칙 가운데 아래 {SAMPLE_DOCS.filter(d => d.src).length}개는 이 공개 저장소의 글입니다. 글 앞의 설정 부분만 떼고 옮겼고, 나머지 규칙은 직접 썼습니다.</p><ul className="how">{SAMPLE_DOCS.filter(d => d.src).map(d => <li key={d.id}><a className="u" href={d.src} target="_blank" rel="noreferrer">{d.name}</a></li>)}</ul><pre tabIndex={0}>{mit}</pre></section></div></main>;
}
