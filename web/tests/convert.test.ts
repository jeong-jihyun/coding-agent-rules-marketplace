import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { parse } from 'yaml';
import { expect, test } from 'vitest';
import { convert, folderOf, parseGlobs, scopeOf } from '../lib/convert';
import { front } from '../lib/front';
const ALL = ['agents', 'claude', 'cursor', 'copilot', 'gemini'], T = '# API rules\n\n- 가\n';
const get = (globs: string[], ids = ALL, t = T) => { const r = convert(t, ids, { globs, stem: 'api' }); return { ...r, by: Object.fromEntries(r.out.map(o => [o.id, o])) }; };
test('모든 파일이면 AGENTS.md를 불러오는 한 줄로 만든다', () => { const { by } = get([]); expect(by.claude.body).toBe('@AGENTS.md\n'); expect(by.gemini.body).toBe('@./AGENTS.md\n'); expect(by.cursor).toBeUndefined(); expect(by.copilot.body).toBe(T); });
test('정한 파일만이면 도구마다 맞는 자리와 머리글을 쓴다', () => {
  const { by, none } = get(['src/api/**/*.ts', 'src/api/**/*.tsx']); expect(none).toEqual([]);
  expect(by.claude.path).toBe('.claude/rules/api.md'); expect(parse(front(by.claude.body)!.raw)).toEqual({ paths: ['src/api/**/*.ts', 'src/api/**/*.tsx'] });
  expect(by.cursor.body).toMatch(/^---\ndescription: API rules\nglobs: src\/api\/\*\*\/\*\.ts, src\/api\/\*\*\/\*\.tsx\nalwaysApply: false\n---\n\n# API/);
  expect(by.copilot.path).toBe('.github/instructions/api.instructions.md'); expect(parse(front(by.copilot.body)!.raw)).toEqual({ applyTo: 'src/api/**/*.ts,src/api/**/*.tsx' });
  expect(by.agents.path).toBe('src/api/AGENTS.md'); expect(by.gemini.path).toBe('src/api/GEMINI.md');
});
test('폴더가 없는 모양은 AGENTS.md로 만들지 않고 알린다', () => { const r = get(['**/*.tsx']); expect(r.none.map(x => x.id)).toEqual(['agents', 'gemini']); expect(parse(front(r.by.claude.body)!.raw)).toEqual({ paths: ['**/*.tsx'] }); });
test('도구별 머리글에서 범위를 읽고, 바꿔도 머리글이 겹치지 않는다', () => {
  for (const h of ['globs: src/**/*.ts, docs/*.md', 'paths:\n  - "src/**/*.ts"\n  - docs/*.md', 'applyTo: "src/**/*.ts,docs/*.md"', 'globs: ["src/**/*.ts", "docs/*.md"]']) expect(scopeOf(`---\ndescription: 가\n${h}\n---\n# 나`)).toBe('src/**/*.ts, docs/*.md');
  expect(scopeOf('---\ndescription: 가\nglobs:\nalwaysApply: true\n---\n')).toBe(''); expect(scopeOf('# 가')).toBe('');
  for (const id of ALL) expect(get([], [id], '---\ndescription: 가\nalwaysApply: true\n---\n\n' + T).out[0].body.match(/^---$/gm)?.length ?? 0).toBe(id === 'cursor' ? 2 : 0);
});
test('파일 모양을 나누고 공통 폴더를 찾는다', () => { expect(parseGlobs(' ./src/**/*.{ts,tsx} , docs\\*.md,, "a"')).toEqual(['src/**/*.{ts,tsx}', 'docs/*.md', 'a']); expect(folderOf(['a/b/*.ts', 'a/c/**'])).toBe('a'); expect(folderOf(['a/b.ts'])).toBe('a'); expect(folderOf(['b.ts'])).toBe(''); expect(parseGlobs('src/{a')).toEqual(['src/{a']); });
test('zip을 풀면 같은 자리에 같은 글이 나온다', () => { const { out } = get(['src/**']); const z = unzipSync(zipSync(Object.fromEntries(out.map(o => [o.path, strToU8(o.body)])))); for (const o of out) expect(strFromU8(z[o.path])).toBe(o.body); });
