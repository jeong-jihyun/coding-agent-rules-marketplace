import { expect, test, vi, beforeEach } from 'vitest';
import { check, hint, VAGUE_WORDS, type Off, type RuleId } from '../lib/core';
import { EXAMPLES } from '../lib/guide';
import { toDocs } from '../lib/sync';
import { merge, pack } from '../lib/backup';
const T = "\n- `pnpm test`를 돌린다.", on = (t: string, off: Off = {}) => check(t + T, off).map(f => [f.id, f.title]), has = (id: RuleId, t: string, off: Off = {}) => check(t + T, off).some(f => f.id === id);
test('기본으로 찾는 말은 모두 찾히고 하나씩 뺄 수 있다', () => { for (const w of VAGUE_WORDS) { const t = `- 이 글은 ${w} 쓰기`; expect([w, has('vague', t)]).toEqual([w, true]); expect([w, has('vague', t, { less: [w] })]).toEqual([w, false]); } });
test('직접 정한 모호한 말과 쓰지 않을 말을 찾는다', () => {
  expect(on('- 화면은 예쁘게 만든다', { more: ['예쁘게'] })).toEqual([['vague', '모호한 표현: “예쁘게”']]); expect(on('- 화면은 예쁘게 만든다')).toEqual([]);
  const off = { no: ['Acme', 'C++', '옛 이름'] }; expect(on('- acme의 규칙\n- Acmeology\n- C++로 쓴다\n- 옛  이름을 쓴다\n```\nrun ACME\n```', off).map(x => x[0])).toEqual(['ban', 'ban', 'ban', 'ban']);
  expect(has('ban', '- acme', { ...off, ban: true })).toBe(false); expect(has('ban', '- acme')).toBe(false);
});
test('줄 수를 직접 정한다', () => { const t = Array.from({ length: 60 }, (_, i) => `- 항목${i} 파일${i}`).join('\n'); expect(has('size', t)).toBe(false); expect(check(t + T, { max: 50 }).find(f => f.id === 'size')?.why).toContain('50줄'); expect(has('size', Array(250).fill('').join('\n') + '- 끝', { max: 300 })).toBe(false); expect(hint('size', { max: 50 })).toContain('50줄'); });
test('사용 방법의 나쁜 예는 걸리고 좋은 예는 걸리지 않는다', () => { for (const [k, x] of Object.entries(EXAMPLES) as [RuleId, typeof EXAMPLES.ban][]) { if (k === 'size') continue; const kind = k === 'skill' ? 'skill' : 'rule', off = { no: ['옛이름'] }, more = k === 'cmd' || kind === 'skill' ? '' : T; expect([k, check(x.bad + more, off, kind).map(f => f.id)]).toEqual([k, [k]]); expect([k, check(x.good + more, off, kind).map(f => f.title)]).toEqual([k, []]); } });
let S: typeof import('../lib/store'); beforeEach(async () => { vi.resetModules(); S = await import('../lib/store'); });
test('저장할 때 적은 메모가 남고 글이 그대로면 메모만 바뀐다', () => {
  S.open('# 가'); S.save('가', ' 처음 '); expect(S.get().docs[0].v).toMatchObject([{ m: '처음' }]); S.save('가', '고침'); expect(S.get().docs[0].v).toMatchObject([{ m: '고침' }]); S.save('가'); expect(S.get().docs[0].v[0]).not.toHaveProperty('m');
  const d = () => S.get().docs[0]; S.remark(d(), d().v[0], '나중에'); expect(d().v[0].m).toBe('나중에'); S.change('', { text: '# 나' }); S.save('가', '둘'); S.restore(d(), d().v[1]); expect(d().v.map(v => v.m)).toEqual([expect.stringContaining('글로 되돌림'), '둘', '나중에']);
  const r = merge([], pack(S.get().docs)); expect(typeof r === 'string' ? r : r.docs[0].v.map(v => v.m)).toEqual(d().v.map(v => v.m));
});
test('메모에 비밀 값이 있으면 올리지 않는다', () => { S.open('# 가'); S.save('가', '키 sk-live-abcd1234567890ABCDabcd'); expect(toDocs(S.get()).held.length).toBe(1); });
test('망가진 저장값이 섞여 있어도 나머지를 읽는다', async () => {
  const raw = JSON.stringify({ text: '', docs: [null, { id: 'x' }, { id: 'aaaaaaaa', name: '가', v: [] }, { id: 'bbbbbbbb', name: '나', v: [{ at: '2026-12-01T00:00:00.000Z', t: '# 나' }] }] });
  vi.stubGlobal('localStorage', { getItem: () => raw, setItem: () => {} }); vi.stubGlobal('addEventListener', () => {}); vi.resetModules(); const M = await import('../lib/store'); M.onChange(() => {})(); expect(M.get().docs.filter(d => !d.sample).map(d => d.name)).toEqual(['나']); vi.unstubAllGlobals();
});
