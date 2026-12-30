import { expect, test } from 'vitest';
import { auto, check, fixAll } from '../lib/core';
import { diff, hunks } from '../lib/diff';
import { SAMPLE } from '../lib/sample';
const apply = (R: ReturnType<typeof diff>, k: '-' | '+') => R.filter(r => r.k === ' ' || r.k === k).map(r => r.t).join('\n');
test('한 번에 고치면 고른 것만 사라지고 고를 것은 남는다', () => {
  const A = auto(SAMPLE, check(SAMPLE)); expect(A.map(f => f.id).sort()).toEqual(['dup', 'empty', 'secret']);
  expect(check(fixAll(SAMPLE, A.map(f => f.key))).map(f => f.id).sort()).toEqual(['cmd', 'conflict', 'vague', 'vague']);
  expect(check(fixAll(SAMPLE, [A[0].key])).length).toBe(check(SAMPLE).length - 1);
});
test('같은 줄이 여러 번 있어도 끝난다', () => { const t = '- 버튼은 공통 부품을 재사용한다.\n'.repeat(5) + '- `npm test`', A = auto(t, check(t)); expect(fixAll(t, A.map(f => f.key)).match(/버튼은/g)!.length).toBe(1); });
test('비교한 줄로 앞뒤 글을 그대로 만들 수 있다', () => {
  const r = (n: number) => { let x = n; return () => (x = x * 1103515245 + 12345 & 0x7fffffff) / 0x7fffffff; };
  for (let n = 1; n < 200; n++) { const q = r(n), mk = () => Array.from({ length: Math.floor(q() * 12) }, () => 'abcd'[Math.floor(q() * 4)]).join('\n'), a = mk(), b = mk(), R = diff(a, b); expect([apply(R, '-'), apply(R, '+')]).toEqual([a, b]); }
  expect(hunks(diff(SAMPLE, SAMPLE))).toEqual([]);
});
