import { expect, test } from 'vitest';
import { compile } from '../lib/compile';
import LIB from '../lib/library.json';
const at = (t: string, kind: 'rule' | 'skill' = 'rule') => compile(t + '\n- `npm test`를 돌린다.', {}, kind).map(m => [m.line + 1, m.col, m.level, m.code]);
test('줄과 칸 순서로 점검 결과를 준다', () => { const M = compile('# 가\n- 코드는 깔끔하게 쓴다.\n- 결제 키: sk-live-abcd1234567890ABCDabcd\n- `npm test`', {}, 'rule'); expect(M.map(m => [m.line + 1, m.col, m.level])).toEqual([[2, 3, 'look'], [3, 3, 'must']]); });
test('깨진 JSON과 YAML의 자리를 찾는다', () => {
  expect(at('# 가\n```json\n{\n  "a": 1,\n  "b": 2,\n}\n```')).toEqual([[6, 1, 'look', '문법']]); expect(at('# 가\n```yaml\na: 1\n  b: : 2\n```')[0].slice(2)).toEqual(['look', '문법']);
  expect(at('# 가\n```json\n{ "a": 1 }\n```\n```yaml\na: [1, 2]\n```\n```json\n{ ... }\n```\n```ts\n{ a: 1, }\n```')).toEqual([]);
});
test('닫히지 않은 코드 칸은 오류다', () => { expect(compile('# 가\n- `npm test`\n```bash\nls', {}, 'rule').map(m => [m.line + 1, m.col, m.level])).toEqual([[3, 1, 'must']]); expect(at('# 가\n````md\n```js\n1\n```\n````')).toEqual([]); });
test('머리글 오류를 찾되 Cursor의 별표는 오류로 보지 않는다', () => { expect(at('---\nglobs: **/*.ts\nalwaysApply: false\n---\n# 가')).toEqual([]); expect(at('---\ndescription: "가\nalwaysApply: false\n---\n# 가')[0].slice(2)).toEqual(['must', '머리글']); });
test('기본 규칙에는 문법 오류가 없다', () => { for (const x of LIB) expect([x.name, compile(x.t, {}, x.cat === 'skill' ? 'skill' : 'rule').filter(m => m.code === '문법' || m.code === '머리글')]).toEqual([x.name, []]); });
