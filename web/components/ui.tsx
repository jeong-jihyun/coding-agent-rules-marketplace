'use client';
import Link from 'next/link';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import type { Finding, Level } from '@/lib/core';
import { diff, hunks } from '@/lib/diff';
import { useAccount } from '@/lib/account';
import { addFiles, MAX_MEMO, nameOf, save, say, useStore } from '@/lib/store';
import { readFiles, type Up } from '@/lib/upload';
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
/* 파일 올리기. 폰에서 .md나 .mdc가 흐리게 나와 못 고르는 일이 없게 종류를 막지 않고, 고른 뒤에 확인한다.
   한 개면 one으로 넘기고, 여러 개나 zip이면 내 규칙에 바로 저장한다 */
export function useFiles(one: (u: Up) => void, saved: (ids: string[]) => void) {
  const ref = useRef<HTMLInputElement>(null), dlg = useRef<HTMLDialogElement>(null), [got, setGot] = useState<{ ok: Up[]; bad: number }>({ ok: [], bad: 0 }), n = got.ok.filter(u => u.on !== false).length;
  const keep = (ok: Up[], bad: number) => { const ids = addFiles(ok, bad); if (ids.length) saved(ids); };
  const take = async (list: FileList | null) => { const files = [...list ?? []]; if (!files.length) return; const { ok, bad } = await readFiles(files); if (ok.some(u => u.zip)) { setGot({ ok, bad: bad.length }); dlg.current?.showModal(); return; } if (ok.length === 1 && !bad.length) return one(ok[0]); keep(ok, bad.length); };
  const input = <><input ref={ref} type="file" multiple hidden aria-label="파일 올리기" onChange={e => { const x = e.target; void take(x.files).then(() => { x.value = ''; }); }} />
    <dialog ref={dlg} className="fa zip" aria-labelledby="up"><form method="dialog" onSubmit={() => keep(got.ok.filter(u => u.on !== false), got.bad)}><h2 id="up">압축파일에서 {got.ok.length}개를 찾았어요</h2><p>내 규칙에 넣을 파일을 고르세요.</p><button type="button" className="tx" onClick={() => setGot({ ...got, ok: got.ok.map(u => ({ ...u, on: n < got.ok.length })) })}>{n < got.ok.length ? '모두 고르기' : '모두 빼기'}</button>
      <div className="fl">{got.ok.map((u, i) => <label key={i}><input type="checkbox" checked={u.on !== false} onChange={e => setGot({ ...got, ok: got.ok.map((x, j) => j === i ? { ...x, on: e.target.checked } : x) })} /><span><b>{u.name.split('/').pop()}</b><small className="path">{u.name.includes('/') ? u.name.slice(0, u.name.lastIndexOf('/')) : ''}</small></span></label>)}</div>
      <button className="btn pri" disabled={!n}>{n}개 저장하기</button><button type="button" className="btn txt" onClick={() => dlg.current?.close()}>닫기</button></form></dialog></>;
  return { input, take, pick: () => ref.current?.click() };
}
/* 복사해 둔 글을 가져온다. 브라우저가 막으면 직접 붙여넣는 방법을 알려 준다 */
export async function clip(): Promise<string> { try { const t = await navigator.clipboard.readText(); if (!t.trim()) say('복사해 둔 글이 없어요'); return t.trim() ? t : ''; } catch { say('브라우저가 막았어요. 글 칸을 길게 눌러(PC는 Ctrl+V) 붙여넣으세요'); return ''; } }

/* 저장 버튼과 이름을 묻는 창 */
export function SaveButton() {
  const s = useStore(), a = useAccount(), dlg = useRef<HTMLDialogElement>(null), [name, setName] = useState(''), [memo, setMemo] = useState(''), doc = s.docs.find(d => d.id === s.docId);
  return <><button className="tx" onClick={() => { if (!s.text.trim()) return say('저장할 글이 없어요'); setName(nameOf(s)); setMemo(doc && !doc.sample && doc.v[0].t === s.text ? doc.v[0].m ?? '' : ''); dlg.current?.showModal(); }}>저장</button>
    <dialog ref={dlg} aria-labelledby="sv"><form method="dialog" className="stack" onSubmit={() => save(name.trim() || '새 규칙', memo)}><h2 id="sv">{s.kind === 'skill' ? '스킬 저장' : '규칙 저장'}</h2><label>이름<input type="text" maxLength={40} value={name} onChange={e => setName(e.target.value)} style={{ marginTop: 6 }} /></label><label>메모 (선택)<input type="text" maxLength={MAX_MEMO} value={memo} placeholder="예: 테스트 명령 추가" onChange={e => setMemo(e.target.value)} /></label><small>{a.step === 'in' ? local(s.text) || local(memo) ? '비밀 값이 있어 이 기기에만 저장됩니다. 지우고 다시 저장하면 계정에도 올라갑니다.' : '이 기기와 내 계정에 저장됩니다.' : '이 기기의 이 브라우저에 저장됩니다.'}{doc && !doc.sample && ' 이전 내용은 저장 기록에 남습니다.'}</small><button className="btn pri">저장하기</button><button type="button" className="btn txt" onClick={() => dlg.current?.close()}>닫기</button></form></dialog></>;
}
