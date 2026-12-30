import { strToU8, zipSync } from 'fflate';
import { expect, test, vi } from 'vitest';
import { choose, decode, readFiles } from '../lib/upload';
const file = (n: string, b: Uint8Array | string) => new File([typeof b === 'string' ? b : new Uint8Array(b)], n);
test('UTF-8, UTF-16, 옛 한글 파일을 읽고 글이 아닌 것은 거른다', () => {
  expect(decode(strToU8('가나'))).toBe('가나'); expect(decode(new Uint8Array([0xb0, 0xa1, 0xb3, 0xaa]))).toBe('가나'); expect(decode(new Uint8Array([0xff, 0xfe, 0x00, 0xac]))?.replace('\uFEFF', '')).toBe('가'); expect(decode(new Uint8Array([1, 0, 2]))).toBeNull();
});
test('저장소 zip에서는 규칙 파일만 골라 두고, 없으면 모두 골라 둔다', () => {
  expect(choose(['a/README.md', 'a/AGENTS.md', 'a/.cursor/rules/x.mdc', 'a/node_modules/p/CLAUDE.md', 'a/.claude/skills/s/SKILL.md', 'a/src/a.ts']).map(x => [x.path, x.on])).toEqual([['a/AGENTS.md', true], ['a/.cursor/rules/x.mdc', true], ['a/.claude/skills/s/SKILL.md', true], ['a/README.md', false]]);
  expect(choose(['one.md', 'two.markdown', 'a.png']).map(x => [x.path, x.on])).toEqual([['one.md', true], ['two.markdown', true]]);
});
test('여러 파일과 zip을 함께 읽고, 못 읽은 것은 따로 알려 준다', async () => {
  const r = await readFiles([file('a.md', '\uFEFF# 가\r\n- 나'), file('b.png', new Uint8Array([137, 80, 0, 1])), file('빈.md', '  '), file('r.zip', zipSync({ 'p/CLAUDE.md': strToU8('# 다'), 'p/README.md': strToU8('# 라') })), file('깨짐.zip', new Uint8Array([0x50, 0x4b, 3, 4, 9]))]);
  expect(r.ok).toEqual([{ name: 'a.md', text: '# 가\n- 나' }, { name: 'p/CLAUDE.md', text: '# 다', zip: true, on: true }, { name: 'p/README.md', text: '# 라', zip: true, on: false }]); expect(r.bad).toEqual(['b.png', '빈.md', '깨짐.zip']);
});
test('올린 글은 내 규칙이 되고, 같은 글은 다시 넣지 않는다', async () => {
  vi.resetModules(); const S = await import('../lib/store'), ups = [{ name: 'AGENTS.md', text: '# 가 규칙\n- 나' }, { name: 's/SKILL.md', text: '---\nname: my-skill\ndescription: 가\n---\n# x' }, { name: 'x.mdc', text: '---\nglobs: src/**\n---\n# 다' }];
  expect(S.addFiles(ups, 1).length).toBe(3); expect(S.get().docs.slice(0, 3).map(d => [d.name, d.kind, d.globs])).toEqual([['가 규칙', 'rule', ''], ['my-skill', 'skill', ''], ['다', 'rule', 'src/**']]); expect(S.addFiles(ups, 0)).toEqual([]);
});
