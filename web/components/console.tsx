'use client';
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { compile, type Msg } from '@/lib/compile';
import { files, useStore } from '@/lib/store';

export type ConsoleHandle = { run: () => void };
const T = { must: ['오류', 'm'], look: ['경고', 'l'], note: ['참고', 'n'] } as const;
type Out = { text: string; kind: string; M: Msg[]; ms: number; at: string; made: string[] };
/* 실행하면 문제를 줄:칸 순서로 찍는다. 누르면 그 자리로 간다 */
export function Console({ ref, jump, fix }: { ref: Ref<ConsoleHandle>; jump: (line: number, col: number) => void; fix: () => void }) {
  const s = useStore(), [o, setO] = useState<Out | null>(null), box = useRef<HTMLElement>(null), live = useRef(s); useEffect(() => { live.current = s; });
  const run = () => { const x = live.current, t0 = performance.now(), M = compile(x.text, x.off, x.kind, x.skip); setO({ text: x.text, kind: x.kind, M, ms: performance.now() - t0, at: new Date().toLocaleTimeString('ko-KR'), made: x.text.trim() ? files(x).out.map(f => f.path) : [] }); requestAnimationFrame(() => box.current?.scrollIntoView({ block: 'nearest' })); };
  useImperativeHandle(ref, () => ({ run }));
  const n = (l: Msg['level']) => o?.M.filter(m => m.level === l).length ?? 0, L = o?.text.split('\n') ?? [], old = !!o && (o.text !== s.text || o.kind !== s.kind);
  return <section className="con" ref={box} aria-label="콘솔"><div className="ch"><b>콘솔</b>{o && <span>오류 {n('must')} · 경고 {n('look')} · 참고 {n('note')}</span>}<button onClick={run}>▶ 실행</button>{o && <button onClick={() => setO(null)}>비우기</button>}</div>
    <div className="cl" role="log" tabIndex={0} aria-label="실행 결과">{!o ? <p>실행을 누르면 문제가 있는 줄을 찾아 여기에 보여 줍니다. (Ctrl+Enter)</p> : !o.text.trim() ? <p>글이 비어 있어요. 먼저 쓰거나 붙여넣으세요.</p> : <>
      <p>[{o.at}] {L.length}줄 검사, {o.ms < 1 ? '1ms 안에' : `${Math.round(o.ms)}ms 만에`} 끝남</p>{old && <p className="l">글이 바뀌었어요. 다시 실행하면 새로 찾습니다.</p>}
      {o.M.map((m, i) => <button key={i} className="cm" onClick={() => jump(m.line, m.col)}><span className={T[m.level][1]}><b>{T[m.level][0]}</b> {m.line + 1}:{m.col} {m.msg} <i>[{m.code}]</i></span><code>{String(m.line + 1).padStart(4)} | {L[m.line]?.trim() ? L[m.line] : '(빈 줄)'}</code><small>{m.why}</small></button>)}
      {n('must') ? <p className="m">실패: 오류 {n('must')}개를 먼저 고치세요.</p> : <p className="g">통과: 오류가 없습니다.{o.made.length > 0 && ` 만들 수 있는 파일: ${o.made.join(', ')}`}</p>}
      {o.M.length > 0 && <button className="cf" onClick={fix}>‘문제’ 탭에서 버튼으로 고치기</button>}</>}</div></section>;
}
