'use client';
import dynamic from 'next/dynamic';
import { useDeferredValue, useMemo, useRef, useState } from 'react';
import Markdown from 'react-markdown';
import gfm from 'remark-gfm';
import { Lists } from '@/components/lists';
import { IconLink, SaveButton, Top } from '@/components/ui';
import type { EditorHandle } from '@/components/editor';
import { front, setFront, type Kind } from '@/lib/front';
import { findings, nameOf, set, useStore } from '@/lib/store';

const Editor = dynamic(() => import('@/components/editor'), { ssr: false, loading: () => <div className="cmw wait">편집기를 여는 중</div> });
type Tab = 'src' | 'view' | 'bad';

export function EditView() {
  const s = useStore(), late = useDeferredValue(s), F = useMemo(() => findings(late), [late]), ed = useRef<EditorHandle>(null), [tab, setTab] = useState<Tab>('src');
  const jump = (i: number) => { setTab('src'); requestAnimationFrame(() => ed.current?.jump(i)); };
  const pick = (t: Tab, name: string) => <button aria-pressed={tab === t } data-t={t} onClick={() => setTab(t)}>{name}</button>;
  return <><Top title={nameOf(s)} left={<IconLink i="back" label="점검으로" href="/check" />} right={<SaveButton />} />
    <div className="seg" role="group" aria-label="파일 종류">{([['rule', '규칙 파일'], ['skill', '스킬 파일']] as [Kind, string][]).map(([k, t]) => <button key={k} aria-pressed={s.kind === k} onClick={() => set({ kind: k })}>{t}</button>)}</div>
    {s.kind === 'skill' && <Fields text={s.text} />}
    <div className="ed" data-tab={tab}><div className="tabs edt">{pick('src', '원문')}{pick('view', '미리보기')}{pick('bad', `문제 ${F.length}`)}</div>
      <section className="src card" aria-label="원문"><Editor ref={ed} text={s.text} F={F} spell={s.spell} at={late.text} /></section>
      <section className="view card md" aria-label="미리보기"><Preview text={late.text} /></section>
      <section className="bad stack" aria-label="찾은 문제">{F.length ? <Lists F={F} jump={jump} /> : <div className="card empty"><h2>{s.text.trim() ? '문제를 찾지 못했어요' : '아직 글이 없어요'}</h2></div>}</section></div></>;
}
function Fields({ text }: { text: string }) {
  const f = front(text), put = (k: 'name' | 'description', v: string) => set({ text: setFront(text, k, v), done: true });
  return <section className="card stack flds"><label><b>스킬 이름</b><input type="text" value={f?.name ?? ''} placeholder="report-summary" autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={e => put('name', e.target.value)} /></label>
    <label><b>설명</b><textarea rows={2} value={f?.description ?? ''} placeholder="무엇을 하는지, 언제 쓰는지" onChange={e => put('description', e.target.value)} /><small>{(f?.description.length ?? 0).toLocaleString()} / 1,024자</small></label></section>;
}
/* 글 안의 그림은 바깥 주소를 부르게 되므로 이름만 보여 준다 */
function Preview({ text }: { text: string }) {
  const f = front(text), body = f?.body ?? text;
  if (!body.trim()) return <p>원문에 쓰면 여기에 완성된 모습이 보여요.</p>;
  return <Markdown remarkPlugins={[gfm]} components={{ a: ({ node: _, ...p }) => <a {...p} target="_blank" rel="noreferrer" />, img: ({ alt }) => <span className="noimg">그림: {alt || '이름 없음'}</span>, table: ({ node: _, ...p }) => <div className="tb0" tabIndex={0}><table {...p} /></div> }}>{body}</Markdown>;
}
