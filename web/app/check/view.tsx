'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Line, Tile } from '@/components/icons';
import { Bar, by, cls, IconLink, LV, NumPic, Top, useFile } from '@/components/ui';
import { mask, RULES, type Finding, type Level } from '@/lib/core';
import { SAMPLE } from '@/lib/sample';
import { change, findings, open, reset, save, say, set, useStore, type State } from '@/lib/store';

export function CheckView() { const s = useStore(); return s.done ? <Result s={s} /> : <Input s={s} />; }

function Input({ s }: { s: State }) {
  const file = useFile(open);
  return <><Top title="규칙 점검" left={<IconLink i="back" label="내 규칙으로" href="/" />} />
    <div className="cols"><form className="card stack" onSubmit={e => { e.preventDefault(); if (!s.text.trim()) return say('규칙 글을 먼저 넣어 주세요'); open(s.text); scrollTo(0, 0); }}>
      <label htmlFor="text"><b>규칙 붙여넣기</b></label><textarea id="text" rows={11} placeholder="CLAUDE.md나 AGENTS.md 내용" value={s.text} onChange={e => set({ text: e.target.value })} spellCheck={false} /><button className="btn pri">점검하기</button></form>
      <section className="card"><button className="lk" onClick={() => open(SAMPLE)}><Tile i="vague" c="l" /><span><b>예시로 해 보기</b><small>문제가 섞인 규칙을 넣어 드려요</small></span><Line i="next" /></button><button className="lk" onClick={file.pick}><Tile i="doc" c="n" /><span><b>파일 열기</b><small>.md, .mdc, .txt</small></span><Line i="next" /></button>{file.input}</section></div></>;
}

