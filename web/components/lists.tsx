'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { fixes, RULES, type Finding } from '@/lib/core';
import { change, useStore } from '@/lib/store';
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
      <button className="btn sm" onClick={() => change('이번 점검에서는 그대로 둡니다', { skip: [...s.skip, f.key] })}>그대로 두기</button></div>}</>}</div>;
}
