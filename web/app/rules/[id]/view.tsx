'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bar, IconLink, Pic, Top } from '@/components/ui';
import { check } from '@/lib/core';
import { change, day, open, useStore } from '@/lib/store';

export function RuleView({ id }: { id: string }) {
  const s = useStore(), go = useRouter(), d = s.docs.find(x => x.id === id), back = <IconLink i="back" label="내 규칙으로" href="/" />;
  if (!d) return <><Top title="저장한 규칙" left={back} /><div className="card empty"><Pic k="empty" eager /><h2>규칙을 찾을 수 없어요</h2><p>지웠거나 다른 기기에 저장한 규칙입니다.</p><Link className="btn pri" href="/">내 규칙 보기</Link></div></>;
  const n = d.v[0].t.split('\n').length, edit = (i: number, to = '/check') => { open(d.v[i].t, d.id); go.push(to); };
  return <><Top title={d.name} left={back} /><div className="cols"><div className="stack"><section className="card"><Gauge v={n} max={d.kind === 'skill' ? 500 : 200} /></section><button className="btn pri" onClick={() => edit(0)}>점검하고 고치기</button><button className="btn" onClick={() => edit(0, '/edit')}>편집하기</button>
    <button className="btn txt" onClick={() => { change(`“${d.name}”을 지웠습니다`, { docs: s.docs.filter(x => x !== d), docId: s.docId === d.id ? null : s.docId }); go.push('/'); }}>{d.kind === 'skill' ? '스킬' : '규칙'} 지우기</button></div>
    <section className="card"><h2>저장 기록</h2>{d.v.map((v, i) => { const F = check(v.t, s.off, d.kind); return <button key={i} className="mrow" onClick={() => edit(i)}><span className="ro"><b>{day(v.at)}{i ? '' : ' · 최신'}</b><b>{F.length ? `${F.length}가지` : '문제 없음'}</b></span><Bar F={F} /><small>{v.t.split('\n').length}줄</small></button>; })}</section></div></>;
}
function Gauge({ v, max }: { v: number; max: number }) {
  const len = Math.PI * 100, p = Math.min(v / max, 1), arc = 'M20 120a100 100 0 0 1 200 0';
  return <div className="gauge"><svg viewBox="0 0 240 132" role="img" aria-label={`${v}줄, 권장 ${max}줄 이하`}><path className="g0" d={arc} /><path className="g1" d={arc} strokeDasharray={`${Math.max(p * len, 1)} ${len}`} style={v > max ? { stroke: 'var(--or)' } : undefined} /></svg><div><b className="big">{v}</b><span>줄</span></div><p><span>0</span><span>권장 {max}줄 이하</span></p></div>;
}
