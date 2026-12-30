'use client';
import { strToU8, zipSync } from 'fflate';
import Link from 'next/link';
import { Line, Tile } from '@/components/icons';
import { by, IconLink, NumPic, Pic, Top } from '@/components/ui';
import { parseGlobs, SKILL_DIRS, TOOLS } from '@/lib/convert';
import { slug } from '@/lib/front';
import { files, findings, say, set, stem, useStore } from '@/lib/store';

function save(data: BlobPart, name: string, type: string) {
  const u = URL.createObjectURL(new Blob([data], { type })), a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); say(`${name}를 내려받았습니다`);
}
/* 고른 탭이 가로로 숨지 않게 탭 줄만 민다 */
const show = (e: HTMLButtonElement | null) => { const p = e?.parentElement; if (e && p) p.scrollLeft = e.offsetLeft - p.offsetLeft - (p.clientWidth - e.offsetWidth) / 2; };
export function ConvertView() {
  const s = useStore(), skill = s.kind === 'skill';
  if (!s.text.trim()) return <><Top title="변환" /><div className="card empty"><Pic k="empty" eager /><h2>변환할 규칙이 없어요</h2><p>먼저 규칙을 점검하거나 저장한 규칙을 여세요.</p><Link className="btn pri" href="/check">규칙 점검하기</Link></div></>;
  const { out, none } = files(s), f = out.find(o => o.id === s.file) ?? out[0], must = by(findings(s))[0], base = f?.path.split('/').pop() ?? '', wait = !skill && s.scoped && !parseGlobs(s.globs).length;
  const zip = () => save(zipSync(Object.fromEntries(out.map(o => [o.path, strToU8(o.body)]))) as BlobPart, skill ? f.path.split('/')[0] + '.zip' : 'rules.zip', 'application/zip');
  const copy = async () => { try { await navigator.clipboard.writeText(f.body); say(`${base} 내용을 복사했습니다`); } catch { say('복사가 막혀 있어요. 글을 길게 눌러 복사하세요'); } };
  return <><Top title="변환" left={<IconLink i="back" label="점검 결과로" href="/check" />} />
    <NumPic k="convert"><span>만들 파일</span><b className="big">{wait ? 0 : out.length}</b></NumPic>
    {must > 0 && <section className="card" style={{ marginBottom: 14 }}><Link className="lk" href="/check"><Tile i="conflict" c="m" /><span><b>꼭 고칠 것이 {must}가지 남았어요</b><small>고치고 변환하는 것이 좋습니다</small></span><Line i="next" /></Link></section>}
    <div className="cols"><div className="stack">
      {skill ? <section className="card stack"><h2>두는 곳</h2>{SKILL_DIRS.map(([n, d]) => <p key={d}><b>{n}</b><small>{d}/{f.path}</small></p>)}<small>스킬은 도구가 달라도 내용이 같습니다. 폴더 이름은 스킬 이름과 같아야 합니다.</small></section> : <>
        <section className="card"><h2>쓰는 도구</h2>{TOOLS.map(t => { const o = out.find(x => x.id === t.id), on = s.tools.includes(t.id); return <label key={t.id} className="sw"><span><b>{t.name}</b><small>{!s.scoped && t.id === 'cursor' && s.tools.includes('agents') ? 'AGENTS.md를 그대로 읽어요' : !wait && o ? o.path : on && !wait && none.some(x => x.id === t.id) ? '이 파일 모양으로는 만들 수 없어요' : t.path}</small></span><input type="checkbox" role="switch" aria-label={t.name} checked={on} onChange={e => set({ tools: e.target.checked ? [...s.tools, t.id] : s.tools.filter(x => x !== t.id), ...(e.target.checked && { file: t.id }) })} /></label>; })}</section>
        <section className="card stack"><h2>적용할 파일</h2><div className="seg wide" role="group" aria-label="적용할 파일">{[false, true].map(v => <button key={String(v)} aria-pressed={s.scoped === v} onClick={() => set({ scoped: v })}>{v ? '정한 파일만' : '모든 파일'}</button>)}</div>
          {s.scoped ? <><label><b>파일 모양</b><input type="text" value={s.globs} placeholder="src/api/**/*.ts" autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={e => set({ globs: e.target.value })} /><small>쉼표로 여러 개를 적습니다. **는 모든 폴더, *는 모든 이름입니다.</small></label>
            <label><b>파일 이름</b><input type="text" value={s.stem} placeholder={stem(s)} autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={e => set({ stem: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 40) })} onBlur={() => set({ stem: slug(s.stem) })} /></label>
            {none.length > 0 && !wait && <p className="note">{none.map(x => x.name).join(', ')}은 폴더로만 나눌 수 있어요. src/api/**처럼 폴더로 시작하는 모양을 적으면 만들어집니다.</p>}</> : <small>이 규칙을 늘 읽게 합니다.</small>}</section></>}</div>
      <section className="card stack">{f && !wait ? <><div className="tabs">{out.map(o => <button key={o.id} ref={o.id === f.id ? show : null} aria-pressed={o.id === f.id} onClick={() => set({ file: o.id })}>{o.path.split('/').pop()}</button>)}</div><p><b>{f.path}</b><small>{f.tip}</small></p><pre tabIndex={0}>{f.body}</pre>
        {(out.length > 1 || skill) && <><button className="btn pri" onClick={zip}>{skill ? '폴더째 내려받기 (zip)' : `${out.length}개 모두 내려받기 (zip)`}</button><small>{skill ? '압축을 풀어 위 폴더에 넣으세요.' : '저장소 맨 위에서 압축을 풀면 제자리에 들어갑니다.'} 같은 이름의 파일이 있으면 바뀌니 먼저 확인하세요.</small></>}
        <button className={`btn ${out.length > 1 || skill ? '' : 'pri'}`} onClick={() => save(f.body, base, 'text/markdown;charset=utf-8')}>이 파일 내려받기</button><button className="btn" onClick={copy}>내용 복사하기</button></> : <p>{wait ? '파일 모양을 적으면 여기에 보여요.' : none.length ? '고른 도구로는 만들 수 없는 모양이에요.' : '도구를 하나 이상 고르세요.'}</p>}</section></div></>;
}
