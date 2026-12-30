'use client';
import { useState } from 'react';
import { hasSecret, hint, MAX_LINES, RULES, VAGUE_WORDS, type Off, type RuleId } from '@/lib/core';
import { change, say, set, useStore } from '@/lib/store';
import { Tile } from './icons';
import { cls } from './ui';

const MIN = 20, MOST = 2000, WORDS = 50, tidy = (o: Off): Off => Object.fromEntries(Object.entries(o).filter(([, v]) => Array.isArray(v) ? v.length : v));
/* 점검 기준: 켜고 끄기와 직접 정하기 */
export function Criteria() {
  const { off } = useStore(), put = (msg: string, p: Off) => change(msg, { off: tidy({ ...off, ...p }) }), less = off.less ?? [];
  return <div className="stack"><section className="card"><h2>점검 기준</h2>{(Object.keys(RULES) as RuleId[]).map(k => <label key={k} className="sw"><Tile i={k} c={cls(RULES[k][1])} /><span><b>{RULES[k][0]}</b><small>{hint(k, off)}</small></span><input type="checkbox" role="switch" checked={!off[k]} onChange={e => set({ off: tidy({ ...off, [k]: !e.target.checked }) })} /></label>)}</section>
    <section className="card stack" id="own"><h2>기준 직접 정하기</h2>
      <div className="crit"><b>규칙 파일 줄 수</b><Lines key={off.max ?? 0} v={off.max ?? MAX_LINES} save={n => put(`${n}줄까지로 정했습니다`, { max: n === MAX_LINES ? undefined : n })} />{off.size && <Muted k="size" />}</div>
      <div className="crit"><b>모호한 말</b><small>누르면 찾지 않고, 다시 누르면 찾습니다.</small><div className="tags" role="group" aria-label="기본으로 찾는 모호한 말">{VAGUE_WORDS.map(w => { const on = !less.includes(w); return <button key={w} aria-pressed={on} onClick={() => set({ off: tidy({ ...off, less: on ? [...less, w] : less.filter(x => x !== w) }) })}>{w}</button>; })}</div><Words name="더 찾을 모호한 말" eg="예: 예쁘게" list={off.more ?? []} had={VAGUE_WORDS} save={(m, more) => put(m, { more })} />{off.vague && <Muted k="vague" />}</div>
      <div className="crit"><b>쓰지 않을 말</b><small>바뀐 회사 이름, 이제 쓰지 않는 도구처럼 규칙에 남아 있으면 안 되는 말입니다.</small><Words name="쓰지 않을 말" eg="예: 옛 서비스 이름" list={off.no ?? []} save={(m, no) => put(m, { no })} />{off.ban && <Muted k="ban" />}</div>
      {Object.keys(tidy(off)).length > 0 && <button className="btn txt" onClick={() => change('점검 기준을 처음으로 되돌렸습니다', { off: {} })}>점검 기준 처음으로 되돌리기</button>}</section></div>;
}
const Muted = ({ k }: { k: RuleId }) => <p className="note">위에서 ‘{RULES[k][0]}’ 기준을 꺼 두어 지금은 찾지 않습니다.</p>;
function Lines({ v, save }: { v: number; save: (n: number) => void }) {
  const [t, setT] = useState(String(v));
  const go = () => { const n = Math.round(Number(t)); if (!t.trim() || !(n >= MIN && n <= MOST)) { setT(String(v)); return say(`${MIN}에서 ${MOST.toLocaleString()} 사이로 적어 주세요`); } if (n !== v) save(n); };
  return <><form className="num0" onSubmit={e => { e.preventDefault(); go(); }}><input type="text" inputMode="numeric" aria-label="규칙 파일 줄 수" value={t} maxLength={4} onChange={e => setT(e.target.value.replace(/\D/g, ''))} /><span>줄까지</span><button className="btn sm" disabled={t === String(v)}>바꾸기</button></form><small>처음 값은 Claude Code가 권하는 {MAX_LINES}줄입니다. 스킬 파일은 500줄로 따로 봅니다.</small></>;
}
function Words({ name, eg, list, had = [], save }: { name: string; eg: string; list: string[]; had?: string[]; save: (msg: string, list: string[]) => void }) {
  const [t, setT] = useState('');
  const add = () => {
    const w = t.trim().replace(/\s+/g, ' '); if (w.length < 2) return say('두 글자 이상 적어 주세요');
    if ([...list, ...had].some(x => x.toLowerCase() === w.toLowerCase())) return say('이미 있는 말입니다'); if (list.length >= WORDS) return say(`${WORDS}개까지 정할 수 있습니다`);
    if (hasSecret(w)) return say('비밀 값은 여기에 적지 마세요. 따로 찾아 드립니다'); setT(''); save(`더했습니다: ${w}`, [...list, w]);
  };
  return <><form className="addw" onSubmit={e => { e.preventDefault(); add(); }}><input type="text" aria-label={name} placeholder={eg} maxLength={30} autoCapitalize="none" autoCorrect="off" spellCheck={false} value={t} onChange={e => setT(e.target.value)} /><button className="btn sm">더하기</button></form>
    {list.length > 0 && <div className="tags" role="group" aria-label={`정한 ${name}`}>{list.map(w => <button key={w} aria-label={`${w} 빼기`} onClick={() => save(`뺐습니다: ${w}`, list.filter(x => x !== w))}>{w}<span aria-hidden="true">×</span></button>)}</div>}</>;
}
