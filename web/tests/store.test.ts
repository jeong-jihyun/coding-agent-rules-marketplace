import { beforeEach, expect, test, vi } from 'vitest';
import { merge, pack } from '../lib/backup';
import type { Doc } from '../lib/store';
let S: typeof import('../lib/store');
beforeEach(async () => { vi.resetModules(); vi.useFakeTimers(); S = await import('../lib/store'); });
const top = () => S.get().docs[0], tick = () => vi.advanceTimersByTime(10);
test('저장하지 않은 글은 새로 점검해도 남아 이어 쓸 수 있다', () => {
  S.open('# 가\n- 나'); S.change('고침', { text: '# 가\n- 다' }); S.reset(); expect(S.get().text).toBe(''); expect(S.get().lost?.text).toBe('# 가\n- 다');
  S.resume(); expect(S.get()).toMatchObject({ text: '# 가\n- 다', base: '# 가\n- 나', lost: null, done: true }); expect(S.get().hist.length).toBe(1);
  S.save('가'); S.reset(); expect(S.get().lost).toBeNull();
});
test('이어 쓸 때 지금 쓰던 글과 자리를 바꾼다', () => { S.open('# 하나'); S.open('# 둘'); S.resume(); expect([S.get().text, S.get().lost?.text]).toEqual(['# 하나', '# 둘']); });
test('같은 글을 다시 저장하면 기록이 늘지 않고, 옛 글로 되돌려도 기록이 남는다', () => {
  S.open('# 가\n- 1'); S.save('가'); tick(); S.save('가나'); expect([top().v.length, top().name]).toEqual([1, '가나']);
  S.change('고침', { text: '# 가\n- 2' }); S.save('가나'); tick(); S.restore(top(), top().v[1]);
  expect(top().v.map(v => v.t.at(-1))).toEqual(['1', '2', '1']); expect(S.get().text).toBe('# 가\n- 1');
  S.undo(); expect(top().v.length).toBe(2); expect(S.get().text).toBe('# 가\n- 2');
});
test('되돌릴 때 아직 저장하지 않은 글은 건드리지 않는다', () => { S.open('# 가'); S.save('가'); tick(); S.change('', { text: '# 나' }); S.save('가'); S.change('', { text: '# 쓰는 중' }); S.restore(top(), top().v[1]); expect(S.get().text).toBe('# 쓰는 중'); });
test('복제하면 새 규칙이 된다', () => { S.open('# 가'); S.save('가'); const id = S.copy(top()); expect(top()).toMatchObject({ id, name: '가 사본' }); expect(S.get().docs.filter(d => !d.sample).length).toBe(2); });
const doc = (id: string, ...v: [string, string][]): Doc => ({ id, name: id, kind: 'rule', v: v.map(([d, t]) => ({ at: `2026-12-${d}T00:00:00.000Z`, t })) });
test('백업을 다시 불러오면 합쳐지고 두 번 불러와도 그대로다', () => {
  const a = doc('aaaaaaaa', ['03', 'c'], ['01', 'a']), r = merge([a], pack([doc('aaaaaaaa', ['02', 'b'], ['01', 'a']), doc('bbbbbbbb', ['01', 'x'])])); if (typeof r === 'string') throw Error(r);
  expect([r.added, r.changed]).toEqual([1, 1]); expect(r.docs[0].v.map(v => v.t)).toEqual(['c', 'b', 'a']);
  const again = merge(r.docs, pack(r.docs)); expect(again).toMatchObject({ added: 0, changed: 0 });
});
test('백업이 아니거나 망가진 값은 받지 않는다', () => {
  expect(merge([], '{')).toBe('읽을 수 없는 파일이에요'); expect(merge([], '[]')).toMatch('아니에요'); expect(merge([], 'null')).toMatch('아니에요');
  expect(merge([], JSON.stringify({ app: 'rule-keeper', docs: [null, 3, {}, { v: [{ t: 1 }] }, { id: '../x', name: 5, kind: 'z', v: [{ at: '2026-01-01', t: '# 가' }] }] }))).toMatchObject({ added: 1, docs: [{ name: '새 규칙', kind: 'rule' }] });
});
test('기본 규칙은 저장값에 담지 않고, 지운 것만 기억한다', async () => {
  const box: Record<string, string> = {}; vi.stubGlobal('localStorage', { getItem: (k: string) => box[k] ?? null, setItem: (k: string, v: string) => { box[k] = v; } });
  S.set({ docs: S.get().docs.slice(1) }); const j = JSON.parse(Object.values(box)[0]); expect(j.docs).toEqual([]); expect(j.gone).toEqual(S.gone(S.get())); expect(j.gone.length).toBe(1);
  const id = S.copy(S.get().docs[0]); expect(top()).toMatchObject({ id }); expect(top().sample).toBeUndefined(); S.refill(); expect(S.gone(S.get())).toEqual([]); expect(top().id).toBe(id); vi.unstubAllGlobals();
});
