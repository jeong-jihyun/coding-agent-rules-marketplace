'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Dots, IconLink, Pic, Top } from '@/components/ui';
import { check, lineCount, MAX_LINES } from '@/lib/core';
import { useAccount } from '@/lib/account';
import { diff } from '@/lib/diff';
import { onlyHere } from '@/lib/sync';
import { change, copy, MAX_VERSIONS, open, rename, useStore, when } from '@/lib/store';

export function RuleView({ id }: { id: string }) {
  const s = useStore(), a = useAccount(), go = useRouter(), dlg = useRef<HTMLDialogElement>(null), [name, setName] = useState(''), d = s.docs.find(x => x.id === id), back = <IconLink i="back" label="내 규칙으로" href="/" />;
  if (!d) return <><Top title="저장한 규칙" left={back} /><div className="card empty"><Pic k="empty" eager /><h2>규칙을 찾을 수 없어요</h2><p>지웠거나 다른 기기에 저장한 규칙입니다.</p><Link className="btn pri" href="/">내 규칙 보기</Link></div></>;
  const n = lineCount(d.v[0].t), edit = (i: number, to = '/check') => { open(d.v[i].t, d.id); go.push(to); };
  const word = d.kind === 'skill' ? '스킬' : '규칙';
  return <><Top title={d.name} left={back} /><div className="cols"><div className="stack"><section className="card"><Gauge v={n} max={d.kind === 'skill' ? 500 : s.off.max ?? MAX_LINES} own={d.kind !== 'skill' && !!s.off.max} /></section><button className="btn pri" onClick={() => edit(0)}>점검하고 고치기</button><button className="btn" onClick={() => edit(0, '/convert')}>도구별 파일로 변환</button>
    <div className="two"><button className="btn" onClick={() => edit(0, '/edit')}>편집하기</button>{d.sample ? <button className="btn" onClick={() => go.push(`/rules/${copy(d)}`)}>내 규칙으로 저장</button> : <button className="btn" onClick={() => { setName(d.name); dlg.current?.showModal(); }}>이름 바꾸기</button>}</div>{!d.sample && <button className="btn" onClick={() => go.push(`/rules/${copy(d)}`)}>복제하기</button>}
    {d.src && <p><small>출처: <a className="u" href={d.src} target="_blank" rel="noreferrer">GitHub awesome-copilot</a> (MIT 허가). <Link className="u" href="/licenses">허가 내용 보기</Link></small></p>}
    <button className="btn txt" onClick={() => { change(`“${d.name}”을 지웠습니다`, { docs: s.docs.filter(x => x !== d), docId: s.docId === d.id ? null : s.docId }); go.push('/'); }}>{word} 지우기</button></div>
    {d.sample ? <section className="card stack"><h2>{word} 글</h2>{d.globs && <p><b>적용할 파일</b><small>{d.globs}</small></p>}<pre tabIndex={0} className="tall">{d.v[0].t}</pre></section> : <section className="card"><h2>저장 기록</h2>{a.step === 'in' && onlyHere([d]).length > 0 && <p className="note">비밀 값이 있는 글은 계정에 올리지 않고 이 기기에만 둡니다.</p>}{d.v.map((v, i) => { const F = check(v.t, s.off, d.kind); return <Link key={v.at + i} className="mrow" href={`/rules/${d.id}/${Date.parse(v.at) || 0}`}><span className="ro"><b>{when(v.at)}{i ? '' : ' · 최신'}</b><b>{F.length ? `${F.length}가지` : '문제 없음'}</b></span>{v.m && <span className="memo">{v.m}</span>}<Dots F={F} /><small>{lineCount(v.t)}줄{d.v[i + 1] && moved(d.v[i + 1].t, v.t)}</small></Link>; })}<p className="at"><small>누르면 달라진 줄을 보고 그때 글로 되돌릴 수 있습니다. 최근 {MAX_VERSIONS}개까지 남습니다.</small></p></section>}</div>
    <dialog ref={dlg} aria-labelledby="rn"><form method="dialog" className="stack" onSubmit={() => rename(d, name.trim())}><h2 id="rn">이름 바꾸기</h2><label>이름<input type="text" maxLength={40} value={name} onChange={e => setName(e.target.value)} /></label><button className="btn pri" disabled={!name.trim()}>바꾸기</button><button type="button" className="btn txt" onClick={() => dlg.current?.close()}>닫기</button></form></dialog></>;
}
const moved = (a: string, b: string) => { const R = diff(a, b), n = (k: string) => R.filter(r => r.k === k).length; return ` · 지운 줄 ${n('-')}, 넣은 줄 ${n('+')}`; };
function Gauge({ v, max, own }: { v: number; max: number; own: boolean }) {
  const len = Math.PI * 100, p = Math.min(v / max, 1), arc = 'M20 120a100 100 0 0 1 200 0';
  return <div className="gauge"><svg viewBox="0 0 240 132" role="img" aria-label={`${v}줄, ${own ? '내가 정한' : '권장'} ${max}줄 이하`}><path className="g0" d={arc} /><path className="g1" d={arc} strokeDasharray={`${Math.max(p * len, 1)} ${len}`} style={v > max ? { stroke: 'var(--or)' } : undefined} /></svg><div><b className="big">{v}</b><span>줄</span></div><p><span>0</span><span>{own ? '내가 정한' : '권장'} {max}줄 이하</span></p></div>;
}
