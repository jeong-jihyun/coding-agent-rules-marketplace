'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef, useState } from 'react';
import { auto, fixAll, fixes, RULES, type Finding } from '@/lib/core';
import { change, useStore, type State } from '@/lib/store';
import { Line, Tile } from './icons';
import { cls } from './ui';

/* 찾은 문제를 종류별로 묶어 보여 준다. 줄을 누르면 jump로 알려 준다 */
export function Lists({ F, jump }: { F: Finding[]; jump: (line: number) => void }) {
  const [sel, setSel] = useState<string | null>(null), active = sel === '' ? '' : F.some(f => f.key === sel) ? sel : F[0]?.key;
  return <>{[...new Set(F.map(f => f.id))].map(k => { const G = F.filter(f => f.id === k); return <section key={k} className="card"><div className="hd"><Tile i={k} c={cls(G[0].level)} /><h2>{RULES[k][0]}</h2><em>{G.length}곳</em></div>{G.map(f => <One key={f.key} f={f} on={f.key === active} toggle={() => setSel(f.key === active ? '' : f.key)} jump={jump} />)}</section>; })}</>;
}
function One({ f, on, toggle, jump }: { f: Finding; on: boolean; toggle: () => void; jump: (i: number) => void }) {
  const s = useStore(), path = usePathname(), [edit, setEdit] = useState<string | null>(null), L = s.text.split('\n');
  const pm = (s.text.match(/\b(pnpm|yarn|bun)\b/i)?.[0] ?? 'npm').toLowerCase();
  const apply = () => { change('문장을 바꿨습니다', { text: f.lines.length ? L.map((x, j) => j === f.lines[0] ? edit! : x).join('\n') : [...L, '', '## 확인 방법', edit!].join('\n') }); setEdit(null); };
  return <div className={`one ${on ? 'on' : ''}`}><button className="oh" aria-expanded={on} onClick={toggle}><b>{f.title}</b><Line i="down" /></button>{on && <>
    {f.lines.map(i => <button key={i} className="q" onClick={() => jump(i)}><small>{i + 1}번 줄</small>{L[i]?.trim()}</button>)}<p>{f.why}</p>
    {edit !== null ? <><textarea rows={3} aria-label="고칠 문장" autoFocus value={edit} onChange={e => setEdit(e.target.value)} /><div className="btns"><button className="btn sm pri" onClick={apply}>바꾸기</button><button className="btn sm" onClick={() => setEdit(null)}>취소</button></div></> : <div className="btns">
      {fixes(s.text, f).map(x => <button key={x.name} className="btn sm pri" onClick={() => change(x.msg, { text: x.text })}>{x.name}</button>)}
      {f.fix === 'edit' && <button className="btn sm pri" onClick={() => setEdit(L[f.lines[0]])}>문장 고치기</button>}
      {f.fix === 'append' && <button className="btn sm pri" onClick={() => setEdit(`- 작업을 마치면 \`${pm} run build\`로 확인한다.`)}>명령 적기</button>}
      {f.fix === 'open' && path !== '/edit' && <Link className="btn sm pri" href="/edit">편집기에서 고치기</Link>}
      <button className="btn sm" onClick={() => change('이번 점검에서는 그대로 둡니다', { skip: [...s.skip, f.key] })}>그대로 두기</button><Link className="tx" href={`/guide#${f.id}`}>좋은 예 보기</Link></div>}</>}</div>;
}

/* 고를 필요 없는 문제를 미리 보고 한꺼번에 고친다 */
export function FixAll({ s, F }: { s: State; F: Finding[] }) {
  const A = auto(s.text, F), dlg = useRef<HTMLDialogElement>(null), [no, setNo] = useState<string[]>([]), L = s.text.split('\n'), on = A.filter(f => !no.includes(f.key));
  if (A.length < 2) return null;
  const run = () => { if (on.length) change(`${on.length}가지를 고쳤습니다`, { text: fixAll(s.text, on.map(f => f.key), s.off, s.kind) }); };
  return <><button className="btn" onClick={() => { setNo([]); dlg.current?.showModal(); }}>한 번에 고치기 {A.length}</button>
    <dialog ref={dlg} className="fa" aria-labelledby="fa"><form method="dialog" onSubmit={run}><h2 id="fa">한 번에 고치기</h2><p>고치지 않을 것은 체크를 빼세요.</p>
      <div className="fl">{A.map(f => { const i = f.lines.at(-1)!, x = fixes(s.text, f)[0]; const after = f.fix === 'del' ? null : x.text.split('\n')[f.lines[0]]; return <label key={f.key}><input type="checkbox" checked={!no.includes(f.key)} onChange={e => setNo(e.target.checked ? no.filter(k => k !== f.key) : [...no, f.key])} /><span><b>{RULES[f.id][0]}</b><small>{i + 1}번 줄 {f.fix === 'del' ? '지우기' : '바꾸기'}</small><del>{L[i].trim()}</del>{after && <ins>{after.trim()}</ins>}</span></label>; })}</div>
      <button className="btn pri" disabled={!on.length}>{on.length}가지 고치기</button><button type="button" className="btn txt" onClick={() => dlg.current?.close()}>닫기</button></form></dialog></>;
}
