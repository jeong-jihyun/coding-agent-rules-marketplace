'use client';
import { Tile } from '@/components/icons';
import { cls, Top } from '@/components/ui';
import { HINT, RULES, type RuleId } from '@/lib/core';
import { set, useStore } from '@/lib/store';

export function SettingsView() {
  const s = useStore();
  return <><Top title="설정" /><div className="cols"><section className="card"><h2>점검 기준</h2>{(Object.keys(RULES) as RuleId[]).map(k => <label key={k} className="sw"><Tile i={k} c={cls(RULES[k][1])} /><span><b>{RULES[k][0]}</b><small>{HINT[k]}</small></span><input type="checkbox" role="switch" checked={!s.off[k]} onChange={e => set({ off: { ...s.off, [k]: !e.target.checked } })} /></label>)}</section>
    <div className="stack"><section className="card stack"><h2>저장 위치</h2><p>규칙은 이 기기의 이 브라우저에만 저장됩니다. 브라우저 기록을 지우면 함께 사라집니다.</p></section><section className="card stack"><h2>알아 두세요</h2><p>정해진 기준으로 글자를 비교합니다. AI를 쓰지 않아 무료이고, 글을 밖으로 보내지 않습니다.</p><p>모든 문제를 찾는다고 보장하지 않으며, 규칙을 고쳐도 AI 결과가 꼭 좋아지는 것은 아닙니다.</p></section></div></div></>;
}
