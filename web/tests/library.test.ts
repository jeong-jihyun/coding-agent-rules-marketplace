import { expect, test } from 'vitest';
import { check } from '../lib/core';
import { front, kindOf } from '../lib/front';
import LIB from '../lib/library.json';
const own = LIB.filter(x => !('src' in x));
test('50개가 넘고 번호와 이름이 겹치지 않는다', () => { expect(LIB.length).toBeGreaterThan(50); expect(new Set(LIB.map(x => x.id)).size).toBe(LIB.length); expect(new Set(LIB.map(x => x.name)).size).toBe(LIB.length); });
test.each(own.map(x => [x.name, x] as const))('직접 쓴 규칙은 앱의 점검을 통과한다: %s', (_, x) => { const kind = x.cat === 'skill' ? 'skill' : 'rule'; expect(kindOf(x.t)).toBe(kind); expect(check(x.t, {}, kind).map(f => [f.id, f.title, f.lines.map(i => x.t.split('\n')[i])])).toEqual([]); });
test('공개 규칙에는 꼭 고칠 것이 없고 출처가 있다', () => { for (const x of LIB.filter(x => 'src' in x)) { expect(x.src).toMatch(/^https:\/\/github\.com\//); expect([x.name, check(x.t, {}, x.cat === 'skill' ? 'skill' : 'rule').filter(f => f.level === 'must').map(f => f.title)]).toEqual([x.name, []]); if (x.cat === 'skill') expect(front(x.t)?.name).toBeTruthy(); } });
