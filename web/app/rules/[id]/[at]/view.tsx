'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Diff, IconLink, Pic, Top } from '@/components/ui';
import { check, lineCount } from '@/lib/core';
import { MAX_MEMO, remark, restore, useStore, when } from '@/lib/store';

type Mode = 'prev' | 'last' | 'all';
export function VersionView({ id, at }: { id: string; at: string }) {
  const s = useStore(), go = useRouter(), [pick, setPick] = useState<Mode>(), dlg = useRef<HTMLDialogElement>(null), [memo, setMemo] = useState(''), d = s.docs.find(x => x.id === id), i = d ? d.v.findIndex(v => String(Date.parse(v.at) || 0) === at) : -1;
  const back = <IconLink i="back" label="저장한 규칙으로" href={d ? `/rules/${id}` : '/'} />;
  if (!d || i < 0) return <><Top title="저장 기록" left={back} /><div className="card empty"><Pic k="empty" eager /><h2>저장 기록을 찾을 수 없어요</h2><p>오래되어 지워졌거나 다른 기기에 저장한 것입니다.</p><Link className="btn pri" href="/">내 규칙 보기</Link></div></>;
  const v = d.v[i], prev = d.v[i + 1], last = d.v[0], n = check(v.t, s.off, d.kind).length;
  const tabs = ([['prev', '직전과 비교', !!prev], ['last', '최신과 비교', i > 0], ['all', '글 전체', true]] as [Mode, string, boolean][]).filter(t => t[2]), mode = tabs.find(t => t[0] === pick)?.[0] ?? tabs[0][0];
  return <><Top title="저장 기록" left={back} /><div className="cols"><div className="stack"><section className="card stack"><h2>{d.name}</h2><p><b>{when(v.at)}{i ? '' : ' · 최신'}</b><small>{lineCount(v.t)}줄 · {n ? `확인할 것 ${n}가지` : '문제 없음'}</small></p>{v.m && <p className="memo">{v.m}</p>}<button className="btn" onClick={() => { setMemo(v.m ?? ''); dlg.current?.showModal(); }}>{v.m ? '메모 고치기' : '메모 적기'}</button></section>
    {i > 0 && (v.t === last.t ? <p>최신 글과 내용이 같습니다.</p> : <><button className="btn pri" onClick={() => { restore(d, v); go.push(`/rules/${id}`); }}>이때 글로 되돌리기</button><small>지금 글은 저장 기록에 그대로 남습니다.</small></>)}</div>
    <section className="card">{tabs.length > 1 && <div className="seg wide vs" role="group" aria-label="보기">{tabs.map(([k, t]) => <button key={k} aria-pressed={mode === k} onClick={() => setPick(k)}>{t}</button>)}</div>}
      {mode === 'all' ? <pre tabIndex={0}>{v.t}</pre> : mode === 'prev' ? <Diff from={prev.t} to={v.t} same="직전 저장과 같습니다." label="직전 저장과 달라진 줄" /> : <Diff from={v.t} to={last.t} same="최신 글과 같습니다." label="최신 글과 달라진 줄" />}
      {mode === 'last' && v.t !== last.t && <p className="at"><small>이때 글에서 최신 글로 오면서 바뀐 줄입니다. 되돌리면 넣은 줄은 빠지고 지운 줄은 다시 들어갑니다.</small></p>}</section></div>
    <dialog ref={dlg} aria-labelledby="mm"><form method="dialog" className="stack" onSubmit={() => remark(d, v, memo)}><h2 id="mm">저장 기록 메모</h2><label>메모<input type="text" maxLength={MAX_MEMO} value={memo} placeholder="예: 테스트 명령 추가" onChange={e => setMemo(e.target.value)} /></label><button className="btn pri">저장하기</button><button type="button" className="btn txt" onClick={() => dlg.current?.close()}>닫기</button></form></dialog></>;
}
