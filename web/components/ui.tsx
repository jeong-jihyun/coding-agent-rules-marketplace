'use client';
import Link from 'next/link';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import type { Finding, Level } from '@/lib/core';
import { diff, hunks } from '@/lib/diff';
import { useAccount } from '@/lib/account';
import { nameOf, save, say, useStore } from '@/lib/store';
import { local } from '@/lib/sync';
import { Line, type LineIcon } from './icons';

export const LV: [Level, string, 'm' | 'l' | 'n'][] = [['must', '꼭 고치기', 'm'], ['look', '살펴보기', 'l'], ['note', '참고', 'n']];
export const cls = (l: Level) => LV.find(x => x[0] === l)![2];
export const by = (F: Finding[]) => LV.map(([l]) => F.filter(f => f.level === l).length);

export function Bar({ F, total = 0 }: { F: Finding[]; total?: number }) {
  const n = by(F), t = Math.max(total, F.length, 1);
  return <span className="bar" role="img" aria-label={`${LV.map(([, x], i) => `${x} ${n[i]}`).join(', ')}, 처리함 ${t - F.length}`}>{n.map((x, i) => x ? <i key={i} className={LV[i][2]} style={{ width: `${x / t * 100}%` }} /> : null)}</span>;
}
/* 종류별 색 점. 해당하는 것이 없으면 회색 */
export const Dot = ({ c, n }: { c: string; n: number }) => <i className={`dot ${n ? c : 'z'}`} />;
/* 찾은 문제 수. 세 종류를 늘 같은 자리에 보여 준다 */
export const Dots = ({ F }: { F: Finding[] }) => { const n = by(F); return <small className="dots">{LV.map(([, t, c], i) => <span key={c}><Dot c={c} n={n[i]} />{t} {n[i]}</span>)}</small>; };
/* 미리 줄여 둔 webp라 next/image 변환(무료 한도)을 쓰지 않는다 */
export const Pic = ({ k, eager }: { k: string; eager?: boolean }) => <img src={`/img/rk-${k}.webp`} alt="" width={1000} height={750} loading={eager ? 'eager' : 'lazy'} />;
export const NumPic = ({ k, children }: { k: string; children: ReactNode }) => <div className="num np"><Pic k={k} eager /><div>{children}</div></div>;
export const Top = ({ title, left, right }: { title: string; left?: ReactNode; right?: ReactNode }) => <div className="top3">{left ?? <span />}<h1>{title}</h1>{right ?? <span />}</div>;
export const IconLink = ({ i, label, href }: { i: LineIcon; label: string; href: string }) => <Link className="icb" aria-label={label} href={href}><Line i={i} /></Link>;

export function download(data: BlobPart, name: string, type: string) {
  const u = URL.createObjectURL(new Blob([data], { type })), a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); say(`${name}를 내려받았습니다`);
}

/* 두 글에서 달라진 줄 */
export function Diff({ from, to, same, label }: { from: string; to: string; same: string; label: string }) {
  const R = useMemo(() => diff(from, to), [from, to]), H = hunks(R), n = (k: string) => R.filter(r => r.k === k).length;
  return <><div className="ro"><h2>달라진 줄</h2><small>지운 줄 {n('-')} · 넣은 줄 {n('+')}</small></div>
    {H.length ? <div className="doc df" tabIndex={0} role="region" aria-label={label}>{H.map((r, i) => r ? <div key={i} className={`ln ${r.k === '-' ? 'del' : r.k === '+' ? 'add' : ''}`}><i>{r.a}</i><b aria-label={r.k === '-' ? '지움' : r.k === '+' ? '넣음' : undefined}>{r.k}</b><span>{r.t || ' '}</span></div> : <div key={i} className="gap" aria-hidden="true">⋯</div>)}</div> : <p className="at">{same}</p>}</>;
}
/* 파일 고르기. 1MB보다 작은 글 파일만 받는다 */
export function useFile(done: (t: string, name: string) => void) {
  const ref = useRef<HTMLInputElement>(null);
  const input = <input ref={ref} type="file" accept=".md,.mdc,.txt,text/plain,text/markdown" hidden onChange={async e => {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    if (f.size > 1_000_000) return say('1MB보다 작은 글 파일을 골라 주세요');
    const t = await f.text(); if (t.includes('\u0000')) return say('글 파일이 아니에요. .md나 .txt를 골라 주세요');
    if (!t.trim()) return say('빈 파일이에요'); done(t, f.name);
  }} />;
  return { input, pick: () => ref.current?.click() };
}

/* 저장 버튼과 이름을 묻는 창 */
export function SaveButton() {
  const s = useStore(), a = useAccount(), dlg = useRef<HTMLDialogElement>(null), [name, setName] = useState(''), doc = s.docs.find(d => d.id === s.docId);
  return <><button className="tx" onClick={() => { if (!s.text.trim()) return say('저장할 글이 없어요'); setName(nameOf(s)); dlg.current?.showModal(); }}>저장</button>
    <dialog ref={dlg} aria-labelledby="sv"><form method="dialog" className="stack" onSubmit={() => save(name.trim() || '새 규칙')}><h2 id="sv">{s.kind === 'skill' ? '스킬 저장' : '규칙 저장'}</h2><label>이름<input type="text" maxLength={40} value={name} onChange={e => setName(e.target.value)} style={{ marginTop: 6 }} /></label><small>{a.step === 'in' ? local(s.text) ? '비밀 값이 있어 이 기기에만 저장됩니다. 지우고 다시 저장하면 계정에도 올라갑니다.' : '이 기기와 내 계정에 저장됩니다.' : '이 기기의 이 브라우저에 저장됩니다.'}{doc && !doc.sample && ' 이전 내용은 저장 기록에 남습니다.'}</small><button className="btn pri">저장하기</button><button type="button" className="btn txt" onClick={() => dlg.current?.close()}>닫기</button></form></dialog></>;
}