function Result({ s }: { s: State }) {
  const F = findings(s), n = by(F), L = s.text.split('\n'), doc = s.docs.find(d => d.id === s.docId);
  const [level, setLevel] = useState<Level | ''>(''), [sel, setSel] = useState<string | null>(null), [showDoc, setShowDoc] = useState(false), [raw, setRaw] = useState(false), [hit, setHit] = useState(-1), [draft, setDraft] = useState('');
  const box = useRef<HTMLDivElement>(null), dlg = useRef<HTMLDialogElement>(null), [name, setName] = useState('');
  const shown = level ? F.filter(f => f.level === level) : F, active = sel === '' ? '' : shown.some(f => f.key === sel) ? sel : shown[0]?.key;
  const mark: Record<number, string> = {}; [...F].reverse().forEach(f => f.lines.forEach(i => { mark[i] = cls(f.level); }));
  const title = doc?.name ?? (L[0].replace(/^#+\s*/, '').slice(0, 40) || '새 규칙'), did = Math.max(s.total - F.length, 0);
  useEffect(() => {
    if (hit < 0) return; const b = box.current, el = b?.children[hit] as HTMLElement | undefined; if (!b || !el) return;
    if (b.scrollHeight > b.clientHeight) b.scrollTop = el.offsetTop - b.clientHeight / 2; else if (!matchMedia('(min-width:760px)').matches) el.scrollIntoView({ block: 'center' });
  }, [hit, showDoc]);
  return <><Top title="점검 결과" left={<button className="icb" aria-label="새로 점검" onClick={() => { reset(); scrollTo(0, 0); }}><Line i="back" /></button>} right={<button className="tx" onClick={() => { setName(title); dlg.current?.showModal(); }}>저장</button>} />
    <NumPic k={F.length ? 'check' : 'done'}><span>{title}</span><b className="big">{F.length}</b><span>{F.length ? '확인할 것' : '문제를 찾지 못했어요'}</span></NumPic>
    <div className={`work ${showDoc ? 'doc-on' : ''}`}><div className="left">
      <section className="card"><div className="kv3">{LV.map(([l, t, c], i) => <button key={l} aria-pressed={level === l} onClick={() => setLevel(level === l ? '' : l)}><span><i className={`dot ${c}`} />{t}</span><b>{n[i]}</b></button>)}</div><Bar F={F} total={s.total} />{did > 0 && <small className="at">{did}가지 처리함</small>}</section>
      <button className="btn only-s" onClick={() => setShowDoc(!showDoc)}>{showDoc ? '찾은 문제 보기' : '규칙 글 보기'}</button>
      <div className="lists">{[...new Set(shown.map(f => f.id))].map(k => { const G = shown.filter(f => f.id === k); return <section key={k} className="card"><div className="hd"><Tile i={k} c={cls(G[0].level)} /><h2>{RULES[k][0]}</h2><em>{G.length}곳</em></div>{G.map(f => <One key={f.key} f={f} s={s} L={L} on={f.key === active} toggle={() => setSel(f.key === active ? '' : f.key)} jump={i => { setHit(i); setShowDoc(true); setRaw(false); }} />)}</section>; })}
        {!shown.length && <section className="card empty"><Tile i="cmd" c="n" /><h2>{F.length ? '이 종류는 없어요' : '이제 변환하면 됩니다'}</h2>{F.length ? <button className="btn" onClick={() => setLevel('')}>전체 보기</button> : <p>규칙 내용이 맞는지는 직접 확인하세요.</p>}</section>}</div>
      <Link className={`btn cv ${n[0] ? '' : 'pri'}`} href="/convert">도구별 파일로 변환</Link></div>
      <section className="card pane" aria-label="규칙 글"><div className="ro ph"><b>규칙 글</b><button className="tx" onClick={() => { if (raw && draft !== s.text) change('규칙 글을 바꿨습니다', { text: draft }); else setDraft(s.text); setRaw(!raw); }}>{raw ? '다 고쳤어요' : '직접 고치기'}</button></div>
        {raw ? <textarea rows={20} aria-label="규칙 글 고치기" value={draft} onChange={e => setDraft(e.target.value)} spellCheck={false} /> : <div className="doc" ref={box} tabIndex={0} role="region" aria-label="줄 번호가 있는 규칙 글">{L.map((t, i) => <div key={i} className={`ln ${mark[i] ?? ''} ${hit === i ? 'hit' : ''}`}><i>{i + 1}</i><span>{t || ' '}</span></div>)}</div>}</section></div>
    <dialog ref={dlg} aria-labelledby="sv"><form method="dialog" className="stack" onSubmit={() => save(name.trim() || '새 규칙')}><h2 id="sv">규칙 저장</h2><label>이름<input type="text" maxLength={40} value={name} onChange={e => setName(e.target.value)} style={{ marginTop: 6 }} /></label><small>{doc && !doc.sample ? '이전 내용은 저장 기록에 남습니다.' : '이 기기의 이 브라우저에 저장됩니다.'}</small><button className="btn pri">저장하기</button><button type="button" className="btn txt" onClick={() => dlg.current?.close()}>닫기</button></form></dialog></>;
}

function One({ f, s, L, on, toggle, jump }: { f: Finding; s: State; L: string[]; on: boolean; toggle: () => void; jump: (i: number) => void }) {
  const [edit, setEdit] = useState<string | null>(null), last = f.lines.at(-1) ?? 0;
  const cut = (a: number[]) => L.filter((_, i) => !a.includes(i)).join('\n'), put = (i: number, t: string) => L.map((x, j) => j === i ? t : x).join('\n');
  const pm = (s.text.match(/\b(pnpm|yarn|bun)\b/i)?.[0] ?? 'npm').toLowerCase();
  const apply = () => { change('문장을 바꿨습니다', { text: f.lines.length ? put(f.lines[0], edit!) : [...L, '', '## 확인 방법', edit!].join('\n') }); setEdit(null); };
  return <div className={`one ${on ? 'on' : ''}`}><button className="oh" aria-expanded={on} onClick={toggle}><b>{f.title}</b><Line i="down" /></button>{on && <>
    {f.lines.map(i => <button key={i} className="q" onClick={() => jump(i)}><small>{i + 1}번 줄</small>{L[i]?.trim()}</button>)}<p>{f.why}</p>
    {edit !== null ? <><textarea rows={3} aria-label="고칠 문장" autoFocus value={edit} onChange={e => setEdit(e.target.value)} /><div className="btns"><button className="btn sm pri" onClick={apply}>바꾸기</button><button className="btn sm" onClick={() => setEdit(null)}>취소</button></div></> : <div className="btns">
      {f.fix === 'mask' && <button className="btn sm pri" onClick={() => change('값을 지웠습니다', { text: put(f.lines[0], mask(L[f.lines[0]])) })}>값 지우기</button>}
      {f.fix === 'edit' && <button className="btn sm pri" onClick={() => setEdit(L[f.lines[0]])}>문장 고치기</button>}
      {f.fix === 'append' && <button className="btn sm pri" onClick={() => setEdit(`- 작업을 마치면 \`${pm} run build\`로 확인한다.`)}>명령 적기</button>}
      {f.kinds?.map(k => <button key={k.k} className="btn sm pri" onClick={() => change(`${k.k}만 남겼습니다`, { text: cut(f.kinds!.filter(x => x.k !== k.k).flatMap(x => x.lines)) })}>{k.k}만 남기기</button>)}
      {f.fix === 'del' && <button className="btn sm pri" onClick={() => change(`${last + 1}번 줄을 지웠습니다`, { text: cut([last]) })}>{last + 1}번 줄 지우기</button>}
      <button className="btn sm" onClick={() => change('이번 점검에서는 그대로 둡니다', { skip: [...s.skip, f.key] })}>그대로 두기</button></div>}</>}</div>;
}
