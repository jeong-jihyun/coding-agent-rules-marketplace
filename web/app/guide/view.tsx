'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Line, Tile } from '@/components/icons';
import { cls, Top } from '@/components/ui';
import { RULES, type RuleId } from '@/lib/core';
import { EXAMPLES, FAQ, HOW } from '@/lib/guide';

export function GuideView() {
  const go = useRouter();
  /* 점검 결과에서 ‘좋은 예 보기’로 오면 그 기준을 펼친다 */
  useEffect(() => {
    const show = () => { const d = document.getElementById(location.hash.slice(1)); if (d instanceof HTMLDetailsElement) { d.open = true; d.scrollIntoView({ block: 'start' }); } };
    show(); addEventListener('hashchange', show); return () => removeEventListener('hashchange', show);
  }, []);
  return <><Top title="사용 방법" left={<button className="icb" aria-label="뒤로" onClick={() => { if (history.length > 1) go.back(); else go.push('/settings'); }}><Line i="back" /></button>} /><div className="cols"><div className="stack">
    <section className="card"><h2>이렇게 씁니다</h2>{HOW.map(([t, steps, [href, go]], i) => <details key={t} open={!i}><summary><span>{t}</span><Line i="down" /></summary><div><ol className="how">{steps.map(x => <li key={x}>{x}</li>)}</ol><Link className="btn sm" href={href}>{go}</Link></div></details>)}</section>
    <section className="card"><h2>자주 묻는 것</h2>{FAQ.map(([q, a]) => <details key={q}><summary><span>{q}</span><Line i="down" /></summary><div><p>{a}</p></div></details>)}</section></div>
    <section className="card"><h2>기준마다 나쁜 예와 좋은 예</h2>{(Object.keys(RULES) as RuleId[]).map(k => { const x = EXAMPLES[k]; return <details key={k} id={k}><summary><Tile i={k} c={cls(RULES[k][1])} /><span>{RULES[k][0]}</span><Line i="down" /></summary><div><div className="ex x"><small>나쁜 예</small>{x.bad}</div><div className="ex o"><small>좋은 예</small>{x.good}</div><p>{x.tip}</p></div></details>; })}</section></div></>;
}
