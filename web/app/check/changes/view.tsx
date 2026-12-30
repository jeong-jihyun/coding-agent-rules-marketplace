'use client';
import Link from 'next/link';
import { useMemo } from 'react';
import { IconLink, Pic, SaveButton, Top } from '@/components/ui';
import { check } from '@/lib/core';
import { diff, hunks } from '@/lib/diff';
import { change, clear, rewind, useStore } from '@/lib/store';

const time = (at: string) => new Date(at).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
export function ChangesView() {
  const s = useStore(), R = useMemo(() => diff(s.base, s.text), [s.base, s.text]), H = hunks(R), minus = R.filter(r => r.k === '-').length, plus = R.filter(r => r.k === '+').length;
  const kept = useMemo(() => s.skip.length ? check(s.text, s.off, s.kind).filter(f => s.skip.includes(f.key)) : [], [s.text, s.off, s.kind, s.skip]);
  const leak = useMemo(() => { const has = (t: string) => check(t, {}, s.kind).some(f => f.id === 'secret'); return !has(s.text) && [s.base, ...s.hist.map(h => h.text)].some(has); }, [s.base, s.text, s.hist, s.kind]);
  const back = <IconLink i="back" label="점검 결과로" href="/check" />;
  if (!s.hist.length && !H.length) return <><Top title="고친 내용" left={back} /><div className="card empty"><Pic k="empty" eager /><h2>아직 고친 것이 없어요</h2><p>점검 결과에서 고치면 여기에 남습니다.</p><Link className="btn pri" href="/check">점검 결과 보기</Link></div></>;
  return <><Top title="고친 내용" left={back} right={<SaveButton />} /><div className="cols chg">
    <section className="card"><div className="ro"><h2>달라진 줄</h2><small>지운 줄 {minus} · 넣은 줄 {plus}</small></div>
      {H.length ? <div className="doc df" tabIndex={0} role="region" aria-label="처음 글과 달라진 줄">{H.map((r, i) => r ? <div key={i} className={`ln ${r.k === '-' ? 'del' : r.k === '+' ? 'add' : ''}`}><i>{r.a}</i><b aria-label={r.k === '-' ? '지움' : r.k === '+' ? '넣음' : undefined}>{r.k}</b><span>{r.t || ' '}</span></div> : <div key={i} className="gap" aria-hidden="true">⋯</div>)}</div> : <p className="at">처음 글과 같습니다.</p>}</section>
    <div className="stack"><section className="card"><h2>고친 기록</h2>{s.hist.length ? <><ol className="hs">{s.hist.map((h, i) => <li key={h.at + i}><span><b>{h.msg}</b><small>{time(h.at)}</small></span><button className="btn sm" aria-label={`${h.msg}, 이 전으로 되돌리기`} onClick={() => rewind(i)}>이 전으로</button></li>).reverse()}</ol>
      <p className="at">누르면 그 뒤에 고친 것도 함께 되돌아갑니다.</p>{leak && <p className="at note">지운 비밀 값이 이 기록에 남아 있어요. 이 기기에만 있고, 기록을 비우면 사라집니다.<button className="tx" onClick={clear}>기록 비우기</button></p>}<button className="btn txt" onClick={() => change('처음 글로 되돌렸습니다', { text: s.base, skip: [], hist: [] })}>처음 글로 되돌리기</button></> : <p className="at">남은 기록이 없습니다.</p>}</section>
      {kept.length > 0 && <section className="card"><h2>그대로 둔 것</h2><ul className="hs">{kept.map(f => <li key={f.key}><span><b>{f.title}</b><small>{f.lines.length ? f.lines.map(i => i + 1).join(', ') + '번 줄' : '글 전체'}</small></span><button className="btn sm" onClick={() => change('다시 확인할 것에 넣었습니다', { skip: s.skip.filter(k => k !== f.key) })}>다시 보기</button></li>)}</ul></section>}</div></div></>;
}
