'use client';
import Link from 'next/link';
import { Line, Tile } from '@/components/icons';
import { by, IconLink, NumPic, Pic, Top } from '@/components/ui';
import { SKILL_DIRS, TOOLS } from '@/lib/core';
import { files, findings, say, set, useStore } from '@/lib/store';

export function ConvertView() {
  const s = useStore();
  if (!s.text.trim()) return <><Top title="변환" /><div className="card empty"><Pic k="empty" eager /><h2>변환할 규칙이 없어요</h2><p>먼저 규칙을 점검하거나 저장한 규칙을 여세요.</p><Link className="btn pri" href="/check">규칙 점검하기</Link></div></>;
  const out = files(s), f = out.find(o => o.id === s.file) ?? out[0], must = by(findings(s))[0], base = f?.path.split('/').pop() ?? '';
  const down = () => { const u = URL.createObjectURL(new Blob([f.body], { type: 'text/markdown;charset=utf-8' })), a = document.createElement('a'); a.href = u; a.download = base; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); say(`${base}를 내려받았습니다`); };
  const copy = async () => { try { await navigator.clipboard.writeText(f.body); say(`${base} 내용을 복사했습니다`); } catch { say('복사가 막혀 있어요. 글을 길게 눌러 복사하세요'); } };
  return <><Top title="변환" left={<IconLink i="back" label="점검 결과로" href="/check" />} />
    <NumPic k="convert"><span>만들 파일</span><b className="big">{out.length}</b></NumPic>
    {must > 0 && <section className="card" style={{ marginBottom: 14 }}><Link className="lk" href="/check"><Tile i="conflict" c="m" /><span><b>꼭 고칠 것이 {must}가지 남았어요</b><small>고치고 변환하는 것이 좋습니다</small></span><Line i="next" /></Link></section>}
    <div className="cols">{s.kind === 'skill' ? <section className="card stack"><h2>두는 곳</h2>{SKILL_DIRS.map(([n, d]) => <p key={d}><b>{n}</b><small>{d}/{f.dir}/SKILL.md</small></p>)}<small>스킬은 도구가 달라도 내용이 같습니다. 폴더 이름은 스킬 이름과 같아야 합니다.</small></section> : <section className="card"><h2>쓰는 도구</h2>{TOOLS.map(t => <label key={t.id} className="sw"><span><b>{t.name}</b><small>{t.id === 'cursor' && s.tools.includes('agents') ? 'AGENTS.md를 그대로 읽어요' : t.path}</small></span><input type="checkbox" role="switch" checked={s.tools.includes(t.id)} onChange={e => set({ tools: e.target.checked ? [...s.tools, t.id] : s.tools.filter(x => x !== t.id), ...(e.target.checked && { file: t.id }) })} /></label>)}</section>}
      <section className="card stack">{f ? <><div className="tabs">{out.map(o => <button key={o.id} aria-pressed={o.id === f.id} onClick={() => set({ file: o.id })}>{o.path.split('/').pop()}</button>)}</div><p><b>{f.path}</b><small>{f.tip}</small></p><pre tabIndex={0}>{f.body}</pre><button className="btn pri" onClick={down}>이 파일 내려받기</button><button className="btn" onClick={copy}>내용 복사하기</button></> : <p>도구를 하나 이상 고르세요.</p>}</section></div></>;
}
