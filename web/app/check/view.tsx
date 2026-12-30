'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FixAll, Lists } from '@/components/lists';
import Link from 'next/link';
import { Line, Tile } from '@/components/icons';
import { Bar, by, cls, Dot, IconLink, LV, NumPic, SaveButton, Top, clip, useFiles } from '@/components/ui';
import type { Level } from '@/lib/core';
import { SAMPLE } from '@/lib/sample';
import { findings, nameOf, open, reset, resume, say, set, useStore, when, type State } from '@/lib/store';

export function CheckView() { const s = useStore(); return s.done ? <Result s={s} /> : <Input s={s} />; }

function Input({ s }: { s: State }) {
  const go = useRouter(), file = useFiles(u => open(u.text, null, u.name), () => go.push('/'));
  return <><Top title="규칙 점검" left={<IconLink i="back" label="내 규칙으로" href="/" />} />
    <div className="cols"><form className="card stack" onSubmit={e => { e.preventDefault(); if (!s.text.trim()) return say('규칙 글을 먼저 넣어 주세요'); open(s.text); scrollTo(0, 0); }}>
      <div className="ro mid"><label htmlFor="text"><b>규칙 붙여넣기</b></label><button type="button" className="tx" onClick={async () => { const t = await clip(); if (t) set({ text: s.text.trim() ? `${s.text.trimEnd()}\n${t}` : t }); }}>붙여넣기</button></div><textarea id="text" rows={11} placeholder="CLAUDE.md, AGENTS.md, SKILL.md 내용" value={s.text} onChange={e => set({ text: e.target.value })} spellCheck={false} /><button className="btn pri">점검하기</button></form>
      <div className="stack">{s.lost && <section className="card"><button className="lk" onClick={() => { resume(); scrollTo(0, 0); }}><Tile i="dup" c="l" /><span><b>쓰던 글 이어 쓰기</b><small className="cut">{s.lost.text.trim().split('\n')[0].replace(/^#+\s*/, '')}</small><small>{when(s.lost.at)}에 저장하지 않고 닫음</small></span><Line i="next" /></button><button className="btn txt" onClick={() => { const { lost } = s; set({ lost: null }); say('쓰던 글을 지웠습니다', () => set({ lost })); }}>쓰던 글 지우기</button></section>}
      <section className="card"><button className="lk" onClick={() => open(SAMPLE)}><Tile i="vague" c="l" /><span><b>예시로 해 보기</b><small>문제가 섞인 규칙을 넣어 드려요</small></span><Line i="next" /></button><button className="lk" onClick={file.pick}><Tile i="doc" c="n" /><span><b>파일 올리기</b><small>.md, .mdc, .txt, zip. 여러 개도 됩니다</small></span><Line i="next" /></button><button className="lk" onClick={() => go.push('/edit')}><Tile i="skill" c="n" /><span><b>편집기로 쓰기</b><small>규칙이나 스킬을 처음부터 써요</small></span><Line i="next" /></button>{file.input}</section></div></div></>;
}

function Result({ s }: { s: State }) {
  const F = findings(s), n = by(F), L = s.text.split('\n');
  const [level, setLevel] = useState<Level | ''>(''), [showDoc, setShowDoc] = useState(false), [hit, setHit] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const shown = level ? F.filter(f => f.level === level) : F;
  const mark: Record<number, string> = {}; [...F].reverse().forEach(f => f.lines.forEach(i => { mark[i] = cls(f.level); }));
  const title = nameOf(s), did = Math.max(s.total - F.length, 0);
  useEffect(() => {
    if (hit < 0) return; const b = box.current, el = b?.children[hit] as HTMLElement | undefined; if (!b || !el) return;
    if (b.scrollHeight > b.clientHeight) b.scrollTop = el.offsetTop - b.clientHeight / 2; else if (!matchMedia('(min-width:760px)').matches) el.scrollIntoView({ block: 'center' });
  }, [hit, showDoc]);
  return <><Top title="점검 결과" left={<button className="icb" aria-label="새로 점검" onClick={() => { reset(); scrollTo(0, 0); }}><Line i="back" /></button>} right={<SaveButton />} />
    <NumPic k={F.length ? 'check' : 'done'}><span>{title}</span><b className="big">{F.length}</b><span>{F.length ? '확인할 것' : '문제를 찾지 못했어요'}</span></NumPic>
    <div className={`work ${showDoc ? 'doc-on' : ''}`}><div className="left">
      <section className="card"><div className="kv3">{LV.map(([l, t, c], i) => <button key={l} aria-pressed={level === l} onClick={() => setLevel(level === l ? '' : l)}><span><Dot c={c} n={n[i]} />{t}</span><b>{n[i]}</b></button>)}</div><Bar F={F} total={s.total} />{(did > 0 || s.hist.length > 0) && <div className="ro did"><small>{did}가지 처리함</small><Link className="tx" href="/check/changes">고친 내용 보기</Link></div>}</section>
      <FixAll s={s} F={F} />
      <button className="btn only-s" onClick={() => setShowDoc(!showDoc)}>{showDoc ? '찾은 문제 보기' : '규칙 글 보기'}</button>
      <div className="lists"><Lists F={shown} jump={i => { setHit(i); setShowDoc(true); }} />
        {!shown.length && <section className="card empty"><Tile i="cmd" c="n" /><h2>{F.length ? '이 종류는 없어요' : '이제 변환하면 됩니다'}</h2>{F.length ? <button className="btn" onClick={() => setLevel('')}>전체 보기</button> : <p>규칙 내용이 맞는지는 직접 확인하세요.</p>}</section>}</div>
      <Link className={`btn cv ${n[0] ? '' : 'pri'}`} href="/convert">도구별 파일로 변환</Link></div>
      <section className="card pane" aria-label="규칙 글"><div className="ro ph"><b>규칙 글</b><Link className="tx" href="/edit">직접 고치기</Link></div>
        <div className="doc" ref={box} tabIndex={0} role="region" aria-label="줄 번호가 있는 규칙 글">{L.map((t, i) => <div key={i} className={`ln ${mark[i] ?? ''} ${hit === i ? 'hit' : ''}`}><i>{i + 1}</i><span>{t || ' '}</span></div>)}</div></section></div></>;
}
