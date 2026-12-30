'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Fill } from '@/components/icons';
import { Bar, by, LV, Pic } from '@/components/ui';
import { check, HINT, lineCount, RULES, type RuleId } from '@/lib/core';
import { TOOLS } from '@/lib/convert';
import { SAMPLE } from '@/lib/sample';
import { day, get, open, reset, set, useStore } from '@/lib/store';

export default function Home() {
  const s = useStore(), go = useRouter(), [all, setAll] = useState(false), [q, setQ] = useState('');
  const key = q.trim().toLowerCase(), many = s.docs.length > 3, list = key && many ? s.docs.filter(d => `${d.name}\n${d.v[0].t}`.toLowerCase().includes(key)) : all ? s.docs : s.docs.slice(0, 3);
  const line = (d: typeof s.docs[number]) => key && many && !d.name.toLowerCase().includes(key) ? d.v[0].t.split('\n').find(x => x.toLowerCase().includes(key))?.trim() : '';
  const sample = () => { open(SAMPLE); go.push('/check'); }, fresh = () => { reset(); go.push('/check'); };
  const pick = (id: string) => { set({ tools: [...new Set([...get().tools, id])], file: id }); go.push('/convert'); };
  const steps: [string, string, string, string, () => void][] = [
    ['check', '점검', '겹치거나 어긋난 곳을 찾아요', '줄 번호와 이유를 함께 보여 줍니다', sample],
    ['done', '고치기', '버튼 한 번으로 고쳐요', '잘못 눌러도 되돌릴 수 있습니다', sample],
    ['convert', '변환', '도구에 맞는 파일로 바꿔요', 'Claude Code, Codex, Cursor 등 5가지', () => go.push('/convert')]];
  return <>
    <section id="hero"><img src="/img/rk-cover.webp" alt="한 줄이 주황색으로 표시된 노트북이 놓인 밝은 책상" fetchPriority="high" /><div className="in"><h1>AI 코딩 규칙,<br />어긋난 곳부터 찾아요</h1><p>겹치거나 어긋난 지시를 찾아 고치고, 쓰는 도구에 맞는 파일로 바꿉니다.</p><button className="btn pri" onClick={fresh}>규칙 점검하기</button></div></section>
    <main>
      <section className="sec"><div className="st"><h2>내 규칙</h2>{many && !key ? <button className="tx" onClick={() => setAll(!all)}>{all ? '접기' : '모두 보기'}</button> : <button className="tx" onClick={fresh}>새로 점검</button>}</div>
        {many && <input type="text" className="find" enterKeyHint="search" aria-label="내 규칙 찾기" placeholder="이름이나 내용으로 찾기" value={q} onChange={e => setQ(e.target.value)} />}
        {many && key && !list.length && <p role="status">‘{q.trim()}’이 들어간 규칙이 없어요.</p>}
        <div className="grid3">{list.map(d => { const F = check(d.v[0].t, s.off, d.kind), n = by(F); return <Link key={d.id} className="pc" href={`/rules/${d.id}`}>
          <span className="ph0"><Pic k={F.length ? 'rule' : 'done'} /><em className={F.length ? 'm' : 'g'}>{F.length ? `확인할 것 ${F.length}` : '문제 없음'}</em></span>
          <b>{d.name}{d.sample && <> <i className="demo">예시</i></>}{d.kind === 'skill' && <> <i className="demo">스킬</i></>}</b><small>{F.length ? LV.map(([, t], i) => n[i] ? `${t} ${n[i]}` : '').filter(Boolean).join(' · ') : '바로 쓸 수 있어요'}</small><small>{day(d.v[0].at)} · {lineCount(d.v[0].t)}줄</small>{F.length > 0 && <Bar F={F} />}{line(d) && <small className="cut at">{line(d)}</small>}</Link>; })}
          {s.docs.length < 3 && <button className="pc" onClick={fresh}><span className="ph0"><Pic k="empty" /></span><b>새 규칙 점검하기</b><small>CLAUDE.md나 AGENTS.md를 붙여넣으세요</small></button>}</div></section>
      <section className="sec"><div className="st"><h2>이렇게 씁니다</h2><button className="tx" onClick={sample}>예시로 해 보기</button></div>
        <div className="grid3 rows">{steps.map(([k, t, b, d, f]) => <button key={k} className="pc" onClick={f}><span className="ph0"><Pic k={k} /></span><span className="tb"><small className="cat">{t}</small><b>{b}</b><small>{d}</small></span></button>)}</div></section>
      <section className="sec"><div className="st"><h2>이런 것을 찾아요</h2><Link className="tx" href="/settings">기준 바꾸기</Link></div>
        <div className="box">{(Object.keys(RULES) as RuleId[]).map(k => <div key={k}><Fill i={k} /><b>{RULES[k][0]}</b><small>{HINT[k]}</small></div>)}<div><Fill i="doc" /><b>기기 안에서 점검</b><small>글을 밖으로 보내지 않아요</small></div></div></section>
      <section className="sec"><div className="st"><h2>만들 수 있는 파일</h2></div><div className="chips">{TOOLS.map(t => <button key={t.id} onClick={() => pick(t.id)}>{t.path.split('/').pop()}</button>)}</div></section>
    </main></>;
}
