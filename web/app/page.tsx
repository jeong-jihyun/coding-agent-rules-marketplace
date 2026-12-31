'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Fill, Line } from '@/components/icons';
import { clip, Dots, Pic, useFiles } from '@/components/ui';
import { check, hint, lineCount, RULES, type Finding, type Off, type RuleId } from '@/lib/core';
import { TOOLS } from '@/lib/convert';
import { CATS, SAMPLE } from '@/lib/sample';
import { addFiles, day, get, open, ready, reset, set, useStore, type Doc } from '@/lib/store';

/* 같은 글을 다시 점검하지 않게 결과를 기억한다 */
const memo = new WeakMap<object, { off: object; F: Finding[] }>();
const found = (d: Doc, off: Off) => { const m = memo.get(d.v[0]); if (m?.off === off) return m.F; const F = check(d.v[0].t, off, d.kind); memo.set(d.v[0], { off, F }); return F; };
const FIRST = 6, MORE = 12, PIC: Record<string, string> = { tech: 'rule', work: 'check', skill: 'empty', biz: 'convert' };
export default function Home() {
  const s = useStore(), go = useRouter(), [n, setN] = useState(FIRST), [q, setQ] = useState(''), [cat, setCat] = useState('');
  const key = q.trim().toLowerCase(), all = s.docs.filter(d => (!cat || (cat === 'mine' ? !d.sample : d.cat === cat)) && (!key || `${d.name}\n${d.v[0].t}`.toLowerCase().includes(key))), list = all.slice(0, n);
  const line = (d: Doc) => key && !d.name.toLowerCase().includes(key) ? d.v[0].t.split('\n').find(x => x.toLowerCase().includes(key))?.trim() : '';
  const tabs = ([['', '전체'], ['mine', '내가 저장한 것'], ...CATS] as [string, string][]).map(([k, t]) => [k, t, s.docs.filter(d => !k || (k === 'mine' ? !d.sample : d.cat === k)).length] as const);
  const file = useFiles(u => { const [id] = addFiles([u], 0); if (id) go.push(`/rules/${id}`); }, () => { setCat('mine'); setQ(''); setN(FIRST); }), [over, setOver] = useState(false);
  const paste = async () => { const t = await clip(); if (t) { open(t); go.push('/check'); } };
  const sample = () => { open(SAMPLE); go.push('/check'); }, fresh = () => { reset(); go.push('/check'); };
  const pick = (id: string) => { set({ tools: [...new Set([...get().tools, id])], file: id }); go.push('/convert'); };
  const steps: [string, string, string, string, () => void][] = [
    ['check', '점검', '겹치거나 어긋난 곳을 찾아요', '줄 번호와 이유를 함께 보여 줍니다', sample],
    ['done', '고치기', '버튼 한 번으로 고쳐요', '잘못 눌러도 되돌릴 수 있습니다', sample],
    ['convert', '변환', '도구에 맞는 파일로 바꿔요', 'Claude Code, Codex, Cursor 등 5가지', () => go.push('/convert')]];
  return <>
    <section id="hero" aria-label="소개"><img src="/img/rk-cover.webp" alt="한 줄이 주황색으로 표시된 노트북이 놓인 밝은 책상" fetchPriority="high" /><div className="in"><h1>AI 코딩 규칙,<br />어긋난 곳부터 찾아요</h1><p>겹치거나 어긋난 지시를 찾아 고치고, 쓰는 도구에 맞는 파일로 바꿉니다.</p><button className="btn pri" onClick={fresh}>규칙 점검하기</button></div></section>
    <main>
      {!s.met && <section className="sec"><div className="card stack hi"><h2>처음이세요? 세 단계면 됩니다</h2><ol className="how"><li><b>규칙 넣기</b> 쓰던 파일을 올리거나 붙여넣습니다.</li><li><b>고치기</b> 찾은 문제를 버튼으로 고칩니다.</li><li><b>변환</b> 쓰는 도구에 맞는 파일로 내려받습니다.</li></ol>
        <div className="btns"><button className="btn sm pri" onClick={sample}>예시로 시작하기</button><Link className="btn sm" href="/guide">사용 방법 보기</Link><button className="tx" onClick={() => { set({ met: true }); }}>다시 보지 않기</button></div></div></section>}
      <section className={`sec ${over ? 'over' : ''}`} onDragOver={e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true); } }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }} onDrop={e => { setOver(false); if (e.dataTransfer.files.length) { e.preventDefault(); void file.take(e.dataTransfer.files); } }}><div className="st"><h2>내 규칙</h2><button className="tx" onClick={fresh}>새로 점검</button></div>
        <div className="two up"><button className="btn" onClick={file.pick}><Line i="up" />파일 올리기</button><button className="btn" onClick={() => void paste()}><Line i="paste" />붙여넣기</button></div><p className="hint"><small>예전에 만든 규칙 파일을 여러 개나 압축파일(zip)로 한 번에 올릴 수 있어요.</small></p>{file.input}
        <input type="text" className="find" enterKeyHint="search" aria-label="내 규칙 찾기" placeholder="이름이나 내용으로 찾기" value={q} onChange={e => { setQ(e.target.value); setN(FIRST); }} />
        <div className="cats" role="group" aria-label="종류">{tabs.map(([k, t, c]) => <button key={k} aria-pressed={cat === k} onClick={() => { setCat(k); setN(FIRST); }}>{t} <small>{c}</small></button>)}</div>
        {!list.length && <p role="status">{key ? `‘${q.trim()}’이 들어간 규칙이 없어요.` : cat === 'mine' ? '아직 저장한 규칙이 없어요. 기본 규칙을 열어 저장하거나 새로 점검해 보세요.' : '이 종류의 규칙이 없어요.'}</p>}
        <div className="grid3 rows lib" inert={!ready(s)}>{list.map(d => { const F = found(d, s.off); return <Link key={d.id} className="pc" href={`/rules/${d.id}`}>
          <span className="ph0"><Pic k={d.sample ? PIC[d.cat ?? ''] : F.length ? 'rule' : 'done'} /></span>
          <span className="tb"><b>{d.name}</b><small><em className={F.length ? 'm' : 'g'}>{F.length ? `확인할 것 ${F.length}` : '문제 없음'}</em> {[d.kind === 'skill' && '스킬', day(d.v[0].at), `${lineCount(d.v[0].t)}줄`].filter(Boolean).join(' · ')}</small><Dots F={F} />{line(d) && <small className="cut">{line(d)}</small>}</span></Link>; })}</div>
        {all.length > n && <button className="btn more" onClick={() => setN(n + MORE)}>{Math.min(MORE, all.length - n)}개 더 보기 (남은 {all.length - n}개)</button>}</section>
      <section className="sec"><div className="st"><h2>이렇게 씁니다</h2><Link className="tx" href="/guide">사용 방법</Link></div>
        <div className="grid3 rows">{steps.map(([k, t, b, d, f]) => <button key={k} className="pc" onClick={f}><span className="ph0"><Pic k={k} /></span><span className="tb"><small className="cat">{t}</small><b>{b}</b><small>{d}</small></span></button>)}</div></section>
      <section className="sec"><div className="st"><h2>이런 것을 찾아요</h2><Link className="tx" href="/settings">기준 바꾸기</Link></div>
        <div className="box">{(Object.keys(RULES) as RuleId[]).filter(k => k !== 'ban').map(k => <div key={k}><Fill i={k} /><b>{RULES[k][0]}</b><small>{hint(k, s.off)}</small></div>)}<div><Fill i="doc" /><b>기기 안에서 점검</b><small>점검하려고 글을 보내지 않아요</small></div></div></section>
      <section className="sec"><div className="st"><h2>만들 수 있는 파일</h2></div><div className="chips">{TOOLS.map(t => <button key={t.id} onClick={() => pick(t.id)}>{t.path.split('/').pop()}</button>)}</div></section>
    </main></>;
}
