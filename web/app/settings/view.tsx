'use client';
import { AccountCard } from '@/components/account';
import { Tile } from '@/components/icons';
import { useAccount } from '@/lib/account';
import { useRef } from 'react';
import { cls, download, Top } from '@/components/ui';
import { pack } from '@/lib/backup';
import { HINT, RULES, type RuleId } from '@/lib/core';
import { gone, load, refill, say, set, useStore, when } from '@/lib/store';

export function SettingsView() {
  const s = useStore(), a = useAccount(), ref = useRef<HTMLInputElement>(null), mine = s.docs.filter(d => !d.sample);
  const back = () => { const at = new Date(), d = new Date(at.getTime() - at.getTimezoneOffset() * 60000).toISOString().slice(0, 10); download(pack(s.docs), `rule-keeper-backup-${d}.json`, 'application/json'); set({ backup: at.toISOString() }); };
  return <><Top title="설정" /><div className="cols"><div className="stack"><AccountCard /><section className="card stack" id="backup"><h2>저장과 백업</h2><p>{a.step === 'in' ? '규칙은 이 기기와 내 계정에 저장됩니다. 파일로도 받아 둘 수 있습니다.' : '규칙은 이 기기의 이 브라우저에만 저장됩니다. 브라우저 기록을 지우면 함께 사라지니 백업 파일을 받아 두세요.'}</p><p><b>저장한 규칙 {mine.length}개</b><small>{s.backup ? `마지막 백업 ${when(s.backup)}` : '아직 백업하지 않았어요'}</small></p>
      <button className="btn pri" disabled={!mine.length} onClick={back}>백업 파일 내려받기</button><button className="btn" onClick={() => ref.current?.click()}>백업 불러오기</button>{gone(s).length > 0 && <button className="btn" onClick={refill}>지운 기본 규칙 {gone(s).length}개 다시 넣기</button>}<input ref={ref} type="file" accept=".json,application/json" hidden onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; if (f.size > 8_000_000) return say('파일이 너무 커요'); load(await f.text()); }} />
      <small>불러와도 지금 있는 규칙은 지워지지 않고 합쳐집니다. 규칙에 적힌 비밀 값은 백업 파일에도 그대로 들어갑니다.</small></section><section className="card stack"><h2>알아 두세요</h2><p>정해진 기준으로 글자를 비교합니다. AI를 쓰지 않아 무료이고, 점검은 이 기기 안에서 합니다. 로그인하면 저장한 규칙만 내 계정에 올라갑니다.</p><p>모든 문제를 찾는다고 보장하지 않으며, 규칙을 고쳐도 AI 결과가 꼭 좋아지는 것은 아닙니다.</p></section></div><section className="card"><h2>점검 기준</h2>{(Object.keys(RULES) as RuleId[]).map(k => <label key={k} className="sw"><Tile i={k} c={cls(RULES[k][1])} /><span><b>{RULES[k][0]}</b><small>{HINT[k]}</small></span><input type="checkbox" role="switch" checked={!s.off[k]} onChange={e => set({ off: { ...s.off, [k]: !e.target.checked } })} /></label>)}</section></div></>;
}
